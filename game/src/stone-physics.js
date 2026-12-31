// How a stone slides, curls and strikes. Friction on pebbled ice falls as speed rises, so a stone loses pace slowly,
// then all at once; the side force is steady, so the slower it goes the harder it breaks. That is the whole charm.

import { SHEET, STONE_RADIUS } from './sheet.js';

export const TICK = 1 / 60;
const DRAG = 0.0785; // pebble friction: deceleration is DRAG / sqrt(speed)
const BREAK = 0.0172; // sideways pull of a turning stone
const LEAN = 0.0056; // sideways pull of brushing one edge
const RESTITUTION = 0.88;
const GRIP = 0.09; // granite on granite, how much a glancing hit twists

export function makeStone(team, number) {
  return { team, number, x: 0, y: 0, vx: 0, vy: 0, spin: 0, angle: 0, inPlay: false, moving: false, touched: false };
}

export const NO_BROOM = { effort: 0, side: 0 };

/** One tick of a single sliding stone. ice: { drag, curl, memory }; broom: { effort 0..1, side -1 | 0 | 1 }. */
export function glideStone(stone, ice, broom, dt) {
  const speed = Math.hypot(stone.vx, stone.vy);
  if (speed < 0.014) return restStone(stone);
  const keen = ice.memory ? ice.memory.keennessAt(stone.x, stone.y) : 0;
  let drag = (DRAG * ice.drag * (1 - 0.085 * keen)) / Math.sqrt(speed);
  const turning = Math.min(1, Math.abs(stone.spin) / 0.3) * Math.sign(stone.spin);
  let pull = ((BREAK * ice.curl * (1 - 0.3 * keen)) / (0.55 + speed)) * turning;
  if (broom.effort > 0) {
    const across = broom.side === 0;
    drag *= 1 - (across ? 0.135 : 0.05) * broom.effort;
    pull *= 1 - (across ? 0.55 : 0.12) * broom.effort;
    pull += broom.side * LEAN * broom.effort;
  }
  drag = Math.min(drag, 0.55);
  const slowed = Math.max(0, speed - drag * dt);
  const ux = stone.vx / speed;
  const uy = stone.vy / speed;
  stone.vx = ux * slowed - uy * pull * dt;
  stone.vy = uy * slowed + ux * pull * dt;
  stone.spin -= Math.sign(stone.spin) * Math.min(Math.abs(stone.spin), (0.012 / Math.sqrt(speed)) * dt);
  stone.x += stone.vx * dt;
  stone.y += stone.vy * dt;
  stone.angle += stone.spin * dt;
}

function restStone(stone) {
  stone.vx = stone.vy = stone.spin = 0;
  stone.moving = false;
}

/** Rewinds an overlapping pair to the instant they touched, exchanges the blow, and plays the rest of the tick. */
function strikePair(a, b, dt) {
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
  a.x -= a.vx * rewind;
  a.y -= a.vy * rewind;
  b.x -= b.vx * rewind;
  b.y -= b.vy * rewind;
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
  a.x += a.vx * rewind;
  a.y += a.vy * rewind;
  b.x += b.vx * rewind;
  b.y += b.vy * rewind;
  a.moving = b.moving = true;
  a.touched = b.touched = true;
  return hit;
}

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

/** Out over the back line, or touching a side line: the stone is burned off the sheet. */
export function leftTheSheet(stone) {
  return stone.x - STONE_RADIUS > SHEET.backLine || Math.abs(stone.y) + STONE_RADIUS > SHEET.halfWidth;
}

/** One tick of the whole sheet. broomFor(stone) says how the delivered stone is being brushed. */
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

/** Speed that, on ice of this drag, runs a stone exactly this far. */
export function speedToRun(distance, ice) {
  return Math.pow(2.5 * DRAG * ice.drag * Math.max(0.05, distance), 0.4);
}
