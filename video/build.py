"""Prepare the 60 fps HyperFrames composition and its locally mixed score."""

from pathlib import Path
import argparse
import html
import json
import math
import shutil
import subprocess
import textwrap
import wave

import numpy as np


ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent
ASSETS = ROOT / 'assets'
WORK = ROOT / 'work'
RATE = 48000
FPS = 60


def run(*args, **kwargs):
    return subprocess.run(args, check=True, **kwargs)


def muted_footage(name, start, end, duration, rate=1):
    length = max(0.45, end - start)
    run('ffmpeg', '-y', '-hide_banner', '-loglevel', 'error', '-ss', f'{max(start, 0):.3f}', '-i',
        str(WORK / 'app.webm'), '-t', f'{duration:.3f}', '-map', '0:v:0', '-an',
        '-vf', f'trim=duration={length:.3f},setpts=(PTS-STARTPTS)/{rate},scale=1152:768,fps=24,tpad=stop_mode=clone:stop_duration={duration:.3f}',
        '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', str(ASSETS / f'{name}.mp4'))


def wav_read(path):
    with wave.open(str(path)) as source:
        assert source.getnchannels() == 1 and source.getsampwidth() == 2
        data = np.frombuffer(source.readframes(source.getnframes()), dtype='<i2').astype(np.float32) / 32768
        source_rate = source.getframerate()
    return np.interp(np.arange(round(len(data) * RATE / source_rate)) * source_rate / RATE, np.arange(len(data)), data).astype(np.float32)


def wav_write(path, samples):
    with wave.open(str(path), 'wb') as target:
        target.setnchannels(samples.shape[1])
        target.setsampwidth(2)
        target.setframerate(RATE)
        target.writeframes(np.round(np.clip(samples, -0.999, 0.999) * 32767).astype('<i2').tobytes())


def tone(midi, length, kind):
    time = np.arange(round(RATE * length)) / RATE
    wave_freq = 440 * 2 ** ((midi - 69) / 12)
    theta = 2 * np.pi * time * wave_freq
    if kind == 'bell':
        harmonics = np.sin(theta) + .25 * np.sin(2.01 * theta) + .12 * np.sin(3.02 * theta)
        envelope = np.minimum(time / .014, 1) * np.exp(-2.5 * time)
    else:
        harmonics = np.sin(theta) + .15 * np.sin(2 * theta) + .07 * np.sin(3 * theta)
        envelope = np.minimum(time / .28, 1) * np.minimum((length - time) / .35, 1) * np.exp(-.65 * time)
    return (harmonics * envelope).astype(np.float32)


def add_sound(bus, at, tone_samples, strength, pan=0):
    start = round(at * RATE)
    end = min(start + len(tone_samples), len(bus))
    if end <= start:
        return
    mono = tone_samples[:end - start, None] * strength
    bus[start:end] += mono * np.array([math.sqrt(1 - pan), math.sqrt(1 + pan)])


def mix_audio(scenes, voices, length):
    frame_count = round(length * RATE)
    music = np.zeros((frame_count, 2), dtype=np.float32)
    voice = np.zeros_like(music)
    effects = np.zeros_like(music)
    gain = np.ones(frame_count, dtype=np.float32)
    quiet = 10 ** (-18 / 20)
    chords = [[53, 57, 60, 64], [50, 57, 60, 65], [46, 53, 57, 62], [48, 55, 60, 64]]
    for bar in range(math.ceil(length / 3.18)):
        chord = chords[bar % len(chords)]
        lead = [chord[2] + 12, chord[1] + 12, chord[3] + 12, chord[2] + 12, chord[0] + 24]
        for i, note in enumerate(chord):
            add_sound(music, 3.18 * bar + .07 * i, tone(note, 3.04, 'pad'), .013, (i - 1.5) * .13)
        for i, note in enumerate(lead):
            add_sound(music, 3.18 * bar + [0, .54, 1.08, 1.89, 2.43][i], tone(note, 1.51, 'bell'), .042, -.16 + i * .07)

    for scene, samples in zip(scenes, voices):
        start = scene['voice']
        end = start + len(samples) / RATE
        rms = max(float(np.sqrt(np.mean(samples ** 2))), .008)
        voice_gain = min(2.4, .105 / rms, .8 / max(float(np.max(np.abs(samples))), .01))
        add_sound(voice, start, samples, voice_gain)
        first, hold, release, resume = [max(0, min(frame_count, round(t * RATE))) for t in (start - .55, start - .15, end + .30, end + .70)]
        gain[first:hold] = np.minimum(gain[first:hold], np.linspace(1, quiet, hold - first))
        gain[hold:release] = np.minimum(gain[hold:release], quiet)
        gain[release:resume] = np.minimum(gain[release:resume], np.linspace(quiet, 1, resume - release))

    for i, scene in enumerate(scenes):
        if i in (0, 4, 6, 10):
            for note, offset in zip([76, 81, 84], [0, .085, .18]):
                add_sound(effects, scene['start'] + .22 + offset, tone(note, 1.7, 'bell'), .045, .16)
    fade = round(.75 * RATE)
    music[:fade] *= np.linspace(0, 1, fade)[:, None]
    music[-2 * fade:] *= np.linspace(1, 0, 2 * fade)[:, None]
    ducked = music * gain[:, None]
    assert all(np.max(gain[round(scene['voice'] * RATE):round(scene['voice'] * RATE) + len(samples)]) <= quiet + .0001 for scene, samples in zip(scenes, voices))
    wav_write(WORK / 'score-before-duck.wav', music)
    wav_write(WORK / 'score-ducked.wav', ducked)
    wav_write(ASSETS / 'mix.wav', voice + ducked + effects)


