import '@fontsource/baskervville/400.css';
import '@fontsource/baskervville/400-italic.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import './style.css';
import { presets } from './catalog.js';
import { currencies, money, roles, selectGifts, validateBrief } from './council.js';

const paths = {
  snow: '<path d="M12 2v20M3.3 7l17.4 10m0-10L3.3 17M9 4l3 3 3-3m-6 16 3-3 3 3M5 10l4-1-1-4m11 9-4 1 1 4m0-14-1 4 4 1M8 19l1-4-4-1"/>',
  gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M5 12v9h14v-9m-7-4v13m0-13c-4 0-6-1-6-3a2 2 0 0 1 2-2c2 0 4 3 4 5Zm0 0c4 0 6-1 6-3a2 2 0 0 0-2-2c-2 0-4 3-4 5Z"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m4 7 8 6 8-6"/>',
  lock: '<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  repeat: '<path d="M20 9a8 8 0 0 0-14-3L3 9m0-5v5h5m-4 6a8 8 0 0 0 14 3l3-3m0 5v-5h-5"/>',
  bookmark: '<path d="M6 4h12v16l-6-4-6 4z"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  sound: '<path d="M3 9v6h4l5 4V5L7 9H3Zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
};
const icon = (name, size = 20) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name]}</svg>`;
const esc = (value) => String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const asset = (file) => new URL(`${import.meta.env.BASE_URL}${file}`, document.baseURI).href;
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

document.querySelector('#app').innerHTML = `
  <header class="masthead">
    <div class="frame masthead-inner">
      <a class="brand" href="#top" aria-label="The Gift Council home"><span class="brand-icon">${icon('snow', 24)}</span><span>The Gift Council<small>North Pole Workshop</small></span></a>
      <nav aria-label="Main navigation"><a class="nav-letter" href="#letter">Gift letter</a><button class="nav-saved" type="button" data-action="saved">${icon('bookmark', 16)} Saved gifts <span id="saved-count" class="count">0</span></button></nav>
    </div>
  </header>
  <main id="top">
    <section class="hero" aria-labelledby="hero-title" style="--workshop: url('${asset('art/workshop.webp')}')">
      <div class="frame hero-inner">
        <div class="hero-copy">
          <p class="hero-note"><span aria-hidden="true">✧</span> Santa’s Workshop Gift Finder</p>
          <h1 id="hero-title">The Gift<br>Council</h1>
          <p class="hero-description">A letter, three opinionated elves, and one gift with Santa’s seal of approval.</p>
          <a class="hero-link" href="#letter">Write a gift letter ${icon('down', 17)}</a>
        </div>
      </div>
    </section>
    <div class="postmark-line" aria-hidden="true"></div>
    <section class="frame workbench" id="letter" aria-label="Gift letter and elf council">
      <div class="letter-paper">
        <div class="paper-heading">
          <div><span class="paper-kicker">${icon('mail', 17)} Outgoing mail</span><h2>Write a gift letter</h2></div>
          <div class="stamp" aria-hidden="true"><span>North Pole</span>${icon('snow', 30)}<span>Air Mail</span></div>
        </div>
        <form id="gift-form">
          <div class="form-pair details">
            <label for="nickname">Recipient nickname <span>optional</span><input id="nickname" name="nickname" maxlength="36" placeholder="e.g. Nora" autocomplete="off"></label>
            <label for="occasion">Occasion<select id="occasion" name="occasion"><option>Christmas</option><option>Birthday</option><option>Thank you</option><option>Just because</option></select></label>
          </div>
          <label for="interests">What do they love?<textarea id="interests" name="interests" placeholder="e.g. Hiking, film photography, and coffee outside" maxlength="240" minlength="3" required></textarea></label>
          <div class="sample-group" aria-label="Sample gift letters">${presets.map(({ label }, i) => `<button type="button" class="preset" data-preset="${i}">${label}</button>`).join('')}</div>
          <div class="form-pair budget">
            <label for="budget">Max budget<input id="budget" name="budget" type="number" inputmode="decimal" min="0.01" max="999999999" step="any" placeholder="40" required></label>
            <label for="currency">Currency<select id="currency" name="currency">${Object.keys(currencies).map((code) => `<option>${code}</option>`).join('')}</select></label>
          </div>
          <p class="form-error" id="form-error" hidden role="alert"></p>
          <button class="primary send" id="send" type="submit">${icon('mail', 20)} Send to the Council ${icon('arrow', 18)}</button>
          <p class="privacy">${icon('lock', 14)} Use a fictional recipient. Matching happens on this device.</p>
        </form>
      </div>
      <section class="council" aria-labelledby="council-title">
        <div class="council-heading"><div><h2 id="council-title" tabindex="-1">Meet the council</h2><p id="council-subtitle">Each elf has a different idea of a perfect gift.</p></div><span id="round-tag" class="round-tag" hidden></span></div>
        <p id="live-status" class="live-status" role="status" aria-live="polite" hidden></p>
        <div id="elf-list" class="elf-list"></div>
        <div id="sample-fallback" class="sample-fallback" hidden><button class="text-button" type="button" data-action="sample">Play the saved sample letter ${icon('arrow', 16)}</button></div>
      </section>
    </section>
    <section id="verdict" class="frame verdict-section" aria-label="Santa’s final pick">
      <div id="verdict-content"></div>
    </section>
  </main>
  <footer><div class="frame footer-inner"><span>${icon('snow', 21)} The Gift Council</span><small>Built for the AI Sprouts Winter Hackathon</small></div></footer>
  <dialog id="saved-drawer" class="saved-drawer" aria-labelledby="saved-title"><div class="drawer-head"><h2 id="saved-title">Saved gifts</h2><form method="dialog"><button class="icon-button" aria-label="Close saved gifts">${icon('close', 24)}</button></form></div><p class="drawer-note">Your list stays in this browser.</p><div id="saved-items"></div><p id="saved-notice" class="drawer-note" role="status"></p></dialog>
  <div id="toast" class="toast" role="status" hidden></div>
