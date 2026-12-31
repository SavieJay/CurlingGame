// Moves every stone on the sheet one tick at a time: friction, curl, collisions, and off over the edge.

import { SHEET, STONE_RADIUS } from '../rules/sheet-lines.js';
import { frictionAt } from './pebble-friction.js';
import { curlAt, slowTurn } from './stone-curl.js';
import { strikeStones } from './stone-collisions.js';

export const TICK = 1 / 60;
const STILL = 0.014; // slower than this and the pebble holds it
export const NO_BROOM = { effort: 0, side: 0 };

export function makeStone(team, number) {
  return { team, number, x: 0, y: 0, vx: 0, vy: 0, spin: 0, angle: 0, inPlay: false, moving: false, touched: false };
}

/** One tick of a single stone. ice: { drag, curl, memory }; broom: { effort, side -1 | 0 | 1 }. */
export function glideStone(stone, ice, broom, dt) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < STILL) return restStone(stone);
  const keen = ice.memory ? ice.memory.keennessAt(stone.x, stone.y) : 0;
  const pull = curlAt(speed, stone.spin, ice, keen, broom);
  const slowed = Math.max(0, speed - frictionAt(speed, ice, keen, broom) * dt);
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  stone.vx = ux * slowed - uy * pull * dt;
  stone.vy = uy * slowed + ux * pull * dt;
  stone.spin = slowTurn(stone.spin, speed, dt);
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt;
}

function restStone(stone) {
  stone.vx = stone.vy = stone.spin = 0;
  stone.moving = false;
}

/** Out over the back line, or touching a side line: the stone is off the sheet. */
export function leftTheSheet(stone) {
  return stone.x - STONE_RADIUS > SHEET.backLine || Math.abs(stone.y) + STONE_RADIUS > SHEET.halfWidth;
}

/** One tick of the whole sheet; only the `swept` stone feels the broom. Answers whether anything still moves. */
export function stepStones(stones, ice, swept, broom, onHit, onExit) {
  let anyMoving = false;
  for (const stone of stones) {
    if (!stone.inPlay || !stone.moving) continue;
    glideStone(stone, ice, stone === swept ? broom : NO_BROOM, TICK);
    anyMoving = true;
  }
  if (!anyMoving) return false;
  strikeStones(stones, TICK, onHit);
  for (const stone of stones) {
    if (!stone.inPlay || !leftTheSheet(stone)) continue;
    stone.inPlay = false;
    stone.moving = false;
    if (onExit) onExit(stone);
  }
  return true;
}
