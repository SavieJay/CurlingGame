// Runs the evening: keeps what every phase of a throw shares, hands the frame to the phase in play, and tells the
// scoreboard, the slate and the sound what just happened.

import { Match } from '../rules/match.js';
import { END_PLANS } from '../strategy/end-plans.js';
import { lastStoneWorth } from '../strategy/last-stone-worth.js';
import { SweepCrew } from '../sweeping/sweep-crew.js';
import { FrostMemory } from '../physics/frost-memory.js';
import { ShotBook } from '../rules/shot-marks.js';
import { Brazier } from '../strategy/ember-tools.js';
import { kindOfShot } from '../physics/delivery-weights.js';
import { catchBreath, freshFour, hasTheKnack, knackWords, sweepersFor, throwerOf } from '../rinks/four-curlers.js';
import { planPhase } from './plan-phase.js';
import { aimPhase } from './aim-phase.js';
import { slidePhase } from './slide-phase.js';
import { travelPhase } from './travel-phase.js';
import { restPhase } from './rest-phase.js';
import { tallyPhase } from './tally-phase.js';
import { RinkCamera } from './rink-camera.js';
import { RinkPicture } from '../paint/rink-picture.js';
import { makeStone } from '../physics/sliding-stones.js';
import { seededRandom } from '../helpers/seeded-random.js';

const PHASES = { plan: planPhase, aim: aimPhase, slide: slidePhase, travel: travelPhase, rest: restPhase, tally: tallyPhase };
const FORGIVES = { full: 0.8, half: 0.4, broom: 0 };
const KNACK = 0.45;

export class RinkDirector {
  constructor({ iceCanvas, playCanvas, hud, sound }) {
    this.hud = hud;
    this.sound = sound;
    this.camera = new RinkCamera();
    this.picture = new RinkPicture(iceCanvas, playCanvas);
    this.frost = new FrostMemory();
    this.crew = new SweepCrew();
    this.time = 0;
    this.clock = 0;
    this.phase = 'idle';
    this.paused = false;
    this.leaving = [];
  }

  /**
   * players: 'you' | 'rival' for each side; read: how much of the shot line the skip shows ('full' | 'half' | 'broom').
   * piece: a set piece to lay out instead of an empty sheet.
   */
  beginMatch({ teams, players, ends, stonesPerSide, hammer, ice, read = 'full', seed = Date.now(), piece = null, demo = false, onOver }) {
    Object.assign(this, { teams, players, read, piece, demo, onOver });
    this.random = seededRandom(seed);
    this.frost.wipe();
    this.ice = { drag: ice.drag, curl: ice.curl, memory: this.frost };
    this.match = new Match({ ends, stonesPerSide, hammer });
    this.fours = teams.map((t) => freshFour(t.curlers));
    this.braziers = [0, 1].map(() => new Brazier(piece ? 0 : 1));
    this.book = new ShotBook();
    this.plans = [null, null];
    this.planLog = [];
    this.lastHandle = [1, 1];
    this.leaving = [];
    this.tally = null;
    this.speech = null;
    this.stone = null;
    this.scatter = null;
    this.worth = null;
    this.track = [];
    this.camera.stepBack();
    if (piece) this.layOut(piece);
    this.picture.dress(teams[1].rings, seed);
    this.hud.newMatch(this);
    this.camera.watchHouse();
    this.camera.cutTo();
    this.enter(piece ? 'aim' : 'plan');
  }

  layOut({ stones }) {
    this.match.thrown = this.match.stonesThisEnd - 1;
    for (const [team, x, y] of stones) this.match.stones.push(Object.assign(makeStone(team, 0), { x, y, angle: this.random() * 6.28, inPlay: true }));
  }

  enter(phase) {
    this.phase = phase;
    this.clock = 0;
    PHASES[phase]?.enter(this);
  }

  // ---- who and what

  get stones() {
    return this.match.stones;
  }

  get throwing() {
    return this.match.throwing;
  }

  get team() {
    return this.teams[this.throwing];
  }

  get yourThrow() {
    return this.players[this.throwing] === 'you';
  }

  /** The side the slate is written for: whoever at this bench is throwing, else the home side. */
  get bench() {
    return this.yourThrow && !this.match.endIsOver ? this.throwing : Math.max(0, this.players.indexOf('you'));
  }

  get four() {
    return this.fours[this.throwing];
  }

