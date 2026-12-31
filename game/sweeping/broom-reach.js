// How far the brooms could take this shot either way, read before it is thrown; and whether sweeping can see a draw
// past a guard it would otherwise run into.

import { playOut } from '../strategy/shot-solver.js';
import { distanceToTee, HOUSE_RADIUS } from '../rules/sheet-lines.js';

const HARD = 0.9;
const WAYS_PAST = [-1, 1, 0].flatMap((side) => [0.35, 0.55, 0.75, HARD].map((effort) => ({ effort, side })));

/** The two paths a crew this strong could brush the stone along: all the way on its top edge, and on its low edge. */
export function broomReach(board, shot, ice, team, strength) {
  const pathFor = (side) => {
    const trace = [];
    const { firstHit } = playOut(board, shot, ice, { team, trace, broom: { effort: HARD * strength, side } });
    return firstHit ? trace.slice(0, Math.max(4, firstHit.at)) : trace;
  };
  return { top: pathFor(-1), low: pathFor(1) };
}

/** Only a draw stopped by one of their guards wants seeing past it; a hit, or a bump on our own stone, is meant. */
export function stoppedByGuard(shot, hit, team) {
  return hit !== null && shot.weight <= 70 && hit.stone.team !== team && hit.stone.x < -HOUSE_RADIUS;
}

/** The gentlest-looking way past, as { broom, path, stones, rest }, or null when no broom can save it. */
export function sweepPastGuard(board, shot, ice, team, strength) {
  let best = null;
  for (const way of WAYS_PAST) {
    const broom = { effort: way.effort * strength, side: way.side };
    const path = [];
    const { stones, thrown, firstHit } = playOut(board, shot, ice, { team, broom, trace: path });
    if (firstHit || !thrown.inPlay || distanceToTee(thrown) > HOUSE_RADIUS) continue;
    const worth = distanceToTee(thrown) + way.effort * 0.3;
    if (!best || worth < best.worth) best = { worth, broom, path, stones, rest: { x: thrown.x, y: thrown.y } };
  }
  return best;
}
