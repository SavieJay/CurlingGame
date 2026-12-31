// Runs the evening: calls each phase of a throw in turn (aim, slide, travel, rest, tally), moves the camera, lets
// the player or the rival skip act, and tells the painters, the scoreboard and the sound what just happened.

import { SHEET, STONE_RADIUS, HOUSE_RADIUS, distanceToTee, ringUnder } from './sheet.js';
import { stepStones, TICK } from './stone-physics.js';
import { gradeRelease, lineToBroom, releaseSlip, releaseStone, restingLine, weightName } from './delivery.js';
import { otherTeam, inTheHouse } from './curling-rules.js';
import { Match } from './match.js';
import { IceMemory } from './ice-memory.js';
import { SweepCrew } from './sweeping.js';
import { playOut, playOn } from './shot-solver.js';
import { adviseSweep, chooseShot, unsteady } from './rival-skip.js';
import { RinkCamera } from './camera.js';
import { IcePainter } from './paint-ice.js';
import { StonePainter } from './paint-stones.js';
import { Lochside } from './paint-lochside.js';
import { Effects, paintGhost, paintLeftAlone, paintShotLine } from './paint-effects.js';
import { drawSkip, drawSweeper, drawThrower } from './paint-people.js';
import { clamp, mix, seededRandom, smooth } from './random.js';

const TEMPO = 2.1; // ice time runs this much faster than the clock
const SLIDE_TIME = 2.0;
const GATE = 0.84; // where on the slide the release lamp hangs
const REACH = { full: 1, half: 0.62, broom: 0 };

export class RinkDirector {
  constructor({ iceCanvas, playCanvas, hud, scoreboard, sound }) {
    this.icePainter = new IcePainter(iceCanvas);
    this.playCanvas = playCanvas;
    this.g = playCanvas.getContext('2d');
    this.hud = hud;
    this.scoreboard = scoreboard;
    this.sound = sound;
    this.camera = new RinkCamera();
    this.stonePainter = new StonePainter();
    this.memory = new IceMemory();
    this.effects = new Effects();
    this.crews = [new SweepCrew(), new SweepCrew()];
    this.time = 0;
    this.phase = 'idle';
    this.paused = false;
    this.leaving = [];
    this.sharpness = 1;
  }

  resize(width, height, ratio) {
    this.ratio = ratio;
    this.camera.resize(width, height);
    this.icePainter.resize(width, height, ratio * this.sharpness);
    this.playCanvas.width = Math.round(width * ratio);
    this.playCanvas.height = Math.round(height * ratio);
  }

  // ---- setting the sheet

  /**
   * players: 'you' | 'rival' for each side; read: how much of the shot line the skip shows ('full' | 'half' | 'broom').
   * piece: a set piece to lay out instead of an empty sheet.
   */
  beginMatch({ teams, players, ends, stonesPerSide, hammer, ice, read = 'full', seed = Date.now(), piece = null, demo = false, onOver }) {
    this.teams = teams;
    this.players = players;
    this.read = read;
    this.piece = piece;
    this.demo = demo;
    this.onOver = onOver;
    this.random = seededRandom(seed);
    this.memory.wipe();
    this.ice = { drag: ice.drag, curl: ice.curl, memory: this.memory };
    this.lochside = new Lochside(seed % 97);
    this.match = new Match({ ends, stonesPerSide, hammer });
    this.effects.clear();
    this.leaving = [];
    for (const crew of this.crews) crew.wind = 1;
    this.tally = null;
    this.lastShot = null;
    if (piece) this.layOut(piece);
    this.scoreboard.build(this.match, teams);
    this.scoreboard.show(this.match);
    this.camera.watchHouse();
    this.camera.cutTo();
    this.beginAim();
  }

  layOut({ stones }) {
    const { match } = this;
    match.thrown = match.stonesThisEnd - 1;
    for (const [team, x, y] of stones) {
      const stone = match.nextStone();
      Object.assign(stone, { team, x, y, angle: this.random() * 6.28, inPlay: true });
    }
  }

  get throwing() {
    return this.match.throwing;
  }

