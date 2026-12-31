// What a sheet of stones at rest is worth to a side, given how much of the end is left, the hammer and the plan.

import { SHEET, distanceToTee, inTheHouse } from '../rules/sheet-lines.js';
import { scoreEnd } from '../rules/scoring.js';
import { planKept } from './end-plans.js';

/** view: { hammer, left, stonesThisEnd, taste, plan }. */
export function judgeBoard(stones, team, view) {
  const end = scoreEnd(stones);
  const lying = end.team === null ? 0 : end.team === team ? end.points : -end.points;
  return view.left === 0 ? finalWorth(end, lying, team, view) : passingWorth(stones, end, lying, team, view);
}

function finalWorth(end, lying, team, view) {
  const holdsHammer = view.hammer === team;
  const plan = view.plan && planKept(view.plan, end, team) ? 0.4 : 0;
  if (lying === 0) return (holdsHammer ? 0.35 : -0.35) + plan;
  return lying - Math.sign(lying) * 0.55 + (lying === 1 && holdsHammer ? -0.1 : 0) + plan;
}

function passingWorth(stones, end, lying, team, view) {
  const ripeness = 1 - view.left / view.stonesThisEnd;
  const { guards } = view.taste;
  const shotStone = end.counting[0];
  let worth = lying * (0.15 + 0.7 * ripeness);
  for (const s of stones) {
    if (!s.inPlay) continue;
    const side = s.team === team ? 1 : -1;
    if (inTheHouse(s)) {
      // A stone in the open is only on loan while the other side has shots left; one under cover is money in hand.
      const kept = isCovered(s, stones) ? 1 + 0.35 * guards : 0.55 + 0.45 * ripeness;
      worth += side * kept * (0.16 + 0.38 * (1 - distanceToTee(s) / 2));
      // Behind the tee a stone is a backstop for the other side.
      if (s.x > 0.7) worth -= side * 0.1;
    } else if (s.x > SHEET.hogLine) {
      const centre = Math.abs(s.y) < 0.55;
      const wanted = centre ? view.hammer !== team : view.hammer === team;
      worth += (wanted ? 0.34 : -0.2) * guards * (1 - ripeness * 0.8);
      if (shotStone && Math.abs(s.y - shotStone.y) < 0.24) worth += (shotStone.team === team ? 0.22 : -0.24) * guards;
    }
  }
  return worth;
}

function isCovered(stone, stones) {
  return stones.some((g) => g.inPlay && g !== stone && g.x < stone.x - 0.8 && Math.abs(g.y - stone.y * 0.9) < 0.26);
}
