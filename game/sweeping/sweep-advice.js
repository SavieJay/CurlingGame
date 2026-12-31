// The skip's eye on the line: tries each way of brushing against where the shot was meant to finish, and calls one.

import { playOn } from '../strategy/shot-solver.js';

const CHOICES = [
  { effort: 0, side: 0 },
  { effort: 1, side: 0 },
  { effort: 1, side: -1 },
  { effort: 1, side: 1 },
];

/**
 * wish: { rest: { x, y }, hit: { y, stone } | null, broom }, the shot as it was read before the throw; broom is the
 * sweeping it was always going to need, when the plan is to bend it past a guard.
 */
export function adviseSweep(stones, thrownIndex, wish, ice, current = null) {
  let best = CHOICES[0];
  let least = Infinity;
  for (const choice of wish.broom ? [wish.broom, ...CHOICES] : CHOICES) {
    let miss = missOf(playOn(stones, thrownIndex, ice, choice), wish);
    miss += choice.effort * 0.05 + (choice.side !== 0 ? 0.02 : 0);
    // A skip who changes the call every second is no help to anyone.
    if (current && current.effort === choice.effort && current.side === choice.side) miss -= 0.09;
    if (miss < least) {
      least = miss;
      best = choice;
    }
  }
  return best;
}

function missOf({ thrown, firstHit }, wish) {
  if (wish.hit) {
    if (!firstHit) return 2;
    const right = firstHit.stone.number === wish.hit.stone.number && firstHit.stone.team === wish.hit.stone.team;
    return Math.abs(firstHit.y - wish.hit.y) + (right ? 0 : 1);
  }
  return Math.hypot(thrown.x - wish.rest.x, thrown.y - wish.rest.y) + (thrown.inPlay ? 0 : 1.5) + (firstHit ? 0.8 : 0);
}

/** The shout that goes with a call, and the plain words for the board. */
export function wordsFor({ effort, side }) {
  if (effort === 0) return { shout: 'WHOA!', plain: 'Brooms up, let it curl' };
  if (side === 0) return { shout: 'HURRY!', plain: 'Sweep! Carry it on' };
  return side < 0 ? { shout: 'TOP EDGE!', plain: 'Brush the top edge, bend it up' } : { shout: 'LOW EDGE!', plain: 'Brush the low edge, bend it down' };
}