  get yourThrow() {
    return this.players[this.throwing] === 'you';
  }

  get crew() {
    return this.crews[this.throwing];
  }

  get stones() {
    return this.match.stones;
  }

  // ---- aim

  beginAim() {
    this.phase = 'aim';
    this.clock = 0;
    this.stone = null;
    this.call = '';
    const handle = this.lastShot?.team === this.throwing ? this.lastShot.handle : 1;
    this.shot = { broom: { x: 0, y: -handle * 0.6 }, weight: 53, handle };
    this.preview = null;
    this.camera.watchHouse();
    this.crew.rest(0.45);
    this.scoreboard.show(this.match);
    this.thinking = this.yourThrow ? null : chooseShot(this.match, this.throwing, this.ice, this.teams[this.throwing].taste, this.random);
    this.hud.showAim(this);
  }

  /** The player's hand: broom from the pointer, weight and line from the keys. */
  steerAim(controls, dt) {
    const { broom } = this.shot;
    if (controls.pointer.moved) {
      const at = this.camera.toSheet(controls.pointer.x, controls.pointer.y);
      if (Math.abs(at.y) < SHEET.halfWidth + 0.35) {
        broom.x = clamp(at.x, -2.2, 1.7);
        broom.y = clamp(at.y, -SHEET.halfWidth + 0.05, SHEET.halfWidth - 0.05);
      }
      controls.pointer.moved = false;
      this.preview = null;
    }
    const slow = controls.keys.has('ShiftLeft') ? 0.25 : 1;
    if (controls.upDown) {
      broom.y = clamp(broom.y + controls.upDown * 1.1 * slow * dt, -SHEET.halfWidth + 0.05, SHEET.halfWidth - 0.05);
      this.preview = null;
    }
    if (controls.leftRight) this.changeWeight(controls.leftRight * 26 * slow * dt);
  }

  changeWeight(by) {
    if (this.phase !== 'aim' || !this.yourThrow) return;
    this.setWeight(this.shot.weight + by);
  }

  setWeight(weight) {
    if (this.phase !== 'aim' || !this.yourThrow) return;
    this.shot.weight = clamp(weight, 0, 100);
    this.preview = null;
    this.hud.showWeight(this.shot.weight);
  }

  flipHandle(to = 0) {
    if (this.phase !== 'aim' || !this.yourThrow) return;
    this.shot.handle = to || -this.shot.handle;
    this.preview = null;
    this.sound.tick(true);
    this.hud.showHandle(this.shot.handle);
  }

  readShot() {
    const trace = [];
    const { thrown, firstHit } = playOut(this.stones, this.shot, this.ice, { team: this.throwing, trace });
    this.preview = { path: firstHit ? trace.slice(0, Math.max(4, firstHit.at)) : trace, rest: { x: thrown.x, y: thrown.y }, hit: firstHit };
  }

  /** The rival skip thinks for a few milliseconds a frame, then points the broom and waits a moment. */
  rivalAim(dt) {
    if (this.thinking) {
      const until = performance.now() + 7;
      while (performance.now() < until) {
        const step = this.thinking.next();
        if (!step.done) continue;
        this.thinking = null;
        this.wanted = step.value.shot;
        this.call = step.value.call;
        this.shot.handle = this.wanted.handle;
        this.shot.weight = this.wanted.weight;
        this.hud.showAim(this);
        this.clock = 0;
        break;
      }
      return;
    }
    const ease = 1 - Math.exp(-5 * dt);
    this.shot.broom.x += (this.wanted.broom.x - this.shot.broom.x) * ease;
    this.shot.broom.y += (this.wanted.broom.y - this.shot.broom.y) * ease;
    if (this.clock > (this.demo ? 0.9 : 1.5) / this.hurry) {
      this.shot = this.wanted;
      this.beginSlide();
    }
  }

  // ---- slide

  beginSlide() {
    if (this.phase !== 'aim') return;
    this.readShot();
    this.plan = this.preview;
    this.phase = 'slide';
    this.slide = 0;
    this.stone = this.match.nextStone();
    this.stone.angle = this.shot.handle > 0 ? -1.9 : 1.9;
    this.placeOnSlide(0);
    this.camera.followStone(this.stone);
    this.camera.cutTo();
    this.crew.reset();
    this.sound.release();
    this.hud.showSlide(this);
  }

