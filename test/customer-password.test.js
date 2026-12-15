import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hashCustomerPassword,
  isCustomerPasswordHash,
  verifyCustomerPassword
} from '../src/lib/customerPassword.js';

test('customer passwords are stored as salted PBKDF2 hashes and verify correctly', async () => {
  const password = 'shop-customer-password';
  const hash = await hashCustomerPassword(password);

  assert.match(hash, /^pbkdf2-sha256\$600000\$/);
  assert.equal(isCustomerPasswordHash(hash), true);
  assert.equal(await verifyCustomerPassword(password, hash), true);
  assert.equal(await verifyCustomerPassword('different-password', hash), false);
});

test('customer password verification rejects malformed hashes and oversized inputs', async () => {
  assert.equal(isCustomerPasswordHash('plaintext-password'), false);
  assert.equal(await verifyCustomerPassword('password', 'pbkdf2-sha256$9999999$00$00'), false);
  assert.equal(await verifyCustomerPassword('x'.repeat(257), await hashCustomerPassword('password')), false);
  await assert.rejects(hashCustomerPassword('x'.repeat(257)), /256 characters/);
});
