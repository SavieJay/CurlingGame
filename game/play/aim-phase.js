// Aiming: the broom, the weight and the handle for the player; for a rival, a few milliseconds of thought a frame.

import { SHEET } from '../rules/sheet-lines.js';
import { chooseShot } from '../strategy/rival-skip.js';
import { rivalWarmsUp } from '../strategy/ember-tools.js';
import { weighShot } from '../strategy/shot-odds.js';
import { playOut } from '../strategy/shot-solver.js';
import { broomReach, stoppedByGuard, sweepPastGuard } from '../sweeping/broom-reach.js';
import { HOME } from '../rinks/all-rinks.js';
import { clamp } from '../helpers/easing.js';

const THINKING_TIME = 7; // milliseconds a frame
const HAND = 0.55; // how unsteady we take an ordinary player's hand to be when we quote the odds

export const aimPhase = {
  enter(rink) {
    const handle = rink.lastHandle[rink.throwing];
    rink.stone = null;
    rink.call = '';
    rink.bentLine = null;
    rink.scatter = null;
    rink.chalkWorth();
    rink.camera.stepBack();
    rink.forecast = null;
    rink.shot = { broom: { x: 0, y: -handle * 0.6 }, weight: 53, handle };
    rink.brazier.coolDown();
    rink.sendOutSweepers();
    rink.camera.watchHouse();
    changed(rink);
    if (rink.yourThrow) rink.thinking = null;
    else {
      rivalWarmsUp(rink.brazier, rink.match.stonesLeft(rink.throwing));
      rink.sendOutSweepers();
      rink.thinking = chooseShot(rink.match, rink.throwing, rink.ice, rink.team.taste, rink.random, rink.plans[rink.throwing]);
    }
    rink.hud.showAim(rink);
  },

  update(rink, dt, controls) {
    if (!rink.yourThrow) return rivalAims(rink, dt);
    steer(rink, dt, controls);
    if (!rink.preview) readShot(rink);
    weigh(rink, dt);
  },

  setWeight(rink, weight) {
    rink.shot.weight = clamp(weight, 0, 100);
    changed(rink);
    rink.hud.gauge.show(rink.shot.weight);
  },

  flipHandle(rink, to) {
    rink.shot.handle = to || -rink.shot.handle;
    changed(rink);
    rink.sound.tick(true);
    rink.hud.gauge.turn(rink.shot.handle);
  },

  spendEmber(rink, tool) {
    if (rink.thinking || !rink.brazier.spend(tool)) return;
    rink.sound.ember();
    rink.sendOutSweepers();
    if (tool === 'viceWord') {
      rink.thinking = chooseShot(rink.match, rink.throwing, rink.ice, HOME.taste, rink.random, rink.plans[rink.throwing]);
      while (rink.thinking) thinkFor(rink, 50);
      Object.assign(rink.shot, rink.wanted);
      changed(rink);
    }
    rink.hud.showAim(rink);
  },
};

/** Any change to the shot throws the last reading away. */
function changed(rink) {
  rink.preview = null;
  rink.odds = {};
  rink.weighing = null;
  rink.settled = 0;
}

function steer(rink, dt, controls) {
  const { broom } = rink.shot;
  if (controls.pointer.moved) {
    const at = rink.camera.toSheet(controls.pointer.x, controls.pointer.y);
    if (Math.abs(at.y) < SHEET.halfWidth + 0.35) {
      broom.x = clamp(at.x, -2.2, 1.7);
      broom.y = clamp(at.y, -SHEET.halfWidth + 0.05, SHEET.halfWidth - 0.05);
    }
    controls.pointer.moved = false;
    changed(rink);
  }
  const slow = controls.keys.has('ShiftLeft') ? 0.25 : 1;
  if (controls.upDown) {
    broom.y = clamp(broom.y + controls.upDown * 1.1 * slow * dt, -SHEET.halfWidth + 0.05, SHEET.halfWidth - 0.05);
    changed(rink);
  }
  if (controls.leftRight) rink.changeWeight(controls.leftRight * 26 * slow * dt);
}

/** Plays the shot out so its line, its resting place and the sheet it leaves can be shown. */
export function readShot(rink) {
  const { stones: board, shot, ice, throwing: team, crew } = rink;
  const trace = [];
  const { stones, thrown, firstHit } = playOut(board, shot, ice, { team, trace });
  const read = { path: firstHit ? trace.slice(0, Math.max(4, firstHit.at)) : trace, rest: { x: thrown.x, y: thrown.y }, hit: firstHit, stones };
  read.stood = board.filter((s) => s.inPlay).map((s) => ({ ...s }));
  read.past = rink.yourThrow && stoppedByGuard(shot, firstHit, team) ? sweepPastGuard(board, shot, ice, team, crew.strength) : null;
  rink.preview = read;
}

/** What the brooms will be asked for: the shot as read, or, when a guard is in the way, the way past it. */
export function wishFor({ path, rest, hit, stones, past }) {
  return past ? { path: past.path, rest: past.rest, hit: null, stones: past.stones, broom: past.broom } : { path, rest, hit, stones, broom: null };
}

/** Once the broom has been still a moment, its sweepers' reach, the odds and the other skip's best answer are read. */
function weigh(rink, dt) {
  if (rink.read === 'broom') return;
  rink.settled += dt;
  if (rink.settled < 0.12) return;
  const { match, shot, ice, throwing, random, teams, odds, preview, crew } = rink;
  preview.reach ??= shot.weight <= 70 ? broomReach(rink.stones, shot, ice, throwing, crew.strength) : { none: true };
  const shake = HAND / (0.7 + rink.steadiness * 0.6);
  rink.weighing ??= weighShot({ match, shot: structuredClone(shot), ice, team: throwing, broom: preview.past?.broom, shake, rivalTaste: teams[1 - throwing].taste, random }, odds);
  const until = performance.now() + 4;
  while (performance.now() < until && !rink.weighing.next().done);
}

function thinkFor(rink, milliseconds) {
  const until = performance.now() + milliseconds;
  while (performance.now() < until) {
    const step = rink.thinking.next();
    if (!step.done) continue;
    rink.thinking = null;
    rink.wanted = step.value.shot;
    rink.call = step.value.call;
    return;
  }
}

function rivalAims(rink, dt) {
  if (rink.thinking) {
    thinkFor(rink, THINKING_TIME);
    if (rink.thinking) return;
    rink.shot.handle = rink.wanted.handle;
    rink.shot.weight = rink.wanted.weight;
    rink.hud.showAim(rink);
    rink.clock = 0;
    return;
  }
  const ease = 1 - Math.exp(-5 * dt);
  rink.shot.broom.x += (rink.wanted.broom.x - rink.shot.broom.x) * ease;
  rink.shot.broom.y += (rink.wanted.broom.y - rink.shot.broom.y) * ease;
  if (rink.clock <= (rink.demo ? 0.9 : 1.5) / rink.hurry) return;
  rink.shot = rink.wanted;
  rink.enter('slide');
}
