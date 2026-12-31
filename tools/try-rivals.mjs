// Rival against rival with no pictures: node tools/try-rivals.mjs <rival index> <games> [seed]. Prints results, how
// the ends fell for the side with the hammer, how often each plan was kept, and the shot calls.
import { Match } from '../game/rules/match.js';
import { chooseShot, unsteady } from '../game/strategy/rival-skip.js';
import { END_PLANS, planKept, rivalPlan } from '../game/strategy/end-plans.js';
import { releaseStone } from '../game/physics/stone-release.js';
import { stepStones, NO_BROOM } from '../game/physics/sliding-stones.js';
import { HOME, RIVALS } from '../game/rinks/all-rinks.js';
import { FrostMemory } from '../game/physics/frost-memory.js';
import { seededRandom } from '../game/helpers/seeded-random.js';

const rival = RIVALS[Number(process.argv[2] ?? 0)];
const [games, firstSeed] = [Number(process.argv[3] ?? 4), Number(process.argv[4] ?? 100)];
const calls = [{}, {}];
const wins = [0, 0];
const hammerEnds = {};
const plans = {};
for (let g = 0; g < games; g++) {
  const random = seededRandom(firstSeed + g);
  const memory = new FrostMemory();
  const ice = { ...rival.ice, memory };
  const taste = [HOME.taste, rival.taste];
  const match = new Match({ ends: 4, stonesPerSide: 8, hammer: g % 2 });
  for (;;) {
    const hammer = match.hammer;
    const plan = [0, 1].map((t) => rivalPlan({ holdsHammer: t === hammer, lead: match.total(t) - match.total(1 - t), endsLeft: Math.max(1, match.ends - match.end + 1), taste: taste[t], random }));
    while (!match.endIsOver) {
      const team = match.throwing;
      const thinking = chooseShot(match, team, ice, taste[team], random, plan[team]);
      let step = thinking.next();
      while (!step.done) step = thinking.next();
      calls[team][step.value.call] = (calls[team][step.value.call] ?? 0) + 1;
      const stone = releaseStone(match.nextStone(), step.value.shot, ice, unsteady(taste[team].shake, random));
      while (stepStones(match.stones, ice, stone, NO_BROOM)) memory.pending.push({ x: stone.x, y: stone.y, wear: 0.01 });
      memory.settleTracks();
      match.settleStone();
    }
    const end = match.closeEnd();
    const fell = end.team === null ? 'blank' : `${end.team === hammer ? '+' : '-'}${end.points}`;
    hammerEnds[fell] = (hammerEnds[fell] ?? 0) + 1;
    for (const t of [0, 1]) {
      const tally = (plans[END_PLANS[plan[t]].name] ??= [0, 0]);
      tally[0] += planKept(plan[t], end, t) ? 1 : 0;
      tally[1] += 1;
    }
    memory.frostOver(0.45);
    if (match.winner !== null || match.end > 9) break;
    match.startNextEnd();
  }
  if (match.winner !== null) wins[match.winner] += 1;
}
const list = (c) => Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
console.log(`${HOME.name} ${wins[0]} : ${wins[1]} ${rival.name}\n  with the hammer: ${list(hammerEnds)}\n  plans kept: ${Object.entries(plans).map(([k, [a, b]]) => `${k} ${a}/${b}`).join(', ')}\n  home: ${list(calls[0])}\n  rival: ${list(calls[1])}`);
