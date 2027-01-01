// The whole sheet in miniature, hack to house: the line the stone has run, which stretch was swept, what it would have
// done alone, and where it is bound.

import { RINGS, SHEET, STONE_RADIUS } from '../rules/sheet-lines.js';
import { $, put } from './elements.js';

const [WIDE, TALL] = [600, 66];
const SCALE = WIDE / (SHEET.end - SHEET.start);
const across = (x) => (x - SHEET.start) * SCALE;
const down = (y) => TALL / 2 + y * SCALE;
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

export class SheetStrip {
  constructor() {
    this.canvas = $('strip-sheet');
    this.words = $('strip-words');
  }

  show(rink) {
    const { ratio } = rink.picture;
    if (this.canvas.width !== Math.round(WIDE * ratio)) {
      this.canvas.width = Math.round(WIDE * ratio);
      this.canvas.height = Math.round(TALL * ratio);
    }
    const g = this.canvas.getContext('2d');
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    paintSheet(g, rink.picture.ice.rings);
    const { track, bentLine, forecast, stone } = rink;
    if (bentLine && !rink.struck) line(g, bentLine.path, { colour: '#1c3b66', width: 2, dash: [2, 4] });
    paintTrack(g, track);
    if (forecast && !rink.struck) line(g, forecast.path, { colour: '#e06a10', width: 2.5, dash: [6, 4] });
    for (const s of rink.stones) if (s.inPlay || s === stone) paintStone(g, s, rink.teams[s.team].css, s === stone);
    put(this.words, describe(rink));
  }
}

function paintSheet(g, { outer, inner }) {
  g.fillStyle = '#e4f0f6';
  g.fillRect(0, 0, WIDE, TALL);
  for (const tee of [SHEET.farTee, SHEET.tee]) {
    [css(outer), '#eef6f9', css(inner), '#ffffff'].forEach((fill, i) => {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(across(tee), down(0), RINGS[3 - i].radius * SCALE, 0, 7);
      g.fill();
    });
  }
  const rule = (x, colour, width) => {
    g.fillStyle = colour;
    g.fillRect(across(x) - width / 2, 0, width, TALL);
  };
  rule(SHEET.releaseLine, '#c22f35', 4);
  rule(SHEET.hogLine, '#c22f35', 4);
  rule(SHEET.farTee, '#48627e', 1);
  rule(SHEET.tee, '#48627e', 1);
  g.fillStyle = '#48627e';
  g.fillRect(across(SHEET.hack), down(0) - 0.5, across(SHEET.backLine) - across(SHEET.hack), 1);
  g.fillStyle = '#17202c';
  for (const side of [-1, 1]) g.fillRect(across(SHEET.hack) - 3, down(side * 0.22) - 2, 6, 4);
}

function paintTrack(g, track) {
  for (let i = 1; i < track.length; i++) {
    const [a, b] = [track[i - 1], track[i]];
    g.strokeStyle = b.swept ? '#17a7dc' : '#8fa6b8';
    g.lineWidth = b.swept ? 7 : 3;
    g.lineCap = 'butt';
    g.beginPath();
    g.moveTo(across(a.x), down(a.y));
    g.lineTo(across(b.x) + 0.6, down(b.y));
    g.stroke();
  }
}

function line(g, path, { colour, width, dash }) {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.setLineDash(dash);
  g.beginPath();
  for (let i = 0; i < path.length; i += 2) g.lineTo(across(path[i]), down(path[i + 1]));
  g.stroke();
  g.setLineDash([]);
}

function paintStone(g, s, colour, running) {
  const r = STONE_RADIUS * SCALE * 1.45 + (running ? 1.2 : 0);
  for (const [fill, grow] of [['#17202c', 1.5], [colour, 0]]) {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(across(s.x), down(s.y), r + grow, 0, 7);
    g.fill();
  }
}

function describe({ track, stone }) {
  let swept = 0;
  for (let i = 1; i < track.length; i++) if (track[i].swept) swept += track[i].x - track[i - 1].x;
  const run = Math.max(0, stone.x - SHEET.hack);
  return `${run.toFixed(0)} m from the hack${swept > 0.5 ? `, ${swept.toFixed(0)} m of it swept` : ''}`;
}
