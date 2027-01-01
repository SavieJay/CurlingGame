// What the last stone of an end is playing for. Draw it nearer the tee than their best and it counts, with every stone
// of ours already in there; miss, and the end is worth whatever is lying now.

import { bestAgainst, lyingFor } from '../rules/scoring.js';
import { distanceToTee, HOUSE_RADIUS, STONE_RADIUS } from '../rules/sheet-lines.js';
import { planKept } from './end-plans.js';

/** { reach, inside, outside }: the ring to beat, and the points and plain meaning of finishing in it or not. need: a set piece's target. */
export function lastStoneWorth(match, team, { plan, need }) {
  const { stones } = match;
  const rival = bestAgainst(team, stones);
  const reach = rival ? distanceToTee(rival) : HOUSE_RADIUS + STONE_RADIUS;
  const already = stones.filter((s) => s.inPlay && s.team === team && distanceToTee(s) < reach).length;
  const worth = (points) => ({ points, means: need ? (points >= need ? 'solved' : `we need ${need}`) : meaning(points, match, team, plan) });
  return { reach, inside: worth(already + 1), outside: worth(lyingFor(team, stones)) };
}

function meaning(points, match, team, plan) {
  const [ours, theirs] = [match.total(team) + Math.max(0, points), match.total(1 - team) + Math.max(0, -points)];
  if (match.end >= match.ends) {
    if (ours === theirs) return 'extra end';
    return ours > theirs ? `we win ${ours}–${theirs}` : `they win ${theirs}–${ours}`;
  }
  if (points < 0) return 'they steal';
  if (points === 0) return 'keep the hammer';
  return plan && planKept(plan, { team, points }, team) ? 'plan kept' : 'hammer gone';
}
