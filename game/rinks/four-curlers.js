// Four curlers to a rink, two stones each, and everybody but the skip takes a broom.

export const ROLES = ['Lead', 'Second', 'Vice', 'Skip'];

/** knack: 'guards' | 'draws' | 'hits' | 'last'; arms and lungs around 1: how hard and how long they sweep. */
export function curler(name, knack, arms, lungs, note) {
  return { name, knack, arms, lungs, note };
}

/** A fresh four for tonight, everyone with their wind. */
export function freshFour(curlers) {
  return curlers.map((c, i) => ({ ...c, role: ROLES[i], wind: 1 }));
}

/** Which of the four throws a side's nth stone (counting from 1): lead first, skip last. */
export function throwerOf(stoneNumber, stonesPerSide) {
  return Math.min(3, Math.floor(((stoneNumber - 1) * 4) / stonesPerSide));
}

/** The two who sweep for a thrower. The skip holds the broom, and the vice holds it when the skip throws. */
export function sweepersFor(thrower) {
  return thrower === 3 ? [0, 1] : [0, 1, 2].filter((i) => i !== thrower);
}

/** Between stones everyone gets some breath back; whoever threw gets more. */
export function catchBreath(four, share) {
  for (const c of four) c.wind = Math.min(1, c.wind + share * c.lungs);
}

const KNACKS = { guards: 'Knack for guards', draws: 'Knack for draws', hits: 'Knack for hits', last: 'Cool on last stones' };
export const knackWords = (c) => KNACKS[c.knack];

/** A curler throwing to their knack has a steadier hand. */
export function hasTheKnack(c, kind, isLate) {
  return c.knack === kind || (c.knack === 'last' && isLate);
}