def card(html_body, kind, garnish=None):
    return f'<div class="scene {kind}">{html_body}{garnish or ""}<div class="frame-rule"></div><div class="ribbon"></div></div>'


def snow():
    glyphs = ['✧', '❄', '·', '·', '❄', '✧', '·']
    return ''.join(f'<span class="flake" aria-hidden="true" data-layout-ignore style="left:{87 + i * 129 % 1740}px;top:{60 + i * 193 % 835}px;font-size:{18 + i * 13 % 42}px">{glyphs[i % len(glyphs)]}</span>' for i in range(23))


def motion_record(index, kind, heading, description, media, callout=None, still=False, preview=False):
    name = html.escape(media)
    if still or preview:
        source = f'<img class="record-media" src="assets/{name if still else "capture.png"}" alt="">'
    else:
        source = f'<video id="video-{index}" class="record-media clip" data-start="0" data-duration="999" data-track-index="3" src="assets/{name}" muted></video>'
    badge = f'<div class="callout moving">{html.escape(callout)}</div>' if callout else ''
    return card(f'<div class="record-label"><img class="film-mark moving" src="assets/seal.svg" alt=""><p class="tag moving">{kind}</p><h2 class="moving">{heading}</h2><p class="sub moving">{description}</p></div><div class="footage moving">{source}{badge}</div>', f'record-scene {"light" if index in (2, 4, 6) else ""} {"still-council" if still else ""}')


def scenes_markup(preview):
    return [
        card('<img class="picture cover-piece" src="assets/workshop.webp" alt=""><div class="dim"></div><div class="hero-words"><p class="tag moving">Santa’s Workshop Gift Finder</p><h1><span class="text-in moving">The Gift</span><span class="text-in moving">Council</span></h1><p class="sub moving">AI Sprouts Winter Hackathon</p></div>', 'intro', snow()),
        card('<div class="head"><h2 class="moving">A good gift starts with a person.</h2><p class="sub moving">Their interests give the council something to work with.</p></div><div class="postcards"><div class="postcard moving"><small>For a fictional friend</small><strong>Nora</strong></div><div class="postcard moving"><small>Things Nora loves</small><strong>Photos, trails, coffee</strong></div><div class="postcard moving"><small>Room in the sleigh</small><strong>$40 maximum</strong></div></div>', 'paper-scene problem'),
        motion_record(2, 'The gift letter', 'Meet Nora', 'Hiking, photos and hot coffee outdoors.', 'letter.mp4', '$40 gift budget', preview=preview),
        motion_record(3, 'At the workshop', 'The search', 'A browser model looks for relevant gifts under the cap.', 'send.mp4', 'Local AI matching', preview=preview),
        motion_record(4, 'Three perspectives', 'Pip, Holly & Jinx', 'Practicality, meaning and surprise.', 'council.png', still=True, preview=preview),
        motion_record(5, 'The council debate', 'The rebuttals', 'Each elf makes a case and challenges another nomination.', 'council.png', 'Three affordable ideas', still=True, preview=preview),
        motion_record(6, 'Santa’s verdict', 'Break the seal', 'One recommendation, an estimate and room left in the budget.', 'verdict.mp4', preview=preview),
        motion_record(7, 'The shortlist', 'Keep the pick', 'Save the gift on this device or ask for another round.', 'saved.mp4', preview=preview),
        card('<div class="head"><p class="tag moving">Inside the workshop</p><h2 class="moving">One small model, 55 gift ideas.</h2></div><div class="flow-line"></div><div class="flow"><div class="node moving"><strong>Gift letter</strong><span>Interests and a maximum budget</span></div><div class="node moving"><strong>MiniLM</strong><span>Runs inside a browser worker</span></div><div class="node moving"><strong>Rank gifts</strong><span>Match by meaning within the budget</span></div><div class="node moving"><strong>Santa picks</strong><span>Show a reason and price estimate</span></div></div>', 'paper-scene architecture'),
        card('<div class="head"><p class="tag moving">What I learned</p><h2 class="moving">Keep the price cap outside the model.</h2><p class="sub moving">Two different jobs in one gift search.</p></div><div class="checks"><div class="check moving">Hard budget filter<span>Check estimated cost against the cap.</span></div><div class="check moving">Semantic matching<span>Rank what’s left by interest fit.</span></div></div>', 'paper-scene logic'),
        card('<img class="picture cover-piece" src="assets/envelope.webp" alt=""><div class="dim"></div><div class="hero-words"><p class="tag moving">Santa’s Workshop Gift Finder</p><h2><span class="text-in moving">The Gift</span><span class="text-in moving">Council</span></h2><p class="sub moving">AI Sprouts Winter Hackathon</p></div><img class="outro-cover moving" src="assets/cover.webp" alt="">', 'outro', snow()),
    ]


