// The far house in miniature, for when the camera is up the ice with the stone.

import { RINGS, SHEET, STONE_RADIUS } from '../rules/sheet-lines.js';
import { $ } from './elements.js';

const [WIDE, TALL, SCALE] = [230, 118, 26];
const at = (x, y) => [WIDE - 54 + x * SCALE, TALL / 2 + y * SCALE];
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

export class HouseMap {
  constructor() {
    this.canvas = $('house-map');
  }

  follow(rink) {
    const { camera, stones, teams, stone, forecast, phase } = rink;
    const away = (phase === 'travel' || phase === 'slide') && camera.x < camera.houseX - 1.2;
    this.canvas.classList.toggle('shown', away && !rink.demo);
    if (!away) return;
    const ratio = rink.picture.ratio;
    if (this.canvas.width !== WIDE * ratio) {
      this.canvas.width = WIDE * ratio;
      this.canvas.height = TALL * ratio;
    }
    const g = this.canvas.getContext('2d');
    const disc = (x, y, r, fill) => {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(...at(x, y), r, 0, 7);
      g.fill();
    };
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = '#dcebf3';
    g.fillRect(0, 0, WIDE, TALL);
    const { outer, inner } = rink.picture.ice.rings;
    [css(outer), '#e6f1f6', css(inner), '#ffffff'].forEach((fill, i) => disc(0, 0, RINGS[3 - i].radius * SCALE, fill));
    g.fillStyle = '#b3262b';
    g.fillRect(at(SHEET.hogLine, 0)[0] - 1.5, 0, 3, TALL);
    if (forecast) {
      g.strokeStyle = '#e06a10';
      g.lineWidth = 2;
      g.beginPath();
      for (let i = 0; i < forecast.path.length; i += 2) g.lineTo(...at(forecast.path[i], forecast.path[i + 1]));
      g.stroke();
    }
    for (const other of stones) {
      if (!other.inPlay && other !== stone) continue;
      disc(other.x, other.y, STONE_RADIUS * SCALE + 1.6, '#1a2230');
      disc(other.x, other.y, STONE_RADIUS * SCALE, teams[other.team].css);
    }
  }
}
