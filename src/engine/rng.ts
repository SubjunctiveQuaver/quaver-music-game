// Changing anything in this file changes every seeded round; bump PLAN_ALGORITHM_VERSION if you do.

/** cyrb128: hashes a string into four 32-bit words. */
export function hash128(str: string): [number, number, number, number] {
  let h1 = 1779033703, h2 = 3144134277, h3 = 1013904242, h4 = 2773480762;
  for (let i = 0; i < str.length; i++) {
    const k = str.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

/** sfc32 generator seeded from a string; returns floats in [0, 1). */
export function createRng(seed: string): () => number {
  let [a, b, c, d] = hash128(seed);
  return () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
}

/** Short, stable hex digest for fingerprints and IDs. */
export function shortHash(str: string): string {
  return hash128(str)[0].toString(16).padStart(8, '0');
}

// Crockford base32: no I, L, O or U, so codes are easy to read aloud.
const SEED_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

export function generateSeed(length = 8): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => SEED_ALPHABET[b % 32]).join('');
}

export function isValidSeed(seed: string): boolean {
  return /^[0-9A-Z]{1,16}$/.test(seed);
}
