// Paints one frame of the rink, back to front: ice, lines on the ice, stones, curlers, banks, then words and snow.

import { IcePainter } from './ice-painter.js';
import { StonePainter } from './granite-stones.js';
import { Lochside } from './lochside.js';
import { IceEffects } from './ice-effects.js';
import { paintLetGoGate } from './release-gate.js';
import { paintIceLettering } from './ice-lettering.js';
import { paintBroomReach, paintContact, paintGhost, paintRestingRule, paintShotLine } from './shot-line.js';
import { paintLastStoneRing, paintStakes } from './last-stone-ring.js';
import { paintBend, paintLeftAlone, paintSweptRead } from './swept-line.js';
import { paintScatter } from './struck-stones.js';
import { paintCounts, paintMeasure } from './house-measure.js';
import { paintSpeech } from './speech-bubble.js';
import { CurlersOnIce } from './curlers-on-ice.js';
import { paintSnowfall } from './snowfall.js';

const REACH = { full: 1, half: 0.62, broom: 0 };

export class RinkPicture {
  constructor(iceCanvas, playCanvas) {
    this.ice = new IcePainter(iceCanvas);
    this.canvas = playCanvas;
    this.g = playCanvas.getContext('2d');
    this.granite = new StonePainter();
    this.effects = new IceEffects();
    this.curlers = new CurlersOnIce();
    this.sharpness = 1;
  }

  /** A new match: this rink's ring colours, its own crowd along the banks. */
  dress(rings, seed) {
    this.ice.paintRings(rings);
    this.lochside = new Lochside(seed % 97);
    this.effects.clear();
  }

  resize(width, height, ratio) {
    this.ratio = ratio;
    this.ice.resize(width, height, ratio * this.sharpness);
    this.canvas.width = Math.round(width * ratio);
    this.canvas.height = Math.round(height * ratio);
  }

  update(dt, time) {
    this.lochside?.update(dt, time);
  }

  paint(rink) {
    const { g, ratio } = this;
    const { camera, phase, time } = rink;
    const live = rink.stones.filter((s) => s.inPlay || (s === rink.stone && phase === 'slide'));
    this.ice.paint(camera, rink.frost, this.lochside.lamps, live, time);
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.clearRect(0, 0, camera.width, camera.height);
    paintIceLettering(g, camera, rink.teams[1].name);
    this.paintLines(rink);
    this.effects.paintFrost(g, camera);
    for (const s of rink.leaving) this.granite.paint(g, s, rink.teams[s.team].cap, camera, ratio, { alpha: s.fade });
    for (const s of live) if (camera.sees(s.x)) this.granite.paint(g, s, rink.teams[s.team].cap, camera, ratio);
    if (phase === 'aim' && rink.yourThrow && rink.preview?.hit && !rink.preview.past && REACH[rink.read] === 1) paintContact(g, camera, rink.preview, rink.teams);
    this.effects.paintOnIce(g, camera);
    this.curlers.paint(g, rink);
    this.lochside.paint(g, camera, time);
    if (phase === 'tally') paintCounts(g, camera, rink.tally);
    if (rink.worth && !rink.struck) paintStakes(g, camera, rink);
    if (rink.bentLine && phase === 'travel' && !rink.struck) paintBend(g, camera, rink.bentLine);
    paintSnowfall(g, camera, time);
    this.effects.paintShouts(g, camera);
    if (rink.speech) paintSpeech(g, camera, rink.speech, rink.teams[rink.speech.team]);
  }

  /** Everything drawn on the ice under the stones: reads, gates, ghosts and the measure. */
  paintLines(rink) {
    const { g } = this;
    const { camera, phase, preview, shot, yourThrow, read } = rink;
    if (rink.worth && !rink.struck) paintLastStoneRing(g, camera, rink.worth);
    if (phase === 'aim' && preview && yourThrow) {
      const reach = REACH[read];
      if (reach === 1 && preview.reach?.top) paintBroomReach(g, camera, preview.reach);
      if (reach === 1 && preview.past) paintSweptRead(g, camera, preview.past);
      if (reach > 0) paintShotLine(g, camera, preview.path, rink.team.css, { reach, contact: reach === 1 ? preview.hit : null });
      paintRestingRule(g, camera, shot.weight);
    }
    if (phase === 'slide' && rink.gate) paintLetGoGate(g, camera, rink.gate, rink.stone);
    if (rink.bentLine && !rink.struck && (phase === 'travel' || phase === 'rest')) paintLeftAlone(g, camera, rink.bentLine);
    if (phase === 'travel' && rink.forecast && !rink.struck) {
      paintShotLine(g, camera, rink.forecast.path, '#ffb52e', { ghost: false });
      const end = rink.forecast.hit ?? rink.forecast;
      paintGhost(g, camera, end.x, end.y, '#ffffff', 0.85);
    }
    if (rink.scatter && (phase === 'travel' || phase === 'rest')) paintScatter(g, camera, rink);
    if (phase === 'tally') paintMeasure(g, camera, rink);
  }
}
