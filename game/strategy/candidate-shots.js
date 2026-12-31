// Every shot a curler would think of on this board: draws, guards, freezes, take-outs, rolls, raises and doubles.

import { SHEET, STONE_RADIUS, HOUSE_RADIUS, inTheHouse } from '../rules/sheet-lines.js';
import { aimAtStone, aimToRest, aimThrough } from './shot-solver.js';

const HANDLES = [1, -1];

/** Yields { call, shot } one at a time, both turns of each. */
export function* candidateShots(board, team, ice) {
  const live = board.filter((s) => s.inPlay);
  const mine = live.filter((s) => s.team === team);
  const theirs = live.filter((s) => s.team !== team);
  const guards = live.filter((s) => s.x < -HOUSE_RADIUS && s.x > SHEET.hogLine);
  for (const handle of HANDLES) {
    yield* drawsAndGuards(handle, guards, ice);
    for (const s of mine.filter(inTheHouse).slice(0, 3)) {
      yield { call: 'Guard our shot stone', shot: aimToRest(Math.min(-2.3, s.x - 1.9), s.y * 0.92, handle, ice) };
    }
    for (const s of theirs) yield* answersTo(s, theirs, handle, ice);
    for (const s of mine) {
      if (s.x < -0.6) yield { call: 'Raise it in', shot: aimAtStone(s, 0, 66, handle, ice) };
    }
  }
  yield { call: 'Through the house', shot: aimThrough(0, 1.9, 99, 1, ice) };
}

function* drawsAndGuards(handle, guards, ice) {
  yield { call: 'Draw to the button', shot: aimToRest(0, 0, handle, ice) };
  yield { call: 'Draw the four-foot', shot: aimToRest(-0.5, handle * 0.3, handle, ice) };
  yield { call: 'Draw the wing', shot: aimToRest(-0.2, handle * 1.1, handle, ice) };
  yield { call: 'Centre guard', shot: aimToRest(-3.1, 0, handle, ice) };
  yield { call: 'Corner guard', shot: aimToRest(-2.9, handle * 1.15, handle, ice) };
  for (const g of guards.slice(0, 4)) {
    yield { call: 'Come around the guard', shot: aimToRest(-0.35, g.y * 0.85, handle, ice) };
    yield { call: 'Bury it behind the guard', shot: aimToRest(0.45, g.y * 0.7, handle, ice) };
  }
}

function* answersTo(s, theirs, handle, ice) {
  if (s.x < -HOUSE_RADIUS - 0.4) {
    yield { call: 'Peel the guard', shot: aimAtStone(s, handle * 0.5, 96, handle, ice) };
    return;
  }
  yield { call: 'Freeze to it', shot: aimToRest(s.x - STONE_RADIUS * 2.04, s.y, handle, ice) };
  yield { call: 'Take-out', shot: aimAtStone(s, 0, 88, handle, ice) };
  yield { call: 'Hit and stay', shot: aimAtStone(s, 0, 78, handle, ice) };
  yield { call: 'Hit and roll in', shot: aimAtStone(s, s.y > 0 ? -0.7 : 0.7, 84, handle, ice) };
  yield { call: 'Hit and roll out', shot: aimAtStone(s, s.y > 0 ? 0.8 : -0.8, 86, handle, ice) };
  // Two of theirs close behind one another: catch the first on the side that throws it at the second.
  const next = theirs.find((o) => o !== s && o.x > s.x - 0.1 && Math.hypot(o.x - s.x, o.y - s.y) < 1.3);
  if (next) {
    const way = Math.atan2(next.y - s.y, next.x - s.x);
    if (Math.abs(way) < 1.1) yield { call: 'Double take-out', shot: aimAtStone(s, -Math.sin(way) * 2, 92, handle, ice) };
  }
}
