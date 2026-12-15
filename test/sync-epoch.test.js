import test from 'node:test';
import assert from 'node:assert/strict';
import { isStaleSyncEpoch, normalizeSyncEpoch } from '../src/lib/syncEpoch.js';

test('sync epochs normalize safely and identify devices that missed a reset', () => {
  assert.equal(normalizeSyncEpoch('7'), 7);
  assert.equal(normalizeSyncEpoch(-1), 0);
  assert.equal(normalizeSyncEpoch('invalid'), 0);
  assert.equal(isStaleSyncEpoch(0, 1), true);
  assert.equal(isStaleSyncEpoch('1', 1), false);
  assert.equal(isStaleSyncEpoch(0, 0), false);
});
