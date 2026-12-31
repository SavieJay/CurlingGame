// Thinks about the shot in hand while the player aims: how often it would come off, what it would leave us lying,
// and the best answer the other skip would have. Works a slice at a time so the brooms never stutter.

import { isHogged } from '../rules/sheet-lines.js';
import { otherTeam } from '../rules/hammer.js';
import { lyingFor } from '../rules/scoring.js';
import { markShot, sheetApart } from '../rules/shot-marks.js';
import { playOut } from './shot-solver.js';
import { bestReply, unsteady, viewOf } from './rival-skip.js';

const TRIES = 20;

/** Iterate it across frames; `into` fills up as it goes: { odds, lying, answer }. */
export function* weighShot({ match, shot, ice, team, broom, shake, rivalTaste, random }, into) {
  const board = match.stones.filter((s) => s.inPlay);
  const wanted = playOut(board, shot, ice, { team, broom });
  if (isHogged(wanted.thrown)) wanted.thrown.inPlay = false;
  into.lying = lyingFor(team, wanted.stones);
  yield;
  let good = 0;
  for (let n = 1; n <= TRIES; n++) {
    const came = playOut(board, shot, ice, { team, broom, slip: unsteady(shake, random) });
    if (markShot(sheetApart(wanted.stones, came.stones, board), isHogged(came.thrown)) >= 3) good += 1;
    if (n >= 8) into.odds = good / n;
    yield;
  }
  if (match.isLastStone) return;
  const answer = yield* bestReply(wanted.stones, otherTeam(team), ice, viewOf({ ...matchFacts(match), thrown: match.thrown + 1 }, rivalTaste, null));
  into.answer = { call: answer.call, lying: lyingFor(team, answer.stones) };
}

const matchFacts = ({ hammer, stonesThisEnd }) => ({ hammer, stonesThisEnd });
