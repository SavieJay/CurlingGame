// Everything along the banks: lantern posts, bunting, pines, benches, the kettle on its brazier, and the crowd.

import { SHEET } from '../rules/sheet-lines.js';
import { seededRandom, pickOne } from '../helpers/seeded-random.js';
import { drawDog, drawOnlooker } from './curlers-from-above.js';

const TAU = Math.PI * 2;
const COATS = ['#7a4a2b', '#39567c', '#5b3a63', '#3d6b57', '#8a3b34', '#4a5160', '#a0692c', '#2f4a55'];
const WOOLS = ['#e8b23a', '#d9d2c0', '#c9483f', '#5fa3a8', '#8f6bb0', '#efe6d0', '#d97f36'];
const PENNANTS = ['#e8a31c', '#efe6d0', '#c2323a', '#2f7f86'];

export class Lochside {
  constructor(seed) {
    const random = seededRandom(seed);
    this.lamps = [];
    this.crowd = [];
    this.pines = [];
    this.props = [];
    this.cheering = 0;
    const bank = SHEET.halfWidth;
    for (const side of [-1, 1]) {
      for (let x = SHEET.start - 1; x < 3.4; x += 3.35) {
        this.lamps.push({ x: x + (side > 0 ? 2.54 : 3.08), y: side * (bank + 0.42), reach: 2.5, glow: 1, beat: random() * 9 });
      }
      for (let x = SHEET.start; x < 5; x += 1.5 + random() * 1.9) {
        this.pines.push({ x, y: side * (bank + 2.2 + random() * 1.5), size: 0.7 + random() * 0.6, turn: random() * TAU });
      }
      for (let x = SHEET.start + 2; x < 2.3; ) {
        const busy = x > -8 || x < -33;
        if (random() < (busy ? 0.93 : 0.4)) this.addOnlooker(random, x, side * (bank + 0.62 + random() * 0.42), side > 0 ? -Math.PI / 2 : Math.PI / 2);
        x += busy ? 0.5 + random() * 0.26 : 0.8 + random() * 1.2;
      }
    }
    for (let y = -1.9; y < 2; y += 0.56) if (Math.abs(y) > 0.3) this.addOnlooker(random, 3.0 + random() * 0.22, y, Math.PI);
    this.lamps.push({ x: 2.72, y: 0, reach: 2.2, glow: 0.85, beat: 3 });
    this.props.push({ kind: 'brazier', x: -9.4, y: -(bank + 1.05) }, { kind: 'brazier', x: -24, y: bank + 1.0 });
    for (const x of [-13, -19, -29]) this.props.push({ kind: 'sledge', x, y: (random() < 0.5 ? -1 : 1) * (bank + 0.95), turn: random() * 0.7 });
    this.props.push({ kind: 'dog', x: -5.78, y: bank + 0.72 }, { kind: 'hole', x: -16.2, y: bank + 1.3 });
    this.pineSprites = [0, 1, 2].map((i) => growPine(random, i));
  }

  addOnlooker(random, x, y, facing) {
    if (this.lamps.some((l) => Math.hypot(l.x - x, l.y - y) < 0.4) || (y > 0 && Math.abs(x + 5.78) < 0.75)) return;
    const kit = { coat: pickOne(random, COATS), hat: pickOne(random, WOOLS), trim: pickOne(random, WOOLS), scarf: pickOne(random, WOOLS), mug: random() < 0.4 };
    this.crowd.push({ x, y, facing: facing + (random() - 0.5) * 0.5, kit, beat: random() * 9, fan: random() < 0.5 ? 0 : 1 });
  }

  cheer(amount) {
    this.cheering = Math.max(this.cheering, amount);
  }

  update(dt, time) {
    this.cheering = Math.max(0, this.cheering - dt * 0.45);
    for (const lamp of this.lamps) lamp.glow = 0.96 + 0.07 * Math.sin(time * 5 + lamp.beat * 7) * Math.sin(time * 2.3 + lamp.beat);
  }

  paint(g, camera, time) {
    const at = (x, y, turn, draw) => {
      g.save();
      g.translate(camera.screenX(x), camera.screenY(y));
      g.scale(camera.scale, camera.scale);
      g.rotate(turn);
      draw();
      g.restore();
    };
    for (const p of this.props) if (camera.sees(p.x)) at(p.x, p.y, p.turn ?? 0, () => PROPS[p.kind](g, time, this.cheering));
    for (const p of this.crowd) {
      if (!camera.sees(p.x)) continue;
      const cheer = this.cheering * (0.6 + 0.4 * Math.sin(time * 11 + p.beat * 5));
      at(p.x, p.y, p.facing + Math.sin(time * 0.7 + p.beat) * 0.12, () => drawOnlooker(g, p.kit, cheer, Math.sin(time * 1.3 + p.beat)));
    }
    this.paintBunting(g, camera, time);
    for (const p of this.pines) {
      if (!camera.sees(p.x, 2)) continue;
      const sprite = this.pineSprites[Math.floor(p.turn * 7) % 3];
      at(p.x, p.y, p.turn + Math.sin(time * 0.5 + p.turn) * 0.015, () => g.drawImage(sprite, -p.size, -p.size, p.size * 2, p.size * 2));
    }
    for (const lamp of this.lamps) if (camera.sees(lamp.x, 2)) at(lamp.x, lamp.y, 0, () => drawLamp(g, lamp.glow));
  }

