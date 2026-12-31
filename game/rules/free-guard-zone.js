// The free guard zone: early in an end a guard may be nudged, but not knocked out of play.

import { SHEET, STONE_RADIUS, inTheHouse } from './sheet-lines.js';

export function inFreeGuardZone(stone) {
  return stone.inPlay && stone.x < SHEET.tee - STONE_RADIUS && stone.x - STONE_RADIUS >= SHEET.hogLine - 0.001 && !inTheHouse(stone);
}

/** How many stones must have come to rest before guards are fair game. */
export function guardsProtectedUntil(stonesPerSide) {
  return stonesPerSide >= 6 ? 5 : 3;
}

/** Did this throw knock out a protected guard? before and after are the same stones in the same order. */
export function breaksGuardRule(before, after, thrower, thrownSoFar, stonesPerSide) {
  if (thrownSoFar >= guardsProtectedUntil(stonesPerSide)) return false;
  return before.some((was, i) => was.team !== thrower && inFreeGuardZone(was) && !after[i].inPlay);
}
