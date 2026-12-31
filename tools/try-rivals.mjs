// Rival against rival with no pictures: node tools/try-rivals.mjs <rival index> <games>. Prints results and shot calls.
import { Match } from '../game/src/match.js';
import { chooseShot, unsteady } from '../game/src/rival-skip.js';
import { releaseStone } from '../game/src/delivery.js';
import { stepStones, NO_BROOM } from '../game/src/stone-physics.js';
import { HOME, RIVALS } from '../game/src/rinks.js';
import { IceMemory } from '../game/src/ice-memory.js';
import { seededRandom } from '../game/src/random.js';

const rival = RIVALS[Number(process.argv[2] ?? 0)];
const calls = [{}, {}];
const wins = [0, 0];
const ends = {};
for (let g = 0; g < Number(process.argv[3] ?? 4); g++) {
  const random = seededRandom(100 + g);
  const memory = new IceMemory();
  const ice = { ...rival.ice, memory };
  const taste = [HOME.taste, rival.taste];
  const match = new Match({ ends: 4, stonesPerSide: 8, hammer: g % 2 });
  for (;;) {
    while (!match.endIsOver) {
      const team = match.throwing;
      const thinking = chooseShot(match, team, ice, taste[team], random);
      let step = thinking.next();
      while (!step.done) step = thinking.next();
      calls[team][step.value.call] = (calls[team][step.value.call] ?? 0) + 1;
      const stone = releaseStone(match.nextStone(), step.value.shot, ice, unsteady(taste[team], random));
      while (stepStones(match.stones, ice, stone, NO_BROOM)) memory.pending.push({ x: stone.x, y: stone.y, wear: 0.01 });
      memory.settleTracks();
      match.settleStone();
    }
    const { points } = match.closeEnd();
    ends[points] = (ends[points] ?? 0) + 1;
    memory.frostOver(0.45);
    if (match.winner !== null || match.end > 9) break;
    match.startNextEnd();
  }
  if (match.winner !== null) wins[match.winner] += 1;
}
const list = (c) => Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ');
console.log(`${HOME.name} ${wins[0]} : ${wins[1]} ${rival.name} | points per end ${JSON.stringify(ends)}\n  home: ${list(calls[0])}\n  rival: ${list(calls[1])}`);
