import assert from 'node:assert/strict';
import test from 'node:test';
import { catalog, presets } from './catalog.js';
import { selectGifts, validateBrief } from './council.js';

test('rejects empty interests, invalid currency and unusable budgets', () => {
  const brief = presets[0];
  assert.equal(validateBrief(brief), '');
  for (const fields of [{ interests: ' ' }, { currency: '__proto__' }, { budget: 0 }, { budget: Infinity }, { budget: -5 }]) {
    assert.notEqual(validateBrief({ ...brief, ...fields }), '');
  }
});

test('keeps each recommendation within budget across currencies, including free gifts', () => {
  for (const currency of ['USD', 'VND', 'EUR', 'THB']) {
    for (const budget of [0.01, 10, 20, 50, 100000, 800000]) {
      const { entries, winner, reason } = selectGifts({ ...presets[0], currency, budget });
      assert.equal(new Set(entries.map(({ role }) => role)).size, 3);
      assert(entries.every(({ cost }) => cost <= budget));
      assert(entries.includes(winner));
      assert(reason.length > 0);
    }
  }
});

test('applies embedding scores and avoids recently heard recommendations', () => {
  const similarities = catalog.map(({ role, usd }) => usd > 0 && role === 'practical' ? 0.8 : 0.4);
  const first = selectGifts(presets[0], similarities);
  const second = selectGifts(presets[0], similarities, first.entries.map(({ id }) => id));
  assert.equal(first.mode, 'ai');
  assert.equal(first.winner.role, 'practical');
  assert.notDeepEqual(first.entries.map(({ id }) => id), second.entries.map(({ id }) => id));
});
