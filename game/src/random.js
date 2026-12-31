// Seeded randomness, so a rink, a rival's nerves and a set piece can be played again exactly.

export function seededRandom(seed) {
  let s = seed >>> 0;
  return function next() {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function bellCurve(random) {
  // Three rolls summed: close enough to normal, and it never throws a freak.
  return (random() + random() + random() - 1.5) * 1.35;
}

export function pickOne(random, list) {
  return list[Math.floor(random() * list.length) % list.length];
}

export const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
