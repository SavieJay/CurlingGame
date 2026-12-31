// Things that come and go: ice chips off a hit, frost from the brooms, falling snow, ghost lines and shouted calls.

import { SHEET, STONE_RADIUS } from './sheet.js';

const TAU = Math.PI * 2;

export class Effects {
  constructor() {
    this.chips = [];
    this.puffs = [];
    this.shouts = [];
    this.rings = [];
    this.flakes = Array.from({ length: 90 }, (_, i) => ({ x: (i * 0.618) % 1, y: (i * 0.377) % 1, depth: 0.4 + ((i * 0.731) % 1) * 0.9 }));
  }

  clear() {
    this.chips.length = this.puffs.length = this.shouts.length = this.rings.length = 0;
  }

  /** Granite on granite, harder hits throwing more ice. */
  strike(x, y, force) {
    const count = Math.min(34, 6 + force * 16);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const v = (0.4 + Math.random() * 1.7) * (0.5 + force * 0.55);
      this.chips.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + Math.random() * 0.5, age: 0, size: 0.012 + Math.random() * 0.03, spin: a });
    }
    this.rings.push({ x, y, age: 0, force: Math.min(1, 0.3 + force * 0.35) });
  }

  frost(x, y, amount) {
    if (Math.random() > amount) return;
    const a = Math.random() * TAU;
    this.puffs.push({ x, y, vx: Math.cos(a) * 0.35 + 0.25, vy: Math.sin(a) * 0.45, age: 0, life: 0.5 + Math.random() * 0.5, size: 0.05 + Math.random() * 0.07 });
  }

  snowPuff(x, y) {
    for (let i = 0; i < 12; i++) this.frost(x, y, 2);
  }

  shout(words, x, y, colour) {
    this.shouts = this.shouts.filter((s) => s.age < s.life * 0.5 && s.words !== words);
    this.shouts.push({ words, x, y, colour, age: 0, life: 1.5 });
  }

  update(dt) {
    const age = (list) => {
      for (const p of list) {
        p.age += dt;
        if (p.vx === undefined) continue;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vx *= 1 - 2.6 * dt;
        p.vy *= 1 - 2.6 * dt;
      }
      return list.filter((p) => p.age < (p.life ?? 0.5));
    };
    this.chips = age(this.chips);
    this.puffs = age(this.puffs);
    this.rings = age(this.rings);
    this.shouts = age(this.shouts);
  }

  paintOnIce(g, camera) {
    for (const r of this.rings) {
      const t = r.age / 0.5;
      g.strokeStyle = `rgb(255 255 255 / ${(1 - t) * 0.8 * r.force})`;
      g.lineWidth = camera.scale * 0.05 * (1 - t) + 1;
      g.beginPath();
      g.arc(camera.screenX(r.x), camera.screenY(r.y), camera.scale * (0.12 + t * 0.6), 0, TAU);
      g.stroke();
    }
    for (const p of this.puffs) {
      const t = p.age / p.life;
      g.fillStyle = `rgb(240 250 255 / ${0.5 * (1 - t)})`;
      g.beginPath();
      g.arc(camera.screenX(p.x), camera.screenY(p.y), camera.scale * p.size * (0.6 + t * 1.5), 0, TAU);
      g.fill();
    }
    for (const c of this.chips) {
      const t = c.age / c.life;
      const s = camera.scale * c.size * (1.2 - t * 0.6);
      g.save();
      g.translate(camera.screenX(c.x), camera.screenY(c.y));
      g.rotate(c.spin + c.age * 9);
      g.fillStyle = `rgb(245 252 255 / ${1 - t * t})`;
      g.beginPath();
      g.moveTo(-s, -s * 0.7);
      g.lineTo(s, 0);
      g.lineTo(-s * 0.4, s);
      g.fill();
      g.restore();
    }
  }

  paintShouts(g, camera) {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    for (const s of this.shouts) {
      const t = s.age / s.life;
      const pop = t < 0.12 ? 0.6 + (t / 0.12) * 0.5 : 1.1 - Math.min(0.1, (t - 0.12) * 0.8);
      const size = camera.scale * 0.34 * pop;
      g.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1;
      g.font = `${size}px "Alfa Slab One", serif`;
      const x = camera.screenX(s.x);
      const y = camera.screenY(s.y) - t * camera.scale * 0.18;
      g.lineWidth = size * 0.26;
      g.strokeStyle = '#1a1410';
      g.strokeText(s.words, x, y);
      g.fillStyle = s.colour;
      g.fillText(s.words, x, y);
      g.globalAlpha = 1;
    }
  }

  paintSnowfall(g, camera, time) {
    g.fillStyle = 'rgb(255 255 255 / 0.62)';
    for (const f of this.flakes) {
      const x = (((f.x * 1.7 + time * 0.012 * f.depth + Math.sin(time * 0.6 + f.y * 9) * 0.01 - camera.x * 0.05 * f.depth) % 1) + 1) % 1;
      const y = (f.y + time * 0.035 * f.depth) % 1;
      g.beginPath();
      g.arc(x * camera.width, y * camera.height, 0.7 + f.depth * 1.5, 0, TAU);
      g.fill();
    }
  }
}

