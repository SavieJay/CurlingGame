// From the hack to the hog line: the line to the broom, the instant of letting go, and what a poor release costs.

import { SHEET } from '../rules/sheet-lines.js';
import { speedForWeight } from './delivery-weights.js';

export const GATE = 0.84; // where on the slide the release lamps hang, 0 the hack, 1 the hog line
const EARLY_REACH = GATE * 0.62;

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

/** The half-width of a clean release, as a share of each side of the gate. steady 0 is an ordinary hand. */
const cleanShare = (steady) => 0.14 + 0.16 * steady;

/** The stretch of the slide where letting go is clean, for the lamps to mark: [from, to], both 0..1. */
export function cleanGate(steady) {
  return [GATE - cleanShare(steady) * EARLY_REACH, GATE + cleanShare(steady) * (1 - GATE)];
}

/** How a release at `slide` (0..1 down the ice) comes out of the hand. */
export function slipOfRelease(slide, handle, steady) {
  const late = Math.max(-1, Math.min(1, slide < GATE ? (slide - GATE) / EARLY_REACH : (slide - GATE) / (1 - GATE)));
  const clean = cleanShare(steady);
  const off = Math.max(0, Math.abs(late) - clean) / (1 - clean);
  const miss = Math.sign(late) * Math.pow(off, 1.25) * (1 - 0.3 * Math.min(1, steady));
  return { weight: miss, line: miss * handle * 0.8, clean: off === 0 };
}

export function gradeRelease(slip) {
  const off = Math.abs(slip.weight);
  if (off === 0) return 'Clean release';
  const way = slip.weight > 0 ? 'heavy' : 'light';
  return off < 0.35 ? `A touch ${way}` : off < 0.75 ? `Released ${way}` : `Well ${way}`;
}