`;

const $ = (selector) => document.querySelector(selector);
const form = $('#gift-form');
const drawer = $('#saved-drawer');
const state = { brief: null, result: null, history: [], round: 0, busy: false, opened: false };
let worker;
let requestId = 0;
let toastTimer;
let storageAvailable = true;
let saved = [];
try {
  const stored = JSON.parse(localStorage.getItem('gift-council-saved-v1') ?? '[]');
  if (Array.isArray(stored)) saved = stored.filter((item) => item && typeof item.key === 'string' && typeof item.title === 'string' && Number.isFinite(item.cost) && Object.hasOwn(currencies, item.currency));
} catch {
  storageAvailable = false;
}

function renderElves(visible = 0) {
  $('#elf-list').innerHTML = roles.map((role, index) => {
    const entry = state.result?.entries[index];
    const seen = entry && index < visible;
    return `
      <article class="elf ${role.key} ${seen ? 'has-pick' : ''}" style="--elf:${role.color}">
        <div class="elf-portrait" role="img" aria-label="Portrait of ${role.name}" style="--portrait:url('${asset(`art/${role.key}.webp`)}')"></div>
        <div class="elf-copy"><p class="role-name">${role.title}</p><h3>${role.name}</h3>${seen ? `<div class="gift-name"><strong>${esc(entry.title)}</strong><span class="price">${entry.cost ? `Est. ${money(entry.cost, state.brief.currency)}` : 'Free'}</span></div><p class="pitch">${esc(entry.pitch)}</p>` : `<p class="outlook">${esc(role.outlook)}</p>`}</div>
      </article>`;
  }).join('');
  if (state.result && visible === roles.length) {
    $('#elf-list').insertAdjacentHTML('beforeend', `<details class="rebuttals" ${state.opened ? '' : 'open'}><summary>The rebuttals ${icon('down', 17)}</summary><ul>${state.result.entries.map((entry, index) => `<li><strong>${roles[index].name}</strong> ${esc(entry.reply)}</li>`).join('')}</ul></details>`);
  }
}

function currentSavedKey() {
  return JSON.stringify([state.brief.name.toLowerCase(), state.brief.interests.toLowerCase(), state.brief.currency, state.result.winner.id]);
}

function renderVerdict() {
  const content = $('#verdict-content');
  if (!state.result || state.busy) {
    content.innerHTML = `<div class="empty-verdict"><span class="empty-seal">${icon('snow', 25)}</span><div><h2>Santa’s final pick</h2><p>The verdict arrives after the elves have their say.</p></div></div>`;
    return;
  }
  const { winner, reason, mode } = state.result;
  if (!state.opened) {
    content.innerHTML = `<div class="sealed" style="--envelope:url('${asset('art/envelope.webp')}')"><div class="sealed-copy"><p>${mode === 'sample' ? 'Saved sample' : 'From Santa’s desk'}</p><h2>A sealed verdict</h2><button type="button" class="primary" data-action="open">${icon('snow', 21)} Break the seal ${icon('arrow', 18)}</button></div></div>`;
    return;
  }
  const remaining = Math.max(0, Math.round((state.brief.budget - winner.cost) * 100) / 100);
  const isSaved = saved.some((item) => item.key === currentSavedKey());
  content.innerHTML = `<div class="open-verdict" tabindex="-1" id="opened-letter"><div class="verdict-header"><div><p class="sender">${icon('snow', 16)} Santa’s final pick${mode === 'sample' ? ' · Saved sample' : ''}</p><h2>${esc(winner.title)}</h2><p class="recipient-line">For ${esc(state.brief.name || 'your recipient')} · ${esc(state.brief.occasion)}</p></div><img class="verdict-stamp" src="${asset('seal.svg')}" alt=""></div><p class="verdict-reason">${esc(reason)}</p><div class="verdict-cost"><strong>${winner.cost ? `Est. ${money(winner.cost, state.brief.currency)}` : 'Free'}</strong><span>${money(remaining, state.brief.currency)} left in the budget</span></div><p class="estimate-note">Estimates vary by shop and currency.</p><div class="verdict-actions"><button type="button" class="primary" data-action="save" ${isSaved ? 'disabled' : ''}>${icon(isSaved ? 'check' : 'bookmark', 18)} ${isSaved ? 'Gift saved' : 'Save this gift'}</button><button type="button" class="secondary" data-action="again">${icon('repeat', 17)} Ask the elves again</button></div></div>`;
}

function renderSaved() {
  $('#saved-count').textContent = saved.length;
  $('#saved-items').innerHTML = saved.length ? saved.map((item, index) => `<article class="saved-item"><div><h3>${esc(item.title)}</h3><p>For ${esc(item.name || 'your recipient')} · ${item.cost ? `Est. ${money(item.cost, item.currency)}` : 'Free'}</p></div><button type="button" class="icon-button" data-remove="${index}" aria-label="Remove ${esc(item.title)}">${icon('close', 18)}</button></article>`).join('') : '<p class="drawer-empty">Save a gift from Santa’s letter to find it here later.</p>';
}

function saveStorage() {
  try {
    localStorage.setItem('gift-council-saved-v1', JSON.stringify(saved));
    storageAvailable = true;
  } catch {
    storageAvailable = false;
  }
  renderSaved();
}

function announce(text) {
  clearTimeout(toastTimer);
  const toast = $('#toast');
  toast.textContent = text;
  toast.hidden = false;
  toastTimer = setTimeout(() => { toast.hidden = true; }, 3500);
}

function status(text) {
  $('#live-status').textContent = text;
  $('#live-status').hidden = !text;
}

function fillPreset(index) {
  const sample = presets[index];
  form.elements.nickname.value = sample.name;
  for (const name of ['interests', 'budget', 'currency', 'occasion']) form.elements[name].value = sample[name];
  $('#form-error').hidden = true;
  $('#interests').focus({ preventScroll: true });
}

function readBrief() {
  const values = new FormData(form);
  return { name: values.get('nickname').trim(), interests: values.get('interests').trim(), budget: Number(values.get('budget')), currency: values.get('currency'), occasion: values.get('occasion') };
}

function scrollTo(element) {
  element.scrollIntoView({ behavior: reducedMotion.matches ? 'instant' : 'smooth', block: 'start' });
}

function getSimilarities(interests) {
  return new Promise((resolve, reject) => {
    worker ??= new Worker(new URL('./model.worker.js', import.meta.url), { type: 'module' });
    const id = ++requestId;
    const timeout = setTimeout(() => fail(new Error('Model warm-up timed out.')), 35000);
    function clean() {
      clearTimeout(timeout);
      worker.removeEventListener('message', receive);
      worker.removeEventListener('error', fail);
    }
    function fail(error) {
      clean();
      worker.terminate();
      worker = undefined;
      reject(error);
    }
    function receive({ data }) {
      if (data.id !== id) return;
      if (data.status === 'matching') {
        status('Matching interests to gifts within your budget…');
        return;
      }
      if (data.error) { fail(new Error(data.error)); return; }
      clean();
      resolve(data.similarities);
    }
    worker.addEventListener('message', receive);
    worker.addEventListener('error', fail);
    worker.postMessage({ id, interests, base: new URL(import.meta.env.BASE_URL, document.baseURI).href });
  });
}

async function debate(brief, { again = false, sample = false } = {}) {
  if (state.busy) return;
  const invalid = validateBrief(brief);
  if (invalid) {
    $('#form-error').textContent = invalid;
    $('#form-error').hidden = false;
    return;
  }
  const previous = { ...state };
  state.busy = true;
  state.opened = false;
  state.result = null;
  state.brief = brief;
  state.history = again ? previous.history : [];
  state.round = again ? previous.round + 1 : 1;
  $('#form-error').hidden = true;
  $('#sample-fallback').hidden = true;
  $('#send').disabled = true;
  $('#council-title').textContent = 'The elves are in session';
  $('#council-subtitle').textContent = `For ${brief.name || 'your recipient'} · ${money(brief.budget, brief.currency)} gift budget`;
  $('#round-tag').hidden = false;
  $('#round-tag').textContent = `Round ${state.round}`;
  status(sample ? 'Opening the saved sample…' : 'Waking up the local AI model…');
  renderElves();
  renderVerdict();
  $('#council-title').focus({ preventScroll: true });
  if (window.innerWidth < 800 || again) scrollTo($('#council-title'));
  try {
    const similarities = sample ? undefined : await getSimilarities(brief.interests);
    state.result = selectGifts(brief, similarities, state.history);
    state.history = [...state.history, ...state.result.entries.map(({ id }) => id)];
    for (let count = 1; count <= roles.length; count++) {
      status(`${roles[count - 1].name} has a nomination.`);
      renderElves(count);
      if (!reducedMotion.matches) await sleep(390);
    }
    state.busy = false;
    status(sample ? 'Saved sample replay. Santa’s verdict is ready below.' : 'AI matched three gifts. Santa’s verdict is ready below.');
  } catch (error) {
    console.error(error);
    Object.assign(state, previous);
    $('#council-title').textContent = state.result ? 'The elves are in session' : 'Meet the council';
    $('#council-subtitle').textContent = state.result ? `For ${state.brief.name || 'your recipient'} · ${money(state.brief.budget, state.brief.currency)} gift budget` : 'Each elf has a different idea of a perfect gift.';
    $('#round-tag').hidden = !state.result;
    $('#round-tag').textContent = `Round ${state.round}`;
    renderElves(state.result ? roles.length : 0);
    status('The AI model could not start. Try again or replay a saved sample.');
    $('#sample-fallback').hidden = false;
  } finally {
    state.busy = false;
    $('#send').disabled = false;
    renderVerdict();
  }
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  void debate(readBrief());
});

document.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.dataset.preset !== undefined) fillPreset(Number(button.dataset.preset));
  if (button.dataset.remove !== undefined) {
    saved.splice(Number(button.dataset.remove), 1);
    saveStorage();
    renderVerdict();
    const next = $('#saved-items button');
    (next ?? $('.drawer-head button')).focus();
  }
  switch (button.dataset.action) {
    case 'saved':
      $('#saved-notice').textContent = storageAvailable ? '' : 'This browser is keeping the list for this session only.';
      drawer.showModal();
      break;
    case 'sample':
      fillPreset(0);
      void debate(readBrief(), { sample: true });
      break;
    case 'open':
      state.opened = true;
      renderVerdict();
      $('#opened-letter').focus({ preventScroll: true });
      scrollTo($('#verdict'));
      break;
    case 'save': {
      const gift = state.result.winner;
      saved = [{ key: currentSavedKey(), title: gift.title, name: state.brief.name, cost: gift.cost, currency: state.brief.currency }, ...saved].slice(0, 100);
      saveStorage();
      renderVerdict();
      $('.verdict-actions [data-action="again"]').focus({ preventScroll: true });
      announce(storageAvailable ? 'Gift saved to your list.' : 'Gift saved for this session.');
      break;
    }
    case 'again':
      void debate(state.brief, { again: true, sample: state.result.mode === 'sample' });
      break;
  }
});

drawer.addEventListener('click', (event) => { if (event.target === drawer) drawer.close(); });
renderElves();
renderVerdict();
renderSaved();
