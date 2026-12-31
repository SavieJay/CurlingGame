// Every set piece must be solvable, and not by accident: tries a fan of brooms, weights and both handles on each.
import { SET_PIECES } from '../game/set-pieces/all-set-pieces.js';
import { playOut } from '../game/strategy/shot-solver.js';
import { makeStone } from '../game/physics/sliding-stones.js';
import { scoreEnd } from '../game/rules/scoring.js';
import { isHogged } from '../game/rules/sheet-lines.js';
import { weightName } from '../game/physics/delivery-weights.js';

const ice = { drag: 1, curl: 1, memory: null };
const only = process.argv[2] === undefined ? null : Number(process.argv[2]);
SET_PIECES.forEach((piece, n) => {
  if (only !== null && n % 4 !== only) return;
  const board = piece.stones.map(([team, x, y]) => ({ ...makeStone(team, 1), x, y, inPlay: true }));
  const before = scoreEnd(board);
  let tried = 0;
  const wins = [];
  for (const handle of [1, -1]) {
    for (let weight = 20; weight <= 100; weight += 2) {
      for (let y = -2.1; y <= 2.1; y += 0.05) {
        const shot = { broom: { x: 0, y }, weight, handle };
        const { stones, thrown } = playOut(board, shot, ice);
        if (isHogged(thrown)) thrown.inPlay = false;
        const end = scoreEnd(stones);
        tried += 1;
        if (end.team === 0 && end.points >= piece.need) wins.push(`${weightName(weight)}${handle > 0 ? '+' : '-'}`);
      }
    }
  }
  const kinds = wins.reduce((c, w) => ((c[w] = (c[w] ?? 0) + 1), c), {});
  console.log(`${piece.name}: lying ${before.team === 0 ? '' : '-'}${before.points}, need ${piece.need}, ${wins.length}/${tried} solve it ${JSON.stringify(kinds)}`);
});
