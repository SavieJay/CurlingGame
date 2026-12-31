// Granite on granite: exact contact, a lively rebound, and a little twist off a glancing blow.

import { STONE_RADIUS } from '../rules/sheet-lines.js';

const RESTITUTION = 0.88;
const GRIP = 0.09; // how much a glancing hit twists

/** Rewinds an overlapping pair to the instant they touched, exchanges the blow, and plays the rest of the tick. */
export function strikePair(a, b, dt) {
  let dx = b.x - a.x;
  let dy = b.y - a.y;
  const reach = STONE_RADIUS * 2;
  if (dx * dx + dy * dy >= reach * reach) return 0;
  const rvx = b.vx - a.vx;
  const rvy = b.vy - a.vy;
  const closing = dx * rvx + dy * rvy;
  if (closing >= 0) return 0;
  const vv = rvx * rvx + rvy * rvy;
  const gap = dx * dx + dy * dy - reach * reach;
  const back = Math.min(dt, (closing + Math.sqrt(Math.max(0, closing * closing - vv * gap))) / vv);
  const rewind = Math.max(0, back);
  slide(a, -rewind);
  slide(b, -rewind);
  dx = b.x - a.x;
  dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || reach;
  const nx = dx / d;
  const ny = dy / d;
  const hit = -(rvx * nx + rvy * ny);
  if (hit <= 0) return 0;
  const push = ((1 + RESTITUTION) * hit) / 2;
  const slip = -rvx * ny + rvy * nx - STONE_RADIUS * (a.spin + b.spin);
  const rub = Math.max(-GRIP * push, Math.min(GRIP * push, slip / 6));
  a.vx += -push * nx - rub * ny;
  a.vy += -push * ny + rub * nx;
  b.vx += push * nx + rub * ny;
  b.vy += push * ny - rub * nx;
  a.spin += (2 * rub) / STONE_RADIUS;
  b.spin += (2 * rub) / STONE_RADIUS;
  slide(a, rewind);
  slide(b, rewind);
  a.moving = b.moving = true;
  a.touched = b.touched = true;
  return hit;
}

function slide(stone, dt) {
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
}

/** Every touching pair on the sheet, passed over a few times so a run of stones carries the blow through. */
export function strikeStones(stones, dt, onHit) {
  for (let pass = 0; pass < 4; pass++) {
    let struck = false;
    for (let i = 0; i < stones.length; i++) {
      const a = stones[i];
      if (!a.inPlay) continue;
      for (let j = i + 1; j < stones.length; j++) {
        const b = stones[j];
        if (!b.inPlay || !(a.moving || b.moving)) continue;
        const force = strikePair(a, b, dt);
        if (force > 0) {
          struck = true;
          if (onHit) onHit(a, b, force);
        }
      }
    }
    if (!struck) break;
  }
}