SCENE_SCRIPT = r'''
(() => {
  window.__timelines = window.__timelines || {};
  const id = '__SHOT_ID__';
  const index = __SHOT_INDEX__;
  const length = __SHOT_LENGTH__;
  const scene = document.querySelector('#' + id + ' .scene');
  const tl = gsap.timeline({ paused: true });
  const moving = scene.querySelectorAll('.moving');
  if (index > 0) tl.fromTo(scene, { opacity: 0 }, { opacity: 1, duration: .74, ease: 'sine.inOut' }, 0);
  if (index < 10) tl.to(scene, { opacity: 0, duration: .48, ease: 'sine.inOut' }, length - .64);
  moving.forEach((element, n) => {
    const rotation = element.classList.contains('postcard') ? [-6, 5, -3][n % 3] : 0;
    tl.fromTo(element, { y: 33, opacity: 0, rotate: rotation * 2 }, { y: 0, opacity: 1, rotate: rotation, duration: .66, ease: 'power3.out' }, .17 + n * .088);
  });
  const picture = scene.querySelector('.picture');
  const media = scene.querySelector('.record-media');
  const power = scene.querySelector('.flow-line');
  if (picture) tl.fromTo(picture, { scale: 1.025, x: -6 }, { scale: 1.095, x: 13, duration: length, ease: 'sine.inOut' }, 0);
  if (media) tl.fromTo(media, { scale: 1.03, x: -3 }, { scale: index === 5 ? 1.20 : 1.10, x: index === 5 ? -68 : 5, duration: length, ease: 'sine.inOut' }, 0);
  if (power) tl.fromTo(power, { scaleX: 0 }, { scaleX: 1, duration: 1.68, ease: 'sine.inOut' }, .3);
  scene.querySelectorAll('.flake').forEach((flake, n) => {
    tl.fromTo(flake, { x: 0, y: -27, opacity: .2 }, { x: n % 2 ? 33 : -28, y: 56 + n % 7 * 12, opacity: .55, duration: length, ease: 'sine.inOut' }, 0);
  });
  window.__timelines[id] = tl;
})();
'''


def srt_time(seconds):
    ms = round(seconds * 1000)
    return f'{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}'