  placeOnSlide(p) {
    const s = p * 0.45 + p * p * 0.55;
    const x = mix(SHEET.hack + 0.55, SHEET.releaseLine, s);
    this.stone.x = x;
    this.stone.y = Math.tan(lineToBroom(this.shot.broom)) * (x - SHEET.hack);
  }

  /** The player opens their hand: early in the slide that calls the throw off, later it is a release. */
  openHand() {
    if (this.phase !== 'slide' || !this.yourThrow) return;
    if (this.slide < 0.22) {
      this.match.stones.pop();
      this.phase = 'aim';
      this.stone = null;
      this.camera.watchHouse();
      this.camera.cutTo();
      this.hud.showAim(this);
      return;
    }
    const late = this.slide < GATE ? (this.slide - GATE) / (GATE * 0.62) : (this.slide - GATE) / (1 - GATE);
    this.release(releaseSlip(clamp(late, -1, 1), this.shot.handle, this.read === 'full' ? 0.8 : this.read === 'half' ? 0.4 : 0));
  }

  release(slip) {
    const angle = this.stone.angle;
    releaseStone(this.stone, this.shot, this.ice, slip);
    this.stone.angle = angle;
    this.phase = 'travel';
    this.clock = 0;
    this.debt = 0;
    this.travelled = 0;
    this.advice = { effort: 0, side: 0 };
    this.adviceClock = 0;
    this.struck = false;
    this.slip = slip;
    this.leftAlone = this.yourThrow && this.read !== 'broom' ? this.traceLeftAlone() : null;
    this.lastShot = { team: this.throwing, handle: this.shot.handle };
    if (this.yourThrow) {
      this.effects.shout(gradeRelease(slip).toUpperCase(), this.stone.x + 1.4, -1.2, slip.clean ? '#ffe3a1' : '#ffffff');
      if (slip.clean) this.sound.plate();
    }
    this.hud.showTravel(this);
  }

  /** Where the stone would run if nobody brushed: painted faintly, so every stroke of the brooms shows its worth. */
  traceLeftAlone() {
    const path = [];
    const { firstHit } = playOn(this.stones, this.stones.length - 1, this.ice, undefined, path);
    return firstHit ? path.slice(0, Math.max(4, firstHit.at)) : path;
  }

  // ---- travel

  updateTravel(dt, controls) {
    const { crew, stone, match } = this;
    const canBrush = stone.moving && stone.inPlay && !this.struck && stone.x < 1.2;
    let wanted = 0;
    let side = 0;
    this.takeAdvice(dt, canBrush);
    if (this.yourThrow) {
      wanted = canBrush ? controls.takeScrub(dt) : 0;
      if (controls.keys.has('Space')) side = controls.upDown;
      else {
        const at = this.camera.toSheet(controls.pointer.x, controls.scrubY).y - stone.y;
        side = at < -0.42 ? -1 : at > 0.42 ? 1 : 0;
      }
    } else if (canBrush) {
      wanted = this.advice.effort;
      side = this.advice.side;
    }
    crew.brush(wanted, side, dt);

    const wasAt = stone.x;
    this.debt += dt * TEMPO * (this.yourThrow ? 1 : this.hurry);
    let moving = true;
    while (this.debt >= TICK && moving) {
      this.debt -= TICK;
      moving = stepStones(this.stones, this.ice, stone, crew.broom, (a, b, force) => this.onHit(a, b, force), (s) => this.onExit(s));
      this.travelled += 1;
      if (stone.inPlay && stone.moving) {
        if (canBrush) crew.markIce(stone, this.memory);
        if (this.travelled % 2 === 0) this.memory.recordStoneTrack(stone.x, stone.y, Math.hypot(stone.vx, stone.vy) * TICK * 2);
      }
    }
    if (crew.effort > 0.2 && canBrush) {
      const head = crew.headAt(stone);
      this.effects.frost(head.x, head.y + crew.pull * 0.14, crew.effort * 0.8);
    }
    if (wasAt < SHEET.hogLine && stone.x >= SHEET.hogLine && Math.hypot(stone.vx, stone.vy) > 0.5) this.sound.tick(false);
    if (stone.inPlay) this.camera.followStone(stone);
    this.hud.showBrooms(crew, this.yourThrow ? this.advice : null);
    if (!moving && this.clock > 0.4) this.beginRest();
  }

