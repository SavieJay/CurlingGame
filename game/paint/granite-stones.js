// Carves the stones: speckled granite, a polished running edge, a coloured cap and a gooseneck handle, each lit by the
// moon and the lanterns, baked at every angle so the light stays put while the stone turns.

import { STONE_RADIUS } from '../rules/sheet-lines.js';

const TURNS = 60;
const MOON = unit([-0.52, -0.6, 0.62]);
const LANTERN = unit([0.62, 0.42, 0.55]);

function unit(v) {
  const d = Math.hypot(...v);
  return v.map((n) => n / d);
}

function speckle(x, y) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
}

export class StonePainter {
  constructor() {
    this.sets = new Map();
  }

  /** Bakes one team's stone for the current scale. pixels is the sprite's size on the device. */
  prepare(colour, pixels) {
    const key = `${colour.join()}@${pixels}`;
    if (!this.sets.has(key)) {
      if (this.sets.size > 8) this.sets.clear();
      this.sets.set(key, Array.from({ length: TURNS }, (_, i) => carveStone(colour, pixels, (i / TURNS) * Math.PI * 2)));
    }
    return this.sets.get(key);
  }

  paint(g, stone, colour, camera, ratio, { alpha = 1, scale = 1 } = {}) {
    const across = STONE_RADIUS * 2.08 * camera.scale * scale;
    const frames = this.prepare(colour, Math.max(16, Math.round(across * ratio)));
    const turn = Math.round((stone.angle / (Math.PI * 2)) * TURNS);
    const frame = frames[((turn % TURNS) + TURNS) % TURNS];
    g.globalAlpha = alpha;
    g.drawImage(frame, camera.screenX(stone.x) - across / 2, camera.screenY(stone.y) - across / 2, across, across);
    g.globalAlpha = 1;
  }
}

function carveStone(colour, size, angle) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d');
  const image = g.createImageData(size, size);
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const u = ((i + 0.5) / size) * 2.08 - 1.04;
      const v = ((j + 0.5) / size) * 2.08 - 1.04;
      const r = Math.hypot(u, v);
      const edge = Math.min(1, Math.max(0, ((1 - r) * size) / 2.08 + 0.5));
      if (edge <= 0) continue;
      const pixel = lightPixel(u, v, r, ca, sa, colour, size);
      const at = (j * size + i) * 4;
      image.data[at] = pixel[0] * 255;
      image.data[at + 1] = pixel[1] * 255;
      image.data[at + 2] = pixel[2] * 255;
      image.data[at + 3] = edge * 255;
    }
  }
  g.putImageData(image, 0, 0);
  return canvas;
}

/** Distance to the handle's spine, in the stone's own turned frame, and the way out from it. */
function handleAt(x, y) {
  const from = -0.16;
  const to = 0.6;
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  const sx = from + (to - from) * t;
  const sy = 0.1 * Math.sin(t * Math.PI) - 0.05;
  const dx = x - sx;
  const dy = y - sy;
  return { d: Math.hypot(dx, dy), dx, dy, girth: 0.105 + 0.055 * t };
}

function lightPixel(u, v, r, ca, sa, colour, size) {
  const x = u * ca + v * sa;
  const y = -u * sa + v * ca;
  const soft = 2.4 / size;
  let nx = 0;
  let ny = 0;
  let nz = 1;
  const grain = speckle(Math.floor(x * 19), Math.floor(y * 19));
  const fleck = speckle(Math.floor(x * 11 + 40), Math.floor(y * 11));
  const granite = 0.5 + (grain - 0.5) * 0.16 + (fleck > 0.86 ? -0.16 : fleck < 0.12 ? 0.15 : 0);
  let base = [granite * 0.97, granite * 1.0, granite * 1.06];
  let gloss = 0.35;
  let shadow = 1;
  if (r > 0.7) {
    const t = Math.min(1, (r - 0.7) / 0.3);
    nx = (u / r) * t;
    ny = (v / r) * t;
    nz = Math.sqrt(Math.max(0.02, 1 - t * t));
    if (r > 0.86 && r < 0.93) base = base.map((c) => c * 1.16);
  }
  const cap = Math.min(1, Math.max(0, (0.69 - r) / soft));
  if (cap > 0) {
    const rim = Math.max(0, (r - 0.6) / 0.09);
    const ring = r > 0.53 && r < 0.585 ? 0.42 : 0;
    const tint = colour.map((c) => c + (1 - c) * ring);
    base = base.map((c, i) => c + (tint[i] - c) * cap);
    if (r > 0.6) {
      nx = (u / r) * rim * 0.75;
      ny = (v / r) * rim * 0.75;
      nz = Math.sqrt(1 - nx * nx - ny * ny);
    }
    gloss = 0.6;
    // The handle throws a small shadow of its own across the cap.
    const cast = handleAt((u - 0.07) * ca + (v - 0.09) * sa, -(u - 0.07) * sa + (v - 0.09) * ca);
    shadow = 1 - 0.42 * Math.min(1, Math.max(0, (cast.girth * 1.05 - cast.d) / 0.06));
  }
  const grip = handleAt(x, y);
  const held = Math.min(1, Math.max(0, (grip.girth - grip.d) / soft));
  if (held > 0) {
    const t = Math.min(0.97, grip.d / grip.girth);
    const hx = (grip.dx / (grip.d || 1)) * t;
    const hy = (grip.dy / (grip.d || 1)) * t;
    nx = hx * ca - hy * sa;
    ny = hx * sa + hy * ca;
    nz = Math.sqrt(Math.max(0.03, 1 - t * t));
    base = base.map((c, i) => c + (Math.min(1, colour[i] * 0.3 + 0.72) - c) * held);
    gloss = 1;
    shadow = Math.max(shadow, held);
  }
  const moon = Math.max(0, nx * MOON[0] + ny * MOON[1] + nz * MOON[2]);
  const lamp = Math.max(0, nx * LANTERN[0] + ny * LANTERN[1] + nz * LANTERN[2]);
  const shine = Math.pow(Math.max(0, nx * MOON[0] * 0.55 + ny * MOON[1] * 0.55 + nz * 0.9), 26) * gloss;
  const warm = Math.pow(Math.max(0, nx * LANTERN[0] * 0.6 + ny * LANTERN[1] * 0.6 + nz * 0.86), 30) * gloss;
  const lit = [0.36 + moon * 0.72 + lamp * 0.4, 0.38 + moon * 0.76 + lamp * 0.29, 0.44 + moon * 0.8 + lamp * 0.17];
  return base.map((c, i) => Math.min(1, c * lit[i] * shadow + shine * 0.36 * shadow + warm * [0.3, 0.2, 0.08][i]));
}
