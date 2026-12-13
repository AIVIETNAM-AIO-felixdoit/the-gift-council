import { catalog } from './catalog.js';

export const roles = [
  { key: 'practical', name: 'Pip', title: 'The Practical Elf', outlook: 'Will they actually use it?', color: '#3a644e' },
  { key: 'sentimental', name: 'Holly', title: 'The Sentimental Elf', outlook: 'Will it mean something?', color: '#9b4050' },
  { key: 'chaotic', name: 'Jinx', title: 'The Chaotic Elf', outlook: 'Will they see it coming?', color: '#665079' },
];

// Fixed exchange assumptions are for estimating a gift category, not live quotes.
export const currencies = { USD: 1, GBP: 0.8, EUR: 0.95, CAD: 1.4, AUD: 1.55, VND: 25000, THB: 36 };

export function money(value, currency) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: value % 1 ? 2 : 0 }).format(value);
}

function estimate(usd, currency) {
  return Math.ceil(usd * currencies[currency]);
}

export function validateBrief(brief) {
  if (typeof brief.interests !== 'string' || brief.interests.trim().length < 3 || brief.interests.length > 240) {
    return 'Add an interest between 3 and 240 characters.';
  }
  if (!Object.hasOwn(currencies, brief.currency) || !Number.isFinite(brief.budget) || brief.budget <= 0 || brief.budget > 999999999) {
    return 'Enter a budget greater than zero and below one billion.';
  }
  return '';
}

const wordPattern = /[\p{L}\p{N}]+/gu;
const stopWords = new Set('and the of with she they this that for their about taking drinking loves love into really likes outdoors outdoorsy'.split(' '));

function interestWords(interests) {
  return [...new Set((interests.toLowerCase().match(wordPattern) ?? []).filter((word) => word.length > 2 && !stopWords.has(word)))];
}

const openings = {
  practical: ['My vote goes to the {gift}. {detail}', 'Let’s give them something they’ll reach for: the {gift}. {detail}'],
  sentimental: ['I’m wrapping the {gift}. {detail}', 'The {gift} gets my vote. {detail}'],
  chaotic: ['I nominate the {gift}. {detail}', 'Hear me out: the {gift}. {detail}'],
};

function responseTo(role, gift) {
  const title = gift.title.toLowerCase();
  const responses = {
    practical: `I like Jinx’s ${title}. I’d still ask what they’ll get out of it after the first day.`,
    sentimental: `Pip’s ${title} makes sense. I’m looking for the one they’ll remember opening.`,
    chaotic: `Holly’s ${title} is sweet. I’m voting for the option that makes them say “Wait, what?”`,
  };
  return responses[role];
}

export function selectGifts(brief, similarities, history = []) {
  const words = interestWords(brief.interests);
  const affordable = catalog.flatMap((gift, index) => {
    const cost = estimate(gift.usd, brief.currency);
    if (cost > brief.budget) return [];
    const giftWords = new Set(`${gift.title} ${gift.interests}`.toLowerCase().match(wordPattern));
    const matched = words.filter((word) => giftWords.has(word));
    const interestFit = (similarities?.[index] ?? 0) + Math.min(matched.length, 3) * 0.028;
    const score = interestFit - history.filter((id) => id === gift.id).length * 0.24;
    return [{ ...gift, cost, score }];
  });

  const shortlist = roles.map(({ key }) => affordable.filter((gift) => gift.role === key).sort((a, b) => b.score - a.score)[0]);
  const entries = shortlist.map((gift, index) => {
    const opening = openings[gift.role][Math.floor(history.length / roles.length) % 2];
    const pitch = opening.replace('{gift}', gift.title.toLowerCase()).replace('{detail}', gift.detail);
    return { ...gift, pitch, reply: responseTo(gift.role, shortlist[(index + 2) % shortlist.length]) };
  });

  // Favor the strongest interest match. Small ties favor leaving room in the budget.
  const winner = [...entries].sort((a, b) => (
    (b.score - 0.025 * b.cost / brief.budget) - (a.score - 0.025 * a.cost / brief.budget)
  ))[0];
  return { entries, winner, reason: winner.detail, mode: similarities ? 'ai' : 'sample' };
}