/** The skip's read: a dotted line of the shot to come, ending in a ghost of the stone. path is [x, y, x, y, ...]. */
export function paintShotLine(g, camera, path, colour, { reach = 1, ghost = true, contact = null } = {}) {
  const last = Math.max(2, Math.floor((path.length / 2) * reach)) * 2;
  g.lineCap = 'round';
  g.lineWidth = Math.max(2, camera.scale * 0.035);
  const start = path.findIndex((v, i) => i % 2 === 0 && v > camera.x - camera.width / 2 / camera.scale - 1);
  for (const [stroke, wider] of [['rgb(12 24 44 / 0.45)', 3], [colour, 0]]) {
    g.strokeStyle = stroke;
    g.lineWidth = Math.max(2, camera.scale * 0.035) + wider;
    g.setLineDash([camera.scale * 0.1, camera.scale * 0.13]);
    g.beginPath();
    for (let i = Math.max(0, start); i < last; i += 2) g.lineTo(camera.screenX(path[i]), camera.screenY(path[i + 1]));
    g.stroke();
  }
  g.setLineDash([]);
  if (contact) paintGhost(g, camera, contact.x, contact.y, colour, 0.9);
  else if (ghost && reach >= 1) paintGhost(g, camera, path[last - 2], path[last - 1], colour, 0.9);
}

export function paintGhost(g, camera, x, y, colour, alpha) {
  if (x - STONE_RADIUS > SHEET.backLine || Math.abs(y) > SHEET.halfWidth) return;
  g.globalAlpha = alpha;
  g.lineWidth = Math.max(2, camera.scale * 0.03);
  g.strokeStyle = 'rgb(12 24 44 / 0.5)';
  g.beginPath();
  g.arc(camera.screenX(x), camera.screenY(y), camera.scale * STONE_RADIUS + 1.5, 0, TAU);
  g.stroke();
  g.strokeStyle = colour;
  g.beginPath();
  g.arc(camera.screenX(x), camera.screenY(y), camera.scale * STONE_RADIUS, 0, TAU);
  g.stroke();
  g.fillStyle = 'rgb(255 255 255 / 0.28)';
  g.fill();
  g.globalAlpha = 1;
}

/** The line the thrown stone would keep without its sweepers, and the spot where it would die. */
export function paintLeftAlone(g, camera, path) {
  const end = path.length - 2;
  const reach = camera.scale;
  g.strokeStyle = 'rgb(16 44 84 / 0.62)';
  g.lineWidth = Math.max(1.5, reach * 0.022);
  g.lineCap = 'round';
  g.setLineDash([reach * 0.012, reach * 0.085]);
  g.beginPath();
  for (let i = 0; i <= end; i += 2) if (camera.sees(path[i])) g.lineTo(camera.screenX(path[i]), camera.screenY(path[i + 1]));
  g.stroke();
  g.setLineDash([reach * 0.05, reach * 0.06]);
  const [x, y] = [camera.screenX(path[end]), camera.screenY(path[end + 1])];
  g.beginPath();
  g.arc(x, y, reach * 0.165, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.font = `700 ${reach * 0.125}px "Zilla Slab", serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgb(16 44 84 / 0.85)';
  g.fillText('left alone', x, y - reach * 0.27);
}
