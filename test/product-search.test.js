import test from 'node:test';
import assert from 'node:assert/strict';
import { PUBLIC_INITIAL_PRODUCTS } from '../src/lib/publicProducts.js';
import { searchProducts } from '../src/lib/productSearch.js';

test('keeps exact short model searches ahead of unrelated fuzzy matches', () => {
  const results = searchProducts(PUBLIC_INITIAL_PRODUCTS, 'ahu');
  assert.deepEqual(results.map((product) => product.name), [
    'Ahuja NBA-15 Portable Speaker/Amplifier'
  ]);
});

test('searches supported model and product keywords', () => {
  assert.equal(searchProducts(PUBLIC_INITIAL_PRODUCTS, 'OLC-302')[0]?.id, 3);
  assert.equal(searchProducts(PUBLIC_INITIAL_PRODUCTS, 'shv')[0]?.id, 8);
});

test('returns no results for an unrelated query', () => {
  assert.deepEqual(searchProducts(PUBLIC_INITIAL_PRODUCTS, 'not-a-real-product'), []);
});

test('empty search preserves the supplied category-filtered list', () => {
  const categoryProducts = PUBLIC_INITIAL_PRODUCTS.filter((product) => product.category === 'Portable PA & Mics');
  assert.deepEqual(searchProducts(categoryProducts, ''), categoryProducts);
});
