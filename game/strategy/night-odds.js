// Who is likely to win from here, by the lead, the ends left, the hammer and what is lying in the house.

import { lyingFor } from '../rules/scoring.js';

/** The chance, 0..1, that `team` wins the match. */
export function winOdds(match, team) {
  if (match.winner !== null) return match.winner === team ? 1 : 0;
  const closed = match.endIsOver && match.lastEnd ? 1 : 0;
  const ends = Math.max(1, match.ends - match.end + 1 - closed);
  const lead = match.total(team) - match.total(1 - team);
  const hammer = match.hammer === team ? 1 : -1;
  const ripeness = closed ? 0 : match.thrown / match.stonesThisEnd;
  const lying = closed ? 0 : lyingFor(team, match.stones) * ripeness * ripeness;
  return 1 / (1 + Math.exp(-(lead * 1.25 + hammer * 0.7 * (1 - ripeness * 0.6) + lying * 1.05) / Math.sqrt(ends)));
}
