// What a weight on the gauge is worth. 0..70 is a draw and names the spot the stone dies on; above that it is a hit.

import { SHEET } from '../rules/sheet-lines.js';
import { speedToRun } from './pebble-friction.js';
import { clamp, mix } from '../helpers/easing.js';

export const DRAW_LIMIT = 70;
const SHORTEST = -5.6;
const LONGEST = 1.75;
const PEEL_SPEED = 3.75;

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

/** Guards, draws and hits are different crafts, and curlers are better at one than another. */
export function kindOfShot(weight) {
  return weight <= 32 ? 'guards' : weight <= DRAW_LIMIT ? 'draws' : 'hits';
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
  return mix(drawTo(LONGEST), PEEL_SPEED, Math.pow((weight - DRAW_LIMIT) / (100 - DRAW_LIMIT), 1.15));
}
