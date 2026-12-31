// Prints what the ice does: run lengths, break and times for each weight, alone and under each way of sweeping.
import { playOut, aimToRest, aimAtStone } from '../game/strategy/shot-solver.js';
import { speedForWeight, weightName } from '../game/physics/delivery-weights.js';
import { makeStone, stepStones } from '../game/physics/sliding-stones.js';
import { releaseStone } from '../game/physics/stone-release.js';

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
