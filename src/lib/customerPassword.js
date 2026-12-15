const HASH_PREFIX = 'pbkdf2-sha256';
const ITERATIONS = 600_000;
const MIN_ITERATIONS = 100_000;
const MAX_ITERATIONS = 1_000_000;
const SALT_BYTES = 16;
const HASH_BYTES = 32;

function toHex(bytes) {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function fromHex(value) {
  if (typeof value !== 'string' || value.length % 2 !== 0 || !/^[a-f0-9]+$/i.test(value)) return null;
  return Uint8Array.from(value.match(/.{2}/g), (byte) => Number.parseInt(byte, 16));
}

function parsePasswordHash(value) {
  if (typeof value !== 'string') return null;
  const match = /^pbkdf2-sha256\$(\d{6,7})\$([a-f0-9]{32})\$([a-f0-9]{64})$/i.exec(value);
  if (!match) return null;
  const iterations = Number(match[1]);
  if (iterations < MIN_ITERATIONS || iterations > MAX_ITERATIONS) return null;
  return { iterations, salt: fromHex(match[2]), expected: fromHex(match[3]) };
}

async function derivePasswordBits(password, salt, iterations) {
  if (!globalThis.crypto?.subtle || !globalThis.crypto?.getRandomValues) {
    throw new Error('Secure password storage is unavailable in this browser.');
  }
  const key = await globalThis.crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  return new Uint8Array(await globalThis.crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    HASH_BYTES * 8
  ));
}

export function isCustomerPasswordHash(value) {
  return parsePasswordHash(value) !== null;
}

export async function hashCustomerPassword(password) {
  if (typeof password !== 'string' || password.length === 0 || password.length > 256) {
    throw new Error('Enter a password between 1 and 256 characters.');
  }
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  const derived = await derivePasswordBits(password, salt, ITERATIONS);
  return `${HASH_PREFIX}$${ITERATIONS}$${toHex(salt)}$${toHex(derived)}`;
}

export async function verifyCustomerPassword(password, encodedHash) {
  const parsed = parsePasswordHash(encodedHash);
  if (!parsed || typeof password !== 'string' || password.length === 0 || password.length > 256) return false;
  const actual = await derivePasswordBits(password, parsed.salt, parsed.iterations);
  let difference = 0;
  for (let i = 0; i < parsed.expected.length; i += 1) difference |= actual[i] ^ parsed.expected[i];
  return difference === 0;
}
