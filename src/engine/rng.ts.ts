export interface SeededRNG {
  next: () => number;
  range: (min: number, max: number) => number;
  int: (min: number, max: number) => number;
  gauss: (mean: number, stdDev: number) => number;
  chance: (probability: number) => boolean;
  pick: <T>(items: readonly T[]) => T;
}

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createRNG(seed: number): SeededRNG {
  const next = mulberry32(seed);

  const range = (min: number, max: number): number => min + (max - min) * next();

  const int = (min: number, max: number): number => {
    const low = Math.ceil(min);
    const high = Math.floor(max);
    return Math.floor(range(low, high + 1));
  };

  // Box-Muller transform
  const gauss = (mean: number, stdDev: number): number => {
    const u1 = Math.max(next(), 1e-12);
    const u2 = next();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return mean + z0 * stdDev;
  };

  const chance = (probability: number): boolean => next() < probability;

  const pick = <T>(items: readonly T[]): T => {
    if (items.length === 0) {
      throw new Error('Cannot pick from an empty array');
    }
    const idx = Math.floor(next() * items.length);
    return items[Math.min(idx, items.length - 1)];
  };

  return { next, range, int, gauss, chance, pick };
}