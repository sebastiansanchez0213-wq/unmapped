// Random numbers that match the Java game, so planets sit and look the same in both.

const MULT = 0x5DEECE66Dn;
const MASK = (1n << 48n) - 1n;

/** The same sequence as java.util.Random with the same seed. */
export class JavaRandom {
  constructor(seed) {
    this.seed = (BigInt(seed) ^ MULT) & MASK;
  }

  next(bits) {
    this.seed = (this.seed * MULT + 0xBn) & MASK;
    return Number(BigInt.asIntN(32, this.seed >> BigInt(48 - bits)));
  }

  nextInt(bound) {
    if ((bound & -bound) === bound) return Number((BigInt(bound) * BigInt(this.next(31))) >> 31n);
    let bits, value;
    do {
      bits = this.next(31);
      value = bits % bound;
    } while (bits - value + (bound - 1) > 0x7fffffff);
    return value;
  }

  nextDouble() {
    return (this.next(26) * 134217728 + this.next(27)) / 9007199254740992;
  }

  /** The polar method, keeping the second value, as java.util.Random does. */
  nextGaussian() {
    if (this.spare !== undefined) {
      const value = this.spare;
      this.spare = undefined;
      return value;
    }
    let a, b, s;
    do {
      a = 2 * this.nextDouble() - 1;
      b = 2 * this.nextDouble() - 1;
      s = a * a + b * b;
    } while (s >= 1 || s === 0);
    const m = Math.sqrt(-2 * Math.log(s) / s);
    this.spare = b * m;
    return a * m;
  }
}

/** Java's String.hashCode(). */
export function javaHash(text) {
  let h = 0;
  for (let i = 0; i < text.length; i++) h = (Math.imul(h, 31) + text.charCodeAt(i)) | 0;
  return h;
}

/**
 * A small generator whose whole state is one number kept in `holder.rngSeed`, so the simulation state
 * stays plain data that can be saved or sent over a network.
 */
export function nextRandom(holder) {
  let t = (holder.rngSeed = (holder.rngSeed + 0x6D2B79F5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
