export interface IRandomProvider {
  readonly kind: 'crypto' | 'seeded';
  readonly seed: number | null;
  nextInt(min: number, max: number): number;
}

const UINT32_RANGE = 0x100000000;

/**
 * Unbiased integer sampler using rejection sampling over 32-bit uniform words
 * to eliminate modulo bias when (UINT32_RANGE % span) !== 0.
 */
export function sampleUnbiasedInt(
  nextUint32: () => number,
  min: number,
  max: number
): number {
  if (!Number.isInteger(min) || !Number.isInteger(max) || max < min) {
    throw new RangeError(`Invalid integer range [${min}, ${max}]`);
  }
  const span = max - min + 1;
  if (span === 1) {
    return min;
  }
  if (span > UINT32_RANGE) {
    throw new RangeError(`Span ${span} exceeds 32-bit sampler capacity`);
  }
  const limit = UINT32_RANGE - (UINT32_RANGE % span);
  let sample = nextUint32();
  while (sample >= limit) {
    sample = nextUint32();
  }
  return min + (sample % span);
}

/**
 * Cryptographically strong CSPRNG backed by Web Crypto API with safe Math.random fallback
 * if globalThis.crypto is unavailable.
 */
export class CryptoRandomProvider implements IRandomProvider {
  readonly kind = 'crypto' as const;
  readonly seed = null;

  private readonly buffer = new Uint32Array(1);

  nextInt(min: number, max: number): number {
    return sampleUnbiasedInt(() => {
      if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
        globalThis.crypto.getRandomValues(this.buffer);
        return this.buffer[0];
      }
      return Math.floor(Math.random() * UINT32_RANGE) >>> 0;
    }, min, max);
  }
}

/**
 * Deterministic Mulberry32 PRNG for reproducible runs, shareable seeds, and deterministic tests.
 */
export class Mulberry32RandomProvider implements IRandomProvider {
  readonly kind = 'seeded' as const;
  readonly seed: number;
  private state: number;

  constructor(seed: number) {
    this.seed = seed >>> 0;
    this.state = this.seed;
  }

  private nextUint32(): number {
    let t = (this.state += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return (t ^ (t >>> 14)) >>> 0;
  }

  nextInt(min: number, max: number): number {
    return sampleUnbiasedInt(() => this.nextUint32(), min, max);
  }
}

export function createRandomProvider(seed: number | null = null): IRandomProvider {
  if (seed !== null && Number.isFinite(seed)) {
    return new Mulberry32RandomProvider(Math.trunc(seed));
  }
  return new CryptoRandomProvider();
}
