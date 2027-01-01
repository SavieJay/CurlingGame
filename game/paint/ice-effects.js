// Things that come and go on the ice: chips and rings off a hit, frost from the brooms, and shouted calls.

const TAU = Math.PI * 2;

export class IceEffects {
  constructor() {
    this.clear();
  }

  clear() {
    this.chips = [];
    this.puffs = [];
    this.rings = [];
    this.shouts = [];
  }

  /** Granite on granite, harder hits throwing more ice. */
  strike(x, y, force) {
    const count = Math.min(46, 8 + force * 20);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * TAU;
      const v = (0.4 + Math.random() * 1.9) * (0.5 + force * 0.55);
      this.chips.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.4 + Math.random() * 0.5, age: 0, size: 0.014 + Math.random() * 0.036, spin: a });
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

  shout(words, x, y, colour, loud = 1) {
    this.shouts = this.shouts.filter((s) => s.age < s.life * 0.5 && s.words !== words);
    this.shouts.push({ words, x, y, colour, loud, age: 0, life: loud > 1 ? 2.2 : 1.5 });
  }

  update(dt) {
    for (const kind of ['chips', 'puffs', 'rings', 'shouts']) this[kind] = this[kind].filter((p) => drift(p, dt) < (p.life ?? 0.5));
  }

  /** Loose frost off the brooms lies under the stones; chips and rings off a hit fly over them. */
  paintFrost(g, camera) {
    for (const p of this.puffs) paintPuff(g, camera, p);
  }

  paintOnIce(g, camera) {
    for (const r of this.rings) paintRing(g, camera, r);
    for (const c of this.chips) paintChip(g, camera, c);
  }

  paintShouts(g, camera) {
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    for (const s of this.shouts) paintShout(g, camera, s);
    g.globalAlpha = 1;
  }
}

function drift(p, dt) {
  p.age += dt;
  if (p.vx !== undefined) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 1 - 2.6 * dt;
    p.vy *= 1 - 2.6 * dt;
  }
  return p.age;
}

function paintRing(g, camera, r) {
  const t = r.age / 0.5;
  g.strokeStyle = `rgb(255 255 255 / ${(1 - t) * 0.85 * r.force})`;
  g.lineWidth = camera.scale * 0.06 * (1 - t) + 1;
  g.beginPath();
  g.arc(camera.screenX(r.x), camera.screenY(r.y), camera.scale * (0.12 + t * 0.7), 0, TAU);
  g.stroke();
}

function paintPuff(g, camera, p) {
  const t = p.age / p.life;
  g.fillStyle = `rgb(240 250 255 / ${0.5 * (1 - t)})`;
  g.beginPath();
  g.arc(camera.screenX(p.x), camera.screenY(p.y), camera.scale * p.size * (0.6 + t * 1.5), 0, TAU);
  g.fill();
}

function paintChip(g, camera, c) {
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

function paintShout(g, camera, s) {
  const t = s.age / s.life;
  const pop = t < 0.12 ? 0.6 + (t / 0.12) * 0.5 : 1.1 - Math.min(0.1, (t - 0.12) * 0.8);
  const loud = s.loud > 1; // the loudest calls go across the foot of the window, wherever the camera is
  const size = loud ? Math.min(camera.height * 0.17, (camera.width * 1.05) / s.words.length) * pop : camera.scale * 0.36 * pop;
  g.globalAlpha = t > 0.75 ? (1 - t) * 4 : 1;
  g.font = `${size}px "Alfa Slab One", serif`;
  const x = loud ? camera.width / 2 : camera.screenX(s.x);
  const y = loud ? camera.height * 0.87 : camera.screenY(s.y) - t * camera.scale * 0.18;
  g.lineWidth = size * 0.26;
  g.strokeStyle = '#1a1410';
  g.strokeText(s.words, x, y);
  g.fillStyle = s.colour;
  g.fillText(s.words, x, y);
}
