// Prints what the ice does: run lengths, break and times for each weight, then a few rival-against-rival matches.
import { playOut, aimToRest, aimAtStone } from '../game/src/shot-solver.js';
import { speedForWeight, weightName } from '../game/src/delivery.js';
import { makeStone, stepStones } from '../game/src/stone-physics.js';
import { releaseStone } from '../game/src/delivery.js';
import { Match } from '../game/src/match.js';
import { chooseShot, unsteady } from '../game/src/rival-skip.js';
import { seededRandom } from '../game/src/random.js';
import { IceMemory } from '../game/src/ice-memory.js';

const ice = { drag: 1, curl: 1, memory: null };
const show = (n) => n.toFixed(2).padStart(7);
for (const weight of [5, 20, 40, 53, 65, 74, 80, 88, 97]) {
  const shot = { broom: { x: 0, y: 0 }, weight, handle: 1 };
  const row = [show(weight), weightName(weight).padEnd(11), show(speedForWeight(weight, ice))];
  for (const broom of [{ effort: 0, side: 0 }, { effort: 1, side: 0 }, { effort: 1, side: -1 }, { effort: 1, side: 1 }]) {
    const stone = releaseStone(makeStone(0, 1), shot, ice);
    let ticks = 0;
    let yAtTee = null;
    while (stepStones([stone], ice, stone, broom) && ticks < 9000) { ticks++; if (yAtTee === null && stone.x >= 0) yAtTee = stone.y; }
    row.push(`x${show(stone.x)} y${show(yAtTee ?? stone.y)} t${show(ticks / 60)}`);
  }
  console.log(row.join(' | '));
}
const draw = aimToRest(0, 0, 1, ice);
const out = playOut([], draw, ice);
console.log('button draw', draw, out.thrown.x.toFixed(3), out.thrown.y.toFixed(3));
const target = { ...makeStone(1, 1), x: 0.2, y: 0.5, inPlay: true };
const hit = aimAtStone(target, 0, 88, 1, ice);
const struck = playOut([target], hit, ice);
console.log('nose hit', struck.stones.map((s) => [s.team, s.inPlay, s.x.toFixed(2), s.y.toFixed(2)]));

const games = Number(process.argv[2] ?? 1);
for (let g = 0; g < games; g++) {
  const random = seededRandom(7 + g);
  const taste = [{ guards: 1, hits: 0, draws: 0, shake: 0.35 }, { guards: 1.8, hits: -0.15, draws: 0.2, shake: 0.4 }];
  const memory = new IceMemory();
  const rink = { drag: 1, curl: 1, memory };
  const match = new Match({ ends: 4, stonesPerSide: 8, hammer: g % 2 });
  const calls = {};
  let slowest = 0;
  while (true) {
    while (!match.endIsOver) {
      const team = match.throwing;
      const began = performance.now();
      const think = chooseShot(match, team, rink, taste[team], random);
      let step = think.next();
      while (!step.done) step = think.next();
      slowest = Math.max(slowest, performance.now() - began);
      calls[step.value.call] = (calls[step.value.call] ?? 0) + 1;
      const stone = releaseStone(match.nextStone(), step.value.shot, rink, unsteady(taste[team], random));
      let last = stone.x;
      while (stepStones(match.stones, rink, stone, { effort: 0, side: 0 })) { if (stone.inPlay) memory.recordStoneTrack(stone.x, stone.y, Math.max(0, stone.x - last)); last = stone.x; }
      memory.settleTracks();
      memory.frostOver(0.02);
      match.settleStone();
    }
    match.closeEnd();
    memory.frostOver(0.5);
    if (match.end >= 4 && match.total(0) !== match.total(1)) break;
    if (match.end > 8) break;
    match.startNextEnd();
  }
  console.log(`game ${g}`, match.scores.map((s) => s.join(' ')).join(' / '), 'slowest think', slowest.toFixed(0), 'ms', JSON.stringify(calls));
}
