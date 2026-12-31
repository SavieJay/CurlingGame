// The rules of the game, with no idea how it is drawn or thrown.

import { SHEET, STONE_RADIUS, HOUSE_RADIUS, distanceToTee } from './sheet.js';

export const otherTeam = (team) => 1 - team;

export function inTheHouse(stone) {
  return stone.inPlay && distanceToTee(stone) - STONE_RADIUS <= HOUSE_RADIUS;
}

/** A stone at rest must be wholly over the far hog line, unless it struck another on the way. */
export function isHogged(stone) {
  return stone.inPlay && !stone.touched && stone.x - STONE_RADIUS < SHEET.hogLine;
}

export function inFreeGuardZone(stone) {
  return stone.inPlay && stone.x < SHEET.tee - STONE_RADIUS && stone.x - STONE_RADIUS >= SHEET.hogLine - 0.001 && !inTheHouse(stone);
}

/** Before this many stones have come to rest, an opponent's guard may be moved but not removed. */
export function guardsProtectedUntil(stonesPerSide) {
  return stonesPerSide >= 6 ? 5 : 3;
}

/** Did this throw knock out a protected guard? before and after are the same stones in the same order. */
export function breaksGuardRule(before, after, thrower, thrownSoFar, stonesPerSide) {
  if (thrownSoFar >= guardsProtectedUntil(stonesPerSide)) return false;
  return before.some((was, i) => was.team !== thrower && inFreeGuardZone(was) && !after[i].inPlay);
}

/** One side counts a point for every stone nearer the tee than the other side's best. */
export function scoreEnd(stones) {
  const counting = stones.filter(inTheHouse).sort((a, b) => distanceToTee(a) - distanceToTee(b));
  if (counting.length === 0) return { team: null, points: 0, counting: [] };
  const team = counting[0].team;
  const stop = counting.findIndex((s) => s.team !== team);
  const scoring = stop === -1 ? counting : counting.slice(0, stop);
  return { team, points: scoring.length, counting: scoring };
}

/** The side that scores gives up the hammer; a blank end keeps it where it was. */
export function hammerAfter(end, hammer) {
  return end.team === null ? hammer : otherTeam(end.team);
}
