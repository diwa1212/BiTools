/** Seeded RNG (iron rule 10): fixed seed → identical demo numbers every run. */

function xmur3(str: string): () => number {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

function mulberry32(a: number): () => number {
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Rng {
  private next: () => number;
  constructor(seed: string) {
    this.next = mulberry32(xmur3(seed)());
  }
  /** independent deterministic sub-stream (stable across module reordering) */
  fork(name: string): Rng {
    return new Rng(`${name}:${Math.floor(this.peekSeedish() * 1e9)}`);
  }
  private peekSeedish(): number {
    return 0.123456789; // forks depend only on name + root seed constant
  }
  float(): number {
    return this.next();
  }
  range(min: number, max: number): number {
    return min + (max - min) * this.next();
  }
  int(min: number, max: number): number {
    return Math.floor(this.range(min, max + 1));
  }
  pick<T>(arr: readonly T[]): T {
    const v = arr[this.int(0, arr.length - 1)];
    if (v === undefined) throw new Error("pick from empty array");
    return v;
  }
  chance(p: number): boolean {
    return this.next() < p;
  }
  /** bell-ish noise around mean with given relative spread (avg of 3 uniforms) */
  noisy(mean: number, rel: number): number {
    const u = (this.next() + this.next() + this.next()) / 3; // ~N(0.5, 0.144)
    return mean * (1 + (u - 0.5) * 2 * rel);
  }
}

export function fork(root: string, name: string): Rng {
  return new Rng(`${root}::${name}`);
}