def main(preview):
    ASSETS.mkdir(exist_ok=True)
    copy_from = {
        'workshop.webp': 'public/art/workshop.webp', 'envelope.webp': 'public/art/envelope.webp',
        'seal.svg': 'public/seal.svg', 'cover.webp': 'docs/banner.webp',
        'gsap.min.js': 'node_modules/gsap/dist/gsap.min.js',
        'baskervville.woff2': 'node_modules/@fontsource/baskervville/files/baskervville-latin-400-normal.woff2',
        'dm-sans.woff2': 'node_modules/@fontsource/dm-sans/files/dm-sans-latin-600-normal.woff2',
        'capture.png': 'submission/02-gift-letter.png',
        'council.png': 'submission/03-elf-debate.png',
    }
    for dest, source in copy_from.items():
        if preview and not (PROJECT / source).is_file() and dest.endswith('.png'):
            source = 'submission/00-thumbnail.png'
        shutil.copyfile(PROJECT / source, ASSETS / dest)

    narrations = (ROOT / 'narration.txt').read_text(encoding='utf-8').splitlines()
    voices = [] if preview else [wav_read(WORK / 'voice' / f'{index + 1:02}.wav') for index in range(len(narrations))]
    scenes = []
    start = 0
    for i, narration in enumerate(narrations):
        length = 3.5 if preview else len(voices[i]) / RATE
        voice_start = start + (1.05 if i == 0 else .62)
        scene_end = voice_start + length + (2.15 if i == len(narrations) - 1 else .77)
        scenes.append({'start': start, 'duration': scene_end - start, 'voice': voice_start, 'speech_duration': length, 'line': narration})
        start = scene_end - .72
    total = round((scenes[-1]['start'] + scenes[-1]['duration']) * FPS) / FPS
    if not preview:
        timing = json.loads((WORK / 'timings.json').read_text())
        cuts = {
            'letter': (timing['letter'] - .2, timing['send'] - .08, 2, 1),
            'send': (timing['send'] - .55, timing['matched'] + .65, 3, 1.45),
            'verdict': (timing['verdict'] - .62, timing['save'] - .16, 6, 1),
            'saved': (timing['save'] - .27, timing['saved'] + .15, 7, 1),
        }
        for name, (cut_start, cut_end, i, rate) in cuts.items():
            muted_footage(name, cut_start, cut_end, scenes[i]['duration'], rate)
        mix_audio(scenes, voices, total)
        captions = []
        for scene in scenes:
            voice_start = scene['voice']
            blocks = textwrap.wrap(scene['line'], width=82)
            count = sum(map(len, blocks))
            for block in blocks:
                voice_end = voice_start + scene['speech_duration'] * len(block) / count
                segment = '\n'.join(textwrap.wrap(block, width=47))
                captions.append(f'{len(captions) + 1}\n{srt_time(voice_start)} --> {srt_time(voice_end)}\n{segment}\n')
                voice_start = voice_end
        (PROJECT / 'submission/the-gift-council-en.srt').write_text('\n'.join(captions), encoding='utf-8')
    (WORK / 'scenes.json').write_text(json.dumps(scenes, indent=2), encoding='utf-8')

    stages = []
    compositions = ROOT / 'compositions'
    compositions.mkdir(exist_ok=True)
    for i, (scene, markup) in enumerate(zip(scenes, scenes_markup(preview))):
        start, duration = scene['start'], scene['duration']
        shot_id = f'shot-{i + 1}'
        markup = markup.replace('data-duration="999"', f'data-duration="{duration:.3f}"')
        script = SCENE_SCRIPT.replace('__SHOT_ID__', shot_id).replace('__SHOT_INDEX__', str(i)).replace('__SHOT_LENGTH__', f'{duration:.3f}')
        composition = f'''<template><div id="{shot_id}" data-composition-id="{shot_id}" data-width="1920" data-height="1080" style="position:absolute;inset:0" data-layout-allow-overlap>{markup}</div><script>{script}</script></template>'''
        (compositions / f'{shot_id}.html').write_text(composition, encoding='utf-8')
        stages.append(f'<section id="{shot_id}" class="shot clip" data-composition-id="{shot_id}" data-composition-src="compositions/{shot_id}.html" data-start="{start:.3f}" data-duration="{duration:.3f}" data-width="1920" data-height="1080" data-track-index="{i % 2}" style="z-index:{i + 1}" data-layout-allow-overlap></section>')
    audio = '' if preview else f'<audio class="clip" id="mixed-score" data-start="0" data-duration="{total:.3f}" data-track-index="4" src="assets/mix.wav"></audio>'
    document = f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>The Gift Council Demo</title><link rel="stylesheet" href="film.css"></head>
<body><main id="film" data-composition-id="gift-council" data-width="1920" data-height="1080" data-duration="{total:.3f}" data-fps="60">{''.join(stages)}{audio}</main>
<script src="assets/gsap.min.js"></script><script>window.__timelines = {{ 'gift-council': gsap.timeline({{ paused: true }}) }};</script></body></html>'''
    (ROOT / 'index.html').write_text(document, encoding='utf-8')
    print(f'Prepared {len(scenes)} scenes, {total:.2f} seconds at {FPS} fps.')


if __name__ == '__main__':
    cli = argparse.ArgumentParser()
    cli.add_argument('--preview', action='store_true')
    main(cli.parse_args().preview)
