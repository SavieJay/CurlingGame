// The stone on its way: the brooms work, the skips shout, and granite meets granite.

import { SHEET } from '../rules/sheet-lines.js';
import { stepStones, TICK } from '../physics/sliding-stones.js';
import { playOn } from '../strategy/shot-solver.js';
import { adviseSweep, wordsFor } from '../sweeping/sweep-advice.js';
import { BroomStrokes, broomHeadAt } from '../sweeping/broom-strokes.js';

const TEMPO = 2.1; // ice time runs this much faster than the clock
const THINK_EVERY = 0.32;
const REMARKS_AT = -5.6; // where the other skip can first see how it is running
const CLEARED = [, 'One away!', 'Two away! A double!', 'Three away! A triple!'];
const HANDS_OFF = 1.2; // past here the brooms leave the stone alone

export const travelPhase = {
  enter(rink) {
    rink.debt = 0;
    rink.ticks = 0;
    rink.struck = false;
    rink.scatter = null;
    rink.advice = { effort: 0, side: 0 };
    rink.adviceClock = 0;
    rink.strokes = new BroomStrokes();
    rink.remarked = false;
    rink.hud.showTravel(rink);
  },

  update(rink, dt, controls) {
    const { crew, stone, picture } = rink;
    const canBrush = stone.moving && stone.inPlay && !rink.struck && stone.x < HANDS_OFF;
    readTheLine(rink, dt, canBrush);
    const { effort, side } = !canBrush ? { effort: 0, side: 0 } : rink.yourThrow ? playersBroom(rink, dt, controls) : rink.advice;
    if (!canBrush && rink.yourThrow) controls.takeScrub(dt);
    crew.brush(effort, side, dt);
    const wasAt = stone.x;
    const moving = slideOn(rink, dt, canBrush);
    if (crew.effort > 0.2 && canBrush) {
      const head = broomHeadAt(stone, crew.side);
      picture.effects.frost(head.x, head.y + crew.pull * 0.14, crew.effort * 0.8);
    }
    if (wasAt < SHEET.hogLine && stone.x >= SHEET.hogLine && Math.hypot(stone.vx, stone.vy) > 0.5) rink.sound.tick(false);
    if (!rink.struck) rink.bentLine?.measure(stone);
    if (stone.inPlay) rink.camera.followStone(stone);
    if (!moving && rink.clock > 0.4) rink.enter('rest');
  },
};

/** The player's scrubbing: how hard, and on which edge of the stone. */
function playersBroom(rink, dt, controls) {
  const effort = controls.takeScrub(dt);
  if (controls.keys.has('Space')) return { effort, side: controls.upDown };
  const at = rink.camera.toSheet(controls.pointer.x, controls.scrubY).y - rink.stone.y;
  return { effort, side: at < -0.42 ? -1 : at > 0.42 ? 1 : 0 };
}

function slideOn(rink, dt, canBrush) {
  const { crew, stone, frost } = rink;
  rink.debt += dt * TEMPO * (rink.yourThrow ? 1 : rink.hurry);
  let moving = true;
  while (rink.debt >= TICK && moving) {
    rink.debt -= TICK;
    moving = stepStones(rink.stones, rink.ice, stone, crew.broom, (a, b, force) => clash(rink, a, b, force), (s) => offTheSheet(rink, s));
    rink.ticks += 1;
    if (!stone.inPlay || !stone.moving) continue;
    if (rink.ticks % 12 === 0 && !rink.struck) rink.track.push({ x: stone.x, y: stone.y, swept: canBrush && crew.effort > 0.15 });
    if (canBrush) rink.strokes.lay(stone, crew, frost);
    if (rink.ticks % 2 === 0) frost.recordStoneTrack(stone.x, stone.y, Math.hypot(stone.vx, stone.vy) * TICK * 2);
  }
  return moving;
}

/** A few times a second the skip looks down the line again: where it is bound, and what the brooms should do. */
function readTheLine(rink, dt, canBrush) {
  rink.adviceClock -= dt * rink.hurry;
  if (!canBrush || rink.adviceClock > 0) return;
  rink.adviceClock = THINK_EVERY;
  const { stones, ice, crew, stone, yourThrow } = rink;
  const last = stones.length - 1;
  const was = rink.advice;
  rink.advice = adviseSweep(stones, last, rink.wish, ice, was);
  if (yourThrow && rink.read !== 'broom') {
    const path = [];
    const { thrown, firstHit } = playOn(stones, last, ice, crew.broom, path);
    rink.forecast = { x: thrown.x, y: thrown.y, inPlay: thrown.inPlay, path: firstHit ? path.slice(0, Math.max(4, firstHit.at)) : path, hit: firstHit };
    rink.bentLine?.compare(rink.forecast);
  }
  if (stone.x > REMARKS_AT && !rink.remarked) remark(rink);
  if (was.effort > 0 === rink.advice.effort > 0 && was.side === rink.advice.side) return;
  const { shout, plain } = wordsFor(rink.advice);
  if (yourThrow) rink.hud.say(plain, rink.team.css);
  if (rink.clock > 0.5) rink.picture.effects.shout(shout, stone.x - 1.5, stone.y - 0.8, rink.advice.effort ? rink.team.css : '#ffffff');
}

/** Close on the house, between the shooter and where the struck stones were sitting. */
function leanInOnTheHit({ camera, scatter, stones, stone }) {
  const struck = scatter.filter((was, i) => stones[i] !== stone && Math.hypot(stones[i].x - was.x, stones[i].y - was.y) > 0.3);
  const spots = [...struck, stone];
  camera.leanIn(spots.reduce((sum, s) => sum + s.x, 0) / spots.length, spots.reduce((sum, s) => sum + s.y, 0) / spots.length);
}

/** The other skip says how it looks from the far end, and is usually right. */
function remark(rink) {
  if (!rink.yourThrow) return;
  rink.remarked = true;
  const { wish, stones, ice } = rink;
  const { thrown, firstHit } = playOn(stones, stones.length - 1, ice);
  const long = thrown.inPlay ? thrown.x - wish.rest.x : 9;
  if (firstHit && !wish.hit) rink.say('wreck');
  else if (wish.hit) rink.say('fine');
  else rink.say(long > 0.6 ? 'heavy' : long < -0.6 ? 'light' : 'fine');
}

function clash(rink, a, b, force) {
  if (!rink.struck) rink.scatter = rink.stones.map((s) => ({ x: s.x, y: s.y }));
  if (!rink.struck) rink.hud.showStrike(rink);
  rink.struck = true;
  rink.sound.clack(force);
  rink.picture.effects.strike((a.x + b.x) / 2, (a.y + b.y) / 2, force);
  rink.camera.shake(Math.min(0.8, force * 0.32));
  if (force > 1.1) rink.picture.lochside.cheer(0.5);
}

function offTheSheet(rink, stone) {
  rink.picture.effects.snowPuff(stone.x, stone.y);
  rink.leaving.push({ ...stone, fade: 1 });
  const { match, stones, throwing, team, picture } = rink;
  const cleared = match.before.filter((was, i) => was.inPlay && was.team !== throwing && !stones[i].inPlay).length;
  if (stone.team === throwing || !cleared) return;
  rink.hud.say(CLEARED[cleared] ?? `${cleared} away!`, team.css);
  if (cleared < 2) return;
  picture.effects.shout(cleared > 2 ? 'TRIPLE!' : 'DOUBLE!', 0, 0, team.css, 2.2);
  if (!rink.demo) leanInOnTheHit(rink);
  rink.say('bad');
  picture.lochside.cheer(0.9);
  rink.sound.cheer(0.7);
}
