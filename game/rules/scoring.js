// What an end is worth: one side counts every stone nearer the tee than the other side's best.

import { distanceToTee, inTheHouse } from './sheet-lines.js';

const nearestFirst = (a, b) => distanceToTee(a) - distanceToTee(b);

export function scoreEnd(stones) {
  const inside = stones.filter(inTheHouse).sort(nearestFirst);
  if (inside.length === 0) return { team: null, points: 0, counting: [] };
  const team = inside[0].team;
  const stop = inside.findIndex((s) => s.team !== team);
  const counting = stop === -1 ? inside : inside.slice(0, stop);
  return { team, points: counting.length, counting };
}

/** The stone the measure must beat: the other side's best, if they have one in the house. */
export function bestAgainst(team, stones) {
  return stones.filter((s) => s.team !== team && inTheHouse(s)).sort(nearestFirst)[0] ?? null;
}

/** Stones lying for `team`: above nought if they are counting, below if the others are. */
export function lyingFor(team, stones) {
  const end = scoreEnd(stones);
  return end.team === null ? 0 : end.team === team ? end.points : -end.points;
}
