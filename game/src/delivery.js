// From the hack to the hog line: what a weight on the gauge is worth, the line to the broom, and what a poor
// release does to both. Weight 0..70 is a draw and names the spot the stone dies on; above that it is a hit.

import { SHEET } from './sheet.js';
import { speedToRun } from './stone-physics.js';
import { clamp, mix } from './random.js';

export const DRAW_LIMIT = 70;
const SHORTEST = -5.6;
const LONGEST = 1.75;

export const WEIGHTS = [
  { name: 'Guard', from: 0, to: 32 },
  { name: 'Top house', from: 32, to: 47 },
  { name: 'Tee', from: 47, to: 60 },
  { name: 'Back', from: 60, to: 70 },
  { name: 'Hack', from: 70, to: 77 },
  { name: 'Board', from: 77, to: 84 },
  { name: 'Normal', from: 84, to: 93 },
  { name: 'Peel', from: 93, to: 100.01 },
];

export function weightName(weight) {
  return WEIGHTS.find((w) => weight < w.to).name;
}

/** Where a draw of this weight dies on clean ice, along the sheet; null for a hit, which runs through. */
export function restingLine(weight) {
  return weight <= DRAW_LIMIT ? mix(SHORTEST, LONGEST, weight / DRAW_LIMIT) : null;
}

export function weightForRest(x) {
  return clamp(((x - SHORTEST) / (LONGEST - SHORTEST)) * DRAW_LIMIT, 0, DRAW_LIMIT);
}

export function speedForWeight(weight, ice) {
  const drawTo = (x) => speedToRun(x - SHEET.releaseLine, ice);
  if (weight <= DRAW_LIMIT) return drawTo(restingLine(weight));
  return mix(drawTo(LONGEST), 3.75, Math.pow((weight - DRAW_LIMIT) / (100 - DRAW_LIMIT), 1.15));
}

/** The line runs from the hack through the skip's broom. */
export function lineToBroom(broom) {
  return Math.atan2(broom.y, broom.x - SHEET.hack);
}

/** Puts the stone on the release line with the shot's weight, line and turn. slip: { weight, line }, both fractions. */
export function releaseStone(stone, shot, ice, slip = { weight: 0, line: 0 }) {
  const line = lineToBroom(shot.broom) + slip.line * 0.0052;
  const speed = speedForWeight(shot.weight, ice) * (1 + slip.weight * 0.026);
  stone.x = SHEET.releaseLine;
  stone.y = Math.tan(line) * (SHEET.releaseLine - SHEET.hack);
  stone.vx = Math.cos(line) * speed;
  stone.vy = Math.sin(line) * speed;
  stone.spin = shot.handle * 0.85;
  stone.inPlay = true;
  stone.moving = true;
  stone.touched = false;
  return stone;
}

/** How a release timed `late` (-1 early .. 0 clean .. 1 late) comes out of the hand. forgive widens the clean window. */
export function releaseSlip(late, handle, forgive) {
  const clean = 0.14 + 0.16 * forgive;
  const off = Math.max(0, Math.abs(late) - clean) / (1 - clean);
  const miss = Math.sign(late) * Math.pow(off, 1.25) * (1 - 0.35 * forgive);
  return { weight: miss, line: miss * handle * 0.8, clean: off === 0 };
}

export function gradeRelease(slip) {
  const off = Math.abs(slip.weight);
  if (off === 0) return 'Clean release';
  const way = slip.weight > 0 ? 'heavy' : 'light';
  return off < 0.35 ? `A touch ${way}` : off < 0.75 ? `Released ${way}` : `Well ${way}`;
}
