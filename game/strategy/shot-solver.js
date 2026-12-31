// Plays a shot out before it is thrown: the skip's read for the player, and the rival's way of thinking.

import { SHEET, STONE_RADIUS } from '../rules/sheet-lines.js';
import { makeStone, stepStones, NO_BROOM } from '../physics/sliding-stones.js';
import { DRAW_LIMIT, weightForRest } from '../physics/delivery-weights.js';
import { releaseStone } from '../physics/stone-release.js';
import { clamp } from '../helpers/easing.js';

const LONGEST_RUN = 60 * 60; // a minute of ice time, in ticks

const copyStone = (s) => ({ ...s });

/** Throws `shot` at a copy of the board. trace, when given, collects the stone's path as [x, y, x, y, ...]. */
export function playOut(board, shot, ice, { slip, broom = NO_BROOM, team = 0, trace } = {}) {
  const stones = board.filter((s) => s.inPlay).map(copyStone);
  const thrown = releaseStone(makeStone(team, 0), shot, ice, slip);
  stones.push(thrown);
  return runToRest(stones, thrown, ice, broom, trace);
}

/** Carries on from a board already in motion, as the sweepers must judge it. */
export function playOn(board, thrownIndex, ice, broom = NO_BROOM, trace = null) {
  const stones = board.map(copyStone);
  return runToRest(stones, stones[thrownIndex], ice, broom, trace);
}

function runToRest(stones, thrown, ice, broom, trace) {
  let firstHit = null;
  const onHit = (a, b) => {
    if (firstHit) return;
    const struck = a === thrown ? b : a;
    firstHit = { x: thrown.x, y: thrown.y, stone: copyStone(struck), at: trace ? trace.length : 0 };
  };
  for (let t = 0; t < LONGEST_RUN; t++) {
    if (trace && t % 6 === 0 && thrown.inPlay) trace.push(thrown.x, thrown.y);
    if (!stepStones(stones, ice, thrown, broom, onHit)) break;
  }
  if (trace) trace.push(thrown.x, thrown.y);
  return { stones, thrown, firstHit };
}

/** Where an unhindered stone is when it reaches x; if it dies first, where it died. */
function crossingAt(shot, ice, x) {
  const stone = releaseStone(makeStone(0, 0), shot, ice);
  const alone = [stone];
  let lastX = stone.x;
  let lastY = stone.y;
  for (let t = 0; t < LONGEST_RUN; t++) {
    if (!stepStones(alone, ice, stone, NO_BROOM)) break;
    if (stone.x >= x) {
      const f = (x - lastX) / (stone.x - lastX || 1);
      return { x, y: lastY + (stone.y - lastY) * f };
    }
    lastX = stone.x;
    lastY = stone.y;
  }
  return { x: stone.x, y: stone.y };
}

/** The broom and weight that bring a lone stone to rest at (x, y). */
export function aimToRest(x, y, handle, ice) {
  const shot = { broom: { x: SHEET.tee, y: y - handle * 0.9 }, weight: weightForRest(x), handle };
  for (let tries = 0; tries < 4; tries++) {
    const at = crossingAt(shot, ice, 99);
    shot.weight = clamp(shot.weight + ((x - at.x) / 7.35) * DRAW_LIMIT * 0.95, 0, DRAW_LIMIT);
    shot.broom.y += (y - at.y) * 0.98;
  }
  return shot;
}

/** The broom that sends a stone of this weight through (x, y). */
export function aimThrough(x, y, weight, handle, ice) {
  const shot = { broom: { x: SHEET.tee, y: y - handle * 0.5 }, weight, handle };
  for (let tries = 0; tries < 3; tries++) shot.broom.y += y - crossingAt(shot, ice, x).y;
  return shot;
}

/** A hit on `target` meeting it `offset` radii off centre, so the shooter rolls the other way. */
export function aimAtStone(target, offset, weight, handle, ice) {
  const lift = clamp(offset, -1.8, 1.8) * STONE_RADIUS;
  const depth = Math.sqrt(Math.max(0, 4 * STONE_RADIUS * STONE_RADIUS - lift * lift));
  return aimThrough(target.x - depth, target.y + lift, weight, handle, ice);
}