  /** The skip in the house watches the line and shouts; for the rival, the sweepers simply obey. */
  takeAdvice(dt, canBrush) {
    this.adviceClock -= dt * this.hurry;
    if (!canBrush || this.adviceClock > 0) return;
    this.adviceClock = 0.32;
    const was = this.advice;
    this.advice = adviseSweep(this.stones, this.stones.length - 1, this.plan, this.ice, was);
    this.forecast = this.read === 'broom' || !this.yourThrow ? null : playOn(this.stones, this.stones.length - 1, this.ice, this.crew.broom).thrown;
    if (was.effort === this.advice.effort && was.side === this.advice.side) return;
    const words = this.advice.effort === 0 ? 'WHOA!' : this.advice.side === 0 ? 'HURRY!' : this.advice.side < 0 ? 'TOP EDGE!' : 'LOW EDGE!';
    const colour = this.teams[this.throwing].css;
    this.hud.showAdvice(this, this.advice);
    if (this.clock > 0.5) this.effects.shout(words, this.stone.x - 1.5, this.stone.y - 0.8, this.advice.effort ? colour : '#ffffff');
  }

  onHit(a, b, force) {
    this.struck = true;
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;
    this.sound.clack(force);
    this.effects.strike(x, y, force);
    this.camera.shake(Math.min(0.8, force * 0.32));
    if (force > 1.1) this.lochside.cheer(0.5);
  }

  onExit(stone) {
    this.effects.snowPuff(stone.x, stone.y);
    this.leaving.push({ ...stone, fade: 1 });
  }

  // ---- rest

  beginRest() {
    this.phase = 'rest';
    this.clock = 0;
    this.camera.watchHouse();
    const before = this.match.before;
    const thrower = this.throwing;
    const stone = this.stone;
    const ruling = this.match.settleStone();
    this.memory.settleTracks();
    this.memory.frostOver(0.018);
    this.forecast = null;
    const gone = before.filter((was, i) => was.inPlay && !this.stones[i].inPlay && was.team !== thrower).length;
    this.verdict = this.describeShot(ruling, stone, gone);
    if (ruling === 'hogged') {
      this.effects.snowPuff(stone.x, stone.y);
      this.sound.groan();
    } else if (gone > 1 || (stone.inPlay && distanceToTee(stone) < 0.45)) {
      this.lochside.cheer(0.9);
      this.sound.cheer(0.7);
    } else if (gone || inTheHouse(stone)) this.sound.cheer(0.25);
    this.hud.showVerdict(this);
    this.scoreboard.show(this.match);
  }

  describeShot(ruling, stone, gone) {
    if (ruling === 'hogged') return 'Short of the hog line: stone removed';
    if (ruling === 'guard') return 'Protected guard removed: stones go back';
    if (gone > 2) return 'Triple take-out!';
    if (gone === 2) return 'Double take-out!';
    if (gone === 1) return stone.inPlay && inTheHouse(stone) ? 'Hit and stay' : 'Take-out';
    if (!stone.inPlay) return 'Through the house';
    const ring = ringUnder(stone);
    if (ring === 'button') return 'On the button!';
    if (ring) return `Resting in the ${ring}`;
    return 'A guard, out front';
  }

  afterRest() {
    if (!this.match.endIsOver) return this.beginAim();
    this.beginTally();
  }

  // ---- tally

  beginTally() {
    this.phase = 'tally';
    this.clock = 0;
    const endNumber = this.match.end;
    const hadHammer = this.match.hammer;
    const result = this.match.closeEnd();
    this.tally = { ...result, end: endNumber, shown: 0, stolen: result.team !== null && result.team !== hadHammer };
    this.hud.showTally(this, this.tally);
  }

