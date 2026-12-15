import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SYNC_IMAGE_CHARS,
  PRODUCT_IMAGE_FALLBACK,
  compressBase64IfLarge,
  normalizeProductImageSource
} from '../src/lib/imageUtils.js';

test('accepts supported compressed image types and shop image paths', () => {
  assert.equal(normalizeProductImageSource('data:image/jpeg;base64,abc123=='), 'data:image/jpeg;base64,abc123==');
  assert.equal(normalizeProductImageSource('data:image/png;base64,abc123=='), 'data:image/png;base64,abc123==');
  assert.equal(normalizeProductImageSource('data:image/webp;base64,abc123=='), 'data:image/webp;base64,abc123==');
  assert.equal(normalizeProductImageSource('/images/products/mic-1.webp'), '/images/products/mic-1.webp');
  assert.equal(normalizeProductImageSource(PRODUCT_IMAGE_FALLBACK), PRODUCT_IMAGE_FALLBACK);
});

test('falls back for unsupported, malformed, unsafe, or oversized image sources', () => {
  assert.equal(normalizeProductImageSource('https://example.com/photo.jpg'), PRODUCT_IMAGE_FALLBACK);
  assert.equal(normalizeProductImageSource('data:image/svg+xml;base64,PHN2Zz4='), PRODUCT_IMAGE_FALLBACK);
  assert.equal(normalizeProductImageSource('/images/../private.jpg'), PRODUCT_IMAGE_FALLBACK);
  assert.equal(normalizeProductImageSource(`data:image/jpeg;base64,${'a'.repeat(350_001)}`), PRODUCT_IMAGE_FALLBACK);
  assert.equal(normalizeProductImageSource(null), PRODUCT_IMAGE_FALLBACK);
});

test('does not invoke browser decoding for images already below the sync limit', async () => {
  const smallImage = 'data:image/jpeg;base64,abc123==';
  assert.equal(MAX_SYNC_IMAGE_CHARS, 90_000);
  assert.equal(await compressBase64IfLarge(smallImage), smallImage);
});