  /** Strings of pennants from post to post along each bank. */
  paintBunting(g, camera, time) {
    for (const side of [-1, 1]) {
      const posts = this.lamps.filter((l) => Math.sign(l.y) === side).sort((a, b) => a.x - b.x);
      for (let i = 0; i + 1 < posts.length; i++) {
        const [a, b] = [posts[i], posts[i + 1]];
        if (!camera.sees((a.x + b.x) / 2, 2.5)) continue;
        const sag = (t) => a.y - side * 0.2 * Math.sin(t * Math.PI);
        g.strokeStyle = 'rgb(40 30 24 / 0.8)';
        g.lineWidth = Math.max(1, camera.scale * 0.013);
        g.beginPath();
        for (let t = 0; t <= 1.001; t += 0.1) g.lineTo(camera.screenX(a.x + (b.x - a.x) * t), camera.screenY(sag(t)));
        g.stroke();
        for (let k = 1; k < 13; k++) {
          const t = k / 13;
          const x = a.x + (b.x - a.x) * t;
          const y = sag(t);
          const flap = Math.sin(time * 2.4 + k + i) * 0.025;
          g.fillStyle = PENNANTS[(k + i) % PENNANTS.length];
          g.beginPath();
          g.moveTo(camera.screenX(x - 0.075), camera.screenY(y));
          g.lineTo(camera.screenX(x + 0.075), camera.screenY(y));
          g.lineTo(camera.screenX(x + flap), camera.screenY(y - side * 0.17));
          g.fill();
        }
      }
    }
  }
}

/** A storm lantern standing in the snow in a wide warm halo: ring, cap, burning glass in its wire cage, and base. */
function drawLamp(g, glow) {
  const halo = g.createRadialGradient(0, 0, 0.05, 0, 0, 1.7);
  halo.addColorStop(0, `rgb(255 226 150 / ${glow})`);
  halo.addColorStop(0.13, `rgb(255 184 84 / ${0.7 * glow})`);
  halo.addColorStop(0.36, `rgb(255 140 44 / ${0.27 * glow})`);
  halo.addColorStop(1, 'rgb(255 120 30 / 0)');
  g.globalCompositeOperation = 'lighter';
  g.fillStyle = halo;
  g.fillRect(-1.7, -1.7, 3.4, 3.4);
  g.globalCompositeOperation = 'source-over';
  const iron = '#2a1b12';
  const plate = (points, fill) => {
    g.fillStyle = fill;
    g.strokeStyle = iron;
    g.lineWidth = 0.024;
    g.lineJoin = 'round';
    g.beginPath();
    for (const [x, y] of points) g.lineTo(x, y);
    g.closePath();
    g.fill();
    g.stroke();
  };
  g.strokeStyle = iron;
  g.lineWidth = 0.03;
  g.beginPath();
  g.arc(0, -0.27, 0.085, 0, TAU);
  g.stroke();
  const flame = g.createRadialGradient(0, 0.05, 0.02, 0, 0.04, 0.2);
  flame.addColorStop(0, '#fffef2');
  flame.addColorStop(0.45, '#ffe58f');
  flame.addColorStop(1, '#ff9a2b');
  plate([[-0.12, -0.11], [0.12, -0.11], [0.165, 0.02], [0.13, 0.17], [-0.13, 0.17], [-0.165, 0.02]], flame);
  g.lineWidth = 0.014;
  g.beginPath();
  g.moveTo(-0.055, -0.1);
  g.quadraticCurveTo(-0.085, 0.03, -0.055, 0.16);
  g.moveTo(0.055, -0.1);
  g.quadraticCurveTo(0.085, 0.03, 0.055, 0.16);
  g.stroke();
  plate([[-0.06, -0.24], [0.06, -0.24], [0.165, -0.11], [-0.165, -0.11]], '#b5642f');
  plate([[-0.15, 0.17], [0.15, 0.17], [0.175, 0.25], [-0.175, 0.25]], '#8a4a24');
}

