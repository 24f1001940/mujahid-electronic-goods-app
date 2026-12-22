import Fuse from 'fuse.js';

const SEARCH_FIELDS = ['name', 'hi', 'ur', 'keywords', 'category'];

function textFor(product) {
  return SEARCH_FIELDS
    .map((field) => typeof product?.[field] === 'string' ? product[field].toLocaleLowerCase() : '')
    .join(' ');
}

const PHONETIC_FIXES = [
  [/\bmike\b|\bmaik\b|\bmyk\b/g, 'mic'],
  [/\bahuj\b|\bahooja\b|\bahujha\b|\bahoojha\b/g, 'ahuja'],
  [/\bfilips\b|\bphilps\b|\bpilips\b/g, 'philips'],
  [/\btrimer\b|\btremmer\b|\btrimar\b/g, 'trimmer'],
  [/\bspiker\b|\bspeker\b|\bspkr\b/g, 'speaker'],
  [/\bamp\b|\bamplifire\b|\bamplifer\b/g, 'amplifier'],
  [/\bwofer\b|\bwufer\b/g, 'woofer'],
  [/\bchargr\b|\bcharjer\b/g, 'charger'],
  [/\bbatery\b|\bbatri\b/g, 'battery'],
  [/\bwatche?s?\b|\bwach\b/g, 'watch'],
  [/\bclok\b|\bklok\b/g, 'clock'],
  [/\bshavr\b|\bshever\b/g, 'shaver'],
  [/\bdavat\b/g, 'dawat']
];

function normalizeVoiceQuery(raw) {
  let q = String(raw || '').trim().toLocaleLowerCase();
  for (const [pattern, replacement] of PHONETIC_FIXES) {
    q = q.replace(pattern, replacement);
  }
  return q.replace(/\s+/g, ' ').trim();
}

export function searchProducts(products, query) {
  const source = Array.isArray(products) ? products : [];
  const rawQuery = String(query || '').trim().toLocaleLowerCase();
  const normalizedQuery = normalizeVoiceQuery(rawQuery);
  if (!normalizedQuery) return source;

  const exactMatches = source.filter((product) => {
    const haystack = textFor(product);
    return haystack.includes(normalizedQuery) || (rawQuery !== normalizedQuery && haystack.includes(rawQuery));
  });
  const exactIds = new Set(exactMatches.map((product) => product.id));
  const fuzzyMatches = new Fuse(source, {
    keys: SEARCH_FIELDS,
    threshold: 0.35,
    ignoreLocation: true,
    minMatchCharLength: 2,
    includeScore: true
  })
    .search(normalizedQuery, { limit: 20 })
    .map((result) => result.item)
    .filter((product) => !exactIds.has(product.id));

  return [...exactMatches, ...fuzzyMatches].slice(0, 20);
}
