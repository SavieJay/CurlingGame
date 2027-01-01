// The slide out of the hack: the stone gathers way, and the hand must open between the lamps.

import { SHEET } from '../rules/sheet-lines.js';
import { cleanGate, GATE, gradeRelease, lineToBroom, releaseStone, slipOfRelease } from '../physics/stone-release.js';
import { kindOfShot } from '../physics/delivery-weights.js';
import { BentLine } from '../sweeping/bent-line.js';
import { hasTheKnack } from '../rinks/four-curlers.js';
import { unsteady } from '../strategy/rival-skip.js';
import { readShot, wishFor } from './aim-phase.js';
import { mix } from '../helpers/easing.js';

const SLIDE_TIME = 2.0;
const CALLED_OFF = 0.22; // let go before this and the throw never happened

/** Where on the ice a point of the slide, 0..1, lies: slow off the hack, quick by the hog line. */
export const slideX = (p) => mix(SHEET.hack + 0.55, SHEET.releaseLine, p * 0.45 + p * p * 0.55);

export const slidePhase = {
  enter(rink) {
    readShot(rink);
    rink.wish = wishFor(rink.preview);
    rink.slide = 0;
    rink.stone = rink.match.nextStone();
    rink.stone.angle = rink.shot.handle > 0 ? -1.9 : 1.9;
    rink.track = [];
    rink.gate = rink.yourThrow ? cleanGate(rink.steadiness) : null;
    place(rink);
    rink.camera.followStone(rink.stone);
    rink.camera.cutTo();
    rink.crew.reset();
    rink.sound.release();
    rink.hud.showSlide(rink);
  },

  update(rink, dt) {
    rink.slide = Math.min(1, rink.slide + (dt / SLIDE_TIME) * (rink.yourThrow ? 1 : rink.hurry));
    place(rink);
    rink.camera.followStone(rink.stone);
    if (!rink.yourThrow && rink.slide >= GATE) letGo(rink, { ...rivalSlip(rink), clean: false });
    else if (rink.slide >= 1) letGo(rink, slipOfRelease(1, rink.shot.handle, 0));
  },

  /** Early in the slide opening the hand calls the throw off; later it is a release. */
  openHand(rink) {
    if (rink.slide >= CALLED_OFF) return letGo(rink, slipOfRelease(rink.slide, rink.shot.handle, rink.steadiness));
    rink.match.stones.pop();
    rink.stone = null;
    rink.phase = 'aim';
    rink.camera.watchHouse();
    rink.camera.cutTo();
    rink.hud.showAim(rink);
  },
};

function place(rink) {
  const x = slideX(rink.slide);
  rink.stone.x = x;
  rink.stone.y = Math.tan(lineToBroom(rink.shot.broom)) * (x - SHEET.hack);
}

function rivalSlip(rink) {
  const c = rink.four[rink.thrower];
  const late = rink.match.stonesLeft(rink.throwing) <= 2;
  const calm = (hasTheKnack(c, kindOfShot(rink.shot.weight), late) ? 0.75 : 1) * (rink.brazier.has('steadyHand') ? 0.4 : 1);
  return unsteady(rink.team.taste.shake * calm, rink.random);
}

function letGo(rink, slip) {
  const { stone, shot, ice } = rink;
  rink.track = [{ x: SHEET.hack, y: 0, swept: false }, { x: stone.x, y: stone.y, swept: false }];
  const angle = stone.angle;
  releaseStone(stone, shot, ice, slip);
  stone.angle = angle;
  rink.lastHandle[rink.throwing] = shot.handle;
  rink.bentLine = rink.yourThrow && rink.read !== 'broom' ? new BentLine(rink.stones, rink.stones.length - 1, ice) : null;
  if (rink.yourThrow) {
    rink.picture.effects.shout(gradeRelease(slip).toUpperCase(), stone.x + 1.4, -1.2, slip.clean ? '#ffe3a1' : '#ffffff');
    if (slip.clean) rink.sound.plate();
  }
  rink.enter('travel');
}