  /** Which of the four has the stone in hand, 0 the lead to 3 the skip. */
  get thrower() {
    return throwerOf(Math.floor(this.match.thrown / 2) + 1, this.match.stonesPerSide);
  }

  get brazier() {
    return this.braziers[this.throwing];
  }

  planOf(team) {
    return this.plans[team] ? END_PLANS[this.plans[team]] : null;
  }

  /** How forgiving the release is for this curler, this weight and whatever the brazier has done for them. */
  get steadiness() {
    const c = this.four[this.thrower];
    const late = this.match.stonesLeft(this.throwing) <= 2;
    return FORGIVES[this.read] + (hasTheKnack(c, kindOfShot(this.shot.weight), late) ? KNACK : 0) + (this.brazier.has('steadyHand') ? 1 : 0);
  }

  knackOf(curler) {
    return `${knackWords(curler)}.`;
  }

  /** The brooms for this stone: two curlers, hot from the brazier if an ember was spent on them. */
  sendOutSweepers() {
    this.crew.stepOut(sweepersFor(this.thrower).map((i) => this.four[i]), { hot: this.brazier.has('hotBrooms') });
  }

  everyoneBreathes(share) {
    for (const four of this.fours) catchBreath(four, share);
  }

  // ---- the player's bench

  setWeight(weight) {
    if (this.phase === 'aim' && this.yourThrow) aimPhase.setWeight(this, weight);
  }

  changeWeight(by) {
    this.setWeight((this.shot?.weight ?? 0) + by);
  }

  flipHandle(to = 0) {
    if (this.phase === 'aim' && this.yourThrow) aimPhase.flipHandle(this, to);
  }

  spendEmber(tool) {
    if (this.phase === 'aim' && this.yourThrow) aimPhase.spendEmber(this, tool);
  }

  pickPlan(id) {
    if (this.phase === 'plan') planPhase.pick(this, id);
  }

  /** The button goes down: push out of the hack, or hurry past whatever is on show. */
  press() {
    if (this.phase === 'aim' && this.yourThrow && this.clock > 0.15) this.enter('slide');
    else if (this.phase === 'rest' && this.clock > 0.25) this.clock = 9;
    else if (this.phase === 'tally' && this.tally.posted) this.clock = 99;
  }

  openHand() {
    if (this.phase === 'slide' && this.yourThrow) slidePhase.openHand(this);
  }

  /** Before the last stone of an end, the skip chalks up what it is worth; a rival's last stone is theirs to count. */
  chalkWorth() {
    const { match, yourThrow, read, throwing } = this;
    this.worth = yourThrow && match.isLastStone && read !== 'broom' ? lastStoneWorth(match, throwing, { plan: this.plans[throwing], need: this.piece?.need }) : null;
  }

  /** The other skip has something to say about it. */
  say(mood) {
    const team = this.players.indexOf('rival');
    const words = this.teams[team]?.says?.[mood];
    if (words && !this.demo) this.speech = { words, team, age: 0, life: 3.6 };
  }

  // ---- every frame

  resize(width, height, ratio, inset) {
    this.camera.resize(width, height, inset);
    this.picture.resize(width, height, ratio);
  }

  update(dt, controls) {
    this.time += dt;
    this.picture.update(dt, this.time);
    if (this.paused || !this.match) return;
    this.hurry = controls.hurrying ? 3 : 1;
    this.clock += dt;
    PHASES[this.phase]?.update(this, dt, controls);
    this.picture.effects.update(dt);
    if (this.speech && (this.speech.age += dt) > this.speech.life) this.speech = null;
    for (const s of this.leaving) s.fade -= dt * 1.6;
    this.leaving = this.leaving.filter((s) => s.fade > 0);
    this.camera.update(dt, this.phase === 'rest' ? 2.4 : this.phase === 'aim' ? 4 : 9);
    this.listen();
  }

  listen() {
    const fastest = this.stones.reduce((v, s) => (s.inPlay && s.moving ? Math.max(v, Math.hypot(s.vx, s.vy)) : v), 0);
    const brushing = { effort: this.phase === 'travel' ? this.crew.effort : 0, pull: this.crew.pull };
    this.sound.hearSheet(this.phase === 'slide' ? 1.6 * this.slide : fastest, brushing);
  }

  paint() {
    if (!this.match) return;
    this.picture.paint(this);
    this.hud.follow(this);
  }
}