const PROPS = {
  brazier(g, time) {
    const lick = 0.5 + 0.5 * Math.sin(time * 9);
    const heat = g.createRadialGradient(0, 0, 0.05, 0, 0, 0.9);
    heat.addColorStop(0, `rgb(255 150 50 / ${0.6 + lick * 0.2})`);
    heat.addColorStop(1, 'rgb(255 90 20 / 0)');
    g.fillStyle = heat;
    g.fillRect(-0.9, -0.9, 1.8, 1.8);
    g.fillStyle = '#1b1512';
    g.beginPath();
    g.arc(0, 0, 0.27, 0, TAU);
    g.fill();
    g.fillStyle = '#e4561c';
    g.beginPath();
    g.arc(0, 0, 0.21, 0, TAU);
    g.fill();
    g.fillStyle = '#ffc14d';
    g.beginPath();
    g.arc(Math.sin(time * 7) * 0.03, Math.cos(time * 5) * 0.03, 0.13 + lick * 0.03, 0, TAU);
    g.fill();
    g.fillStyle = '#39424c';
    g.beginPath();
    g.arc(0.02, 0.02, 0.105, 0, TAU);
    g.fill();
    g.fillRect(0.08, -0.02, 0.1, 0.045);
    g.fillStyle = '#7d8791';
    g.beginPath();
    g.arc(0, 0, 0.05, 0, TAU);
    g.fill();
  },
  sledge(g) {
    g.fillStyle = 'rgb(14 26 48 / 0.3)';
    g.fillRect(-0.42, -0.13, 0.98, 0.42);
    g.fillStyle = '#5a3820';
    g.fillRect(-0.5, -0.21, 1.02, 0.045);
    g.fillRect(-0.5, 0.165, 1.02, 0.045);
    for (let i = 0; i < 5; i++) {
      g.fillStyle = i % 2 ? '#a8703a' : '#b98248';
      g.fillRect(-0.42 + i * 0.17, -0.19, 0.13, 0.38);
    }
    g.fillStyle = '#a63636';
    g.fillRect(-0.3, -0.13, 0.36, 0.26);
    g.fillStyle = '#e9ddc4';
    g.fillRect(-0.14, -0.13, 0.04, 0.26);
  },
  dog(g, time, cheering) {
    drawDog(g, Math.sin(time * (cheering > 0.2 ? 16 : 4)), true);
  },
  hole(g, time) {
    g.fillStyle = '#071521';
    g.beginPath();
    g.arc(0, 0, 0.24, 0, TAU);
    g.fill();
    g.strokeStyle = 'rgb(200 230 245 / 0.6)';
    g.lineWidth = 0.05;
    g.stroke();
    g.fillStyle = '#d9483b';
    g.beginPath();
    g.arc(0.04 * Math.sin(time), 0.03 * Math.cos(time * 1.3), 0.035, 0, TAU);
    g.fill();
  },
};

/** A snow-laden pine from above: rings of ragged branches, each smaller and paler than the last. */
function growPine(random, kind) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 220;
  const g = canvas.getContext('2d');
  g.translate(110, 110);
  g.fillStyle = 'rgb(8 16 32 / 0.35)';
  g.beginPath();
  g.arc(9, 13, 92, 0, TAU);
  g.fill();
  const greens = [['#0f2b2c', '#173c39', '#205047', '#2d6455'], ['#10282f', '#183a42', '#214d53', '#2f6266'], ['#132a22', '#1d3f30', '#28543d', '#376a4c']][kind];
  greens.forEach((green, ring) => {
    const reach = 96 - ring * 23;
    const points = 13 - ring * 2;
    const jag = (snow) => {
      g.beginPath();
      for (let i = 0; i < points * 2; i++) {
        const a = (i / (points * 2)) * TAU + ring * 0.4;
        const r = (i % 2 ? reach * 0.66 : reach * (0.9 + random() * 0.14)) - snow;
        g.lineTo(Math.cos(a) * r - snow * 0.3, Math.sin(a) * r - snow * 0.35);
      }
      g.closePath();
      g.fill();
    };
    g.fillStyle = green;
    jag(0);
    g.fillStyle = `rgb(206 224 244 / ${0.3 + ring * 0.1})`;
    for (let i = 0; i < points; i++) {
      const a = (i / points) * TAU + ring * 0.4;
      if (random() < 0.4) continue;
      g.beginPath();
      g.ellipse(Math.cos(a) * reach * 0.74, Math.sin(a) * reach * 0.74, reach * 0.17, reach * 0.07, a, 0, TAU);
      g.fill();
    }
  });
  g.fillStyle = '#eaf3fb';
  g.beginPath();
  g.arc(-2, -3, 9, 0, TAU);
  g.fill();
  return canvas;
}