  updateTally() {
    const { tally } = this;
    const due = Math.min(tally.points, Math.floor(this.clock / 0.55));
    if (due > tally.shown) {
      tally.shown = due;
      this.sound.plate();
      const stone = tally.counting[due - 1];
      this.effects.strike(stone.x, stone.y, 0.25);
    }
    if (!tally.posted && this.clock > 0.6 + tally.points * 0.55) {
      tally.posted = true;
      this.scoreboard.show(this.match, tally.end);
      this.sound.plate();
      if (tally.points) {
        this.lochside.cheer(1);
        this.sound.cheer(0.5 + tally.points * 0.15);
      }
    }
    const patience = (this.demo ? 3 : 4.2) + tally.points * 0.55;
    if (this.clock > patience / this.hurry) this.leaveTally();
  }

  leaveTally() {
    const { match } = this;
    if (this.piece || match.winner !== null) {
      this.phase = 'over';
      this.onOver?.({ match, winner: match.winner, tally: this.tally });
      return;
    }
    this.memory.frostOver(0.45);
    this.tally = null;
    this.leaving = [];
    match.startNextEnd();
    this.beginAim();
  }

  /** A click or the space bar hurries past the pauses. */
  skipAhead() {
    if (this.phase === 'rest' && this.clock > 0.25) this.clock = 9;
    else if (this.phase === 'tally' && this.tally.posted) this.clock = 99;
  }

  // ---- every frame

  update(dt, controls) {
    this.time += dt;
    this.lochside?.update(dt, this.time);
    if (this.paused || !this.match) return;
    this.hurry = controls.hurrying ? 3 : 1;
    this.clock += dt;
    if (this.phase === 'aim') {
      if (this.yourThrow) {
        this.steerAim(controls, dt);
        if (!this.preview) this.readShot();
      } else this.rivalAim(dt);
    } else if (this.phase === 'slide') {
      this.slide = Math.min(1, this.slide + (dt / SLIDE_TIME) * (this.yourThrow ? 1 : this.hurry));
      this.placeOnSlide(this.slide);
      this.camera.followStone(this.stone);
      if (!this.yourThrow && this.slide >= GATE) this.release({ ...unsteady(this.teams[this.throwing].taste, this.random), clean: false });
      else if (this.slide >= 1) this.release(releaseSlip(1, this.shot.handle, 0));
    } else if (this.phase === 'travel') this.updateTravel(dt, controls);
    else if (this.phase === 'rest' && this.clock > (this.demo ? 0.9 : 1.25) / this.hurry) this.afterRest();
    else if (this.phase === 'tally') this.updateTally();
    this.effects.update(dt);
    for (const s of this.leaving) s.fade -= dt * 1.6;
    this.leaving = this.leaving.filter((s) => s.fade > 0);
    this.camera.update(dt, this.phase === 'rest' ? 2.4 : this.phase === 'aim' ? 4 : 9);
    const fastest = this.stones.reduce((v, s) => (s.inPlay && s.moving ? Math.max(v, Math.hypot(s.vx, s.vy)) : v), 0);
    this.sound.hearSheet(this.phase === 'slide' ? 1.6 * this.slide : fastest, { effort: this.crew.effort * (this.phase === 'travel' ? 1 : 0), pull: this.crew.pull });
  }

  // ---- the picture

  paint() {
    if (!this.match) return;
    const { g, camera, time } = this;
    const live = this.stones.filter((s) => s.inPlay || s === this.stone && this.phase === 'slide');
    this.icePainter.paint(camera, this.memory, this.lochside.lamps, live, time);
    g.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    g.clearRect(0, 0, camera.width, camera.height);
    this.paintIceLettering();
    if (this.phase === 'aim' && this.preview && this.yourThrow) this.paintRead();
    if (this.phase === 'slide' && this.yourThrow) this.paintGate();
    if (this.leftAlone && !this.struck && (this.phase === 'travel' || this.phase === 'rest')) paintLeftAlone(g, camera, this.leftAlone);
    if (this.phase === 'travel' && this.forecast && !this.struck) paintGhost(g, camera, this.forecast.x, this.forecast.y, '#ffffff', 0.55);
    if (this.phase === 'tally') this.paintMeasure();
    for (const s of this.leaving) this.stonePainter.paint(g, s, this.teams[s.team].cap, camera, this.ratio, { alpha: s.fade });
    for (const s of live) if (camera.sees(s.x)) this.stonePainter.paint(g, s, this.teams[s.team].cap, camera, this.ratio);
    this.effects.paintOnIce(g, camera);
    this.paintCurlers();
    this.lochside.paint(g, camera, time);
    if (this.phase === 'tally') this.paintCounts();
    this.effects.paintSnowfall(g, camera, time);
    this.effects.paintShouts(g, camera);
  }

