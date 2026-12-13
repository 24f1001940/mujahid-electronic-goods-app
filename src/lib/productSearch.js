import Fuse from 'fuse.js';

const SEARCH_FIELDS = ['name', 'hi', 'ur', 'keywords', 'category'];

function textFor(product) {
  return SEARCH_FIELDS
    .map((field) => typeof product?.[field] === 'string' ? product[field].toLocaleLowerCase() : '')
    .join(' ');
}

export function searchProducts(products, query) {
  const source = Array.isArray(products) ? products : [];
  const normalizedQuery = String(query || '').trim().toLocaleLowerCase();
  if (!normalizedQuery) return source;

  const exactMatches = source.filter((product) => textFor(product).includes(normalizedQuery));
  const exactIds = new Set(exactMatches.map((product) => product.id));
  const fuzzyMatches = new Fuse(source, {
    keys: SEARCH_FIELDS,
    threshold: 0.28,
    ignoreLocation: true,
    minMatchCharLength: 2,
    includeScore: true
  })
    .search(normalizedQuery, { limit: 20 })
    .map((result) => result.item)
    .filter((product) => !exactIds.has(product.id));

  return [...exactMatches, ...fuzzyMatches].slice(0, 20);
}