  /** The loch's name, painted under the frost up the sheet where a real rink wears its sponsors. */
  paintIceLettering() {
    const { g, camera } = this;
    g.fillStyle = 'rgb(18 52 92 / 0.34)';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = `${camera.scale * 1.05}px "Alfa Slab One", serif`;
    for (const [words, x] of [['LANTERN LOCH', -13.5], ['KEEN ICE', -23.5]]) {
      if (camera.sees(x, 5)) g.fillText(words, camera.screenX(x), camera.screenY(0));
    }
  }

  atSpot(x, y, turn, draw) {
    const { g, camera } = this;
    g.save();
    g.translate(camera.screenX(x), camera.screenY(y));
    g.scale(camera.scale, camera.scale);
    g.rotate(turn);
    draw(g);
    g.restore();
  }

  paintRead() {
    const { g, camera, preview, shot } = this;
    const colour = this.teams[this.throwing].css;
    const reach = REACH[this.read];
    if (reach > 0) paintShotLine(g, camera, preview.path, colour, { reach, contact: reach >= 1 && preview.hit ? preview.hit : null });
    const rest = restingLine(shot.weight);
    if (rest === null) return;
    // A brass rule across the sheet where a draw of this weight would die.
    g.strokeStyle = 'rgb(255 205 110 / 0.85)';
    g.lineWidth = 2;
    g.setLineDash([3, 7]);
    g.beginPath();
    g.moveTo(camera.screenX(rest), camera.screenY(-SHEET.halfWidth));
    g.lineTo(camera.screenX(rest), camera.screenY(SHEET.halfWidth));
    g.stroke();
    g.setLineDash([]);
  }

  /** The release gate: let go as the stone slides between the two lamps. */
  paintGate() {
    const { g, camera } = this;
    const s = GATE * 0.45 + GATE * GATE * 0.55;
    const x = mix(SHEET.hack + 0.55, SHEET.releaseLine, s);
    const near = smooth(1.6, 0.1, Math.abs(this.stone.x - x));
    const half = 0.62;
    g.fillStyle = `rgb(255 196 92 / ${0.2 + near * 0.4})`;
    g.fillRect(camera.screenX(x - half), camera.screenY(-SHEET.halfWidth), camera.scale * half * 2, camera.scale * SHEET.halfWidth * 2);
    g.fillStyle = '#ffd27a';
    for (const edge of [-half, half]) g.fillRect(camera.screenX(x + edge) - 1.5, camera.screenY(-SHEET.halfWidth), 3, camera.scale * SHEET.halfWidth * 2);
    g.font = `${camera.scale * 0.26}px "Alfa Slab One", serif`;
    g.textAlign = 'center';
    g.lineWidth = 6;
    g.strokeStyle = '#1a1410';
    g.strokeText('LET GO', camera.screenX(x), camera.screenY(-1.55));
    g.fillStyle = '#ffe3a1';
    g.fillText('LET GO', camera.screenX(x), camera.screenY(-1.55));
  }

  paintCurlers() {
    const team = this.teams[this.throwing] ?? this.teams[0];
    if (this.phase === 'aim') {
      const { broom } = this.shot;
      this.atSpot(broom.x, broom.y, 0, (g) => drawSkip(g, team.kit, Math.sin(this.time * 2)));
      return;
    }
    if (this.phase === 'slide') {
      this.atSpot(this.stone.x - 0.62, this.stone.y, lineToBroom(this.shot.broom), (g) => drawThrower(g, team.kit, this.slide));
      this.paintSweepers(team, 1);
      return;
    }
    if (this.phase === 'travel') {
      const back = smooth(0, 2.2, this.clock);
      if (back < 1) this.atSpot(mix(SHEET.releaseLine - 0.62, SHEET.releaseLine + 0.3, back), this.stone.y, 0, (g) => drawThrower(g, team.kit, 1));
      this.paintSweepers(team, 1);
    }
    if (this.phase === 'rest') this.paintSweepers(team, 1 - smooth(0, 0.8, this.clock));
  }

  paintSweepers(team, presence) {
    const { crew, stone } = this;
    const clear = this.struck || !stone.inPlay || stone.x > 1.3 || this.phase === 'rest' ? 1 : 0;
    crew.standOff += (clear - crew.standOff) * 0.09;
    if (presence <= 0.02) return;
    if (!clear) this.sweepSpot = { x: stone.x, y: stone.y };
    const spot = this.sweepSpot ?? stone;
    const busy = crew.effort > 0.1;
    const stride = Math.sin(this.time * (busy ? 7 : 5) * Math.min(1.4, Math.hypot(stone.vx, stone.vy) + 0.2));
    const lift = busy ? 0 : 0.16;
    this.g.globalAlpha = presence;
    const place = (dx, dy, pull) => {
      const y = clamp(spot.y + dy * (1 + crew.standOff * 0.8), -SHEET.halfWidth - 0.1, SHEET.halfWidth + 0.1);
      const x = spot.x + dx;
      const head = [spot.x + 0.31 - x + lift, spot.y + crew.side * 0.12 * (busy ? 1 : 0) - y + Math.sign(dy) * (lift + crew.standOff * 0.6)];
      this.atSpot(x, y, 0, (g) => drawSweeper(g, team.kit, { stride, pull: busy ? pull : 0, reach: head }));
    };
    place(0.02, -0.74, crew.pull);
    place(0.42, 0.76, -crew.pull);
    this.g.globalAlpha = 1;
  }

  /** The measure swings from the tee through the other side's best stone. */
  paintMeasure() {
    const { g, camera, tally } = this;
    if (tally.team === null) return;
    const rival = this.stones.filter((s) => s.team === otherTeam(tally.team) && inTheHouse(s)).sort((a, b) => distanceToTee(a) - distanceToTee(b))[0];
    const reach = rival ? distanceToTee(rival) - STONE_RADIUS : HOUSE_RADIUS;
    const sweep = smooth(0, 0.9, this.clock) * Math.PI * 2;
    const [cx, cy, r] = [camera.screenX(0), camera.screenY(0), reach * camera.scale];
    g.fillStyle = 'rgb(255 214 130 / 0.26)';
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + sweep);
    g.fill();
    g.strokeStyle = '#ffd27a';
    g.lineWidth = 3.5;
    g.beginPath();
    g.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + sweep);
    g.stroke();
  }

  /** A numbered tin tag on every stone that counts. */
  paintCounts() {
    const { g, camera, tally } = this;
    const size = camera.scale * 0.2;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    tally.counting.slice(0, tally.shown).forEach((stone, i) => {
      const x = camera.screenX(stone.x);
      const y = camera.screenY(stone.y) - camera.scale * 0.36;
      g.strokeStyle = '#ffd27a';
      g.lineWidth = 4;
      g.beginPath();
      g.arc(camera.screenX(stone.x), camera.screenY(stone.y), camera.scale * (STONE_RADIUS + 0.035), 0, 7);
      g.stroke();
      g.fillStyle = '#1a1410';
      g.beginPath();
      g.arc(x, y, size, 0, 7);
      g.fill();
      g.fillStyle = '#fff1cc';
      g.beginPath();
      g.arc(x, y, size * 0.86, 0, 7);
      g.fill();
      g.fillStyle = '#1a1410';
      g.font = `${size * 1.25}px "Alfa Slab One", serif`;
      g.fillText(String(i + 1), x, y + size * 0.06);
    });
  }
}

export { weightName };
