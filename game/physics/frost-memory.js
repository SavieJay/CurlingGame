// The ice remembers. Hoarfrost settles over the loch all night; a stone running through it, or a broom, wears the
// frost away and leaves keen blue ice that the next stone runs further and straighter on. Two maps hold that: a
// coarse one the physics reads, and a fine one the painter shows (frost worn, fresh brushing, single broom strokes).

import { SHEET, STONE_RADIUS } from '../rules/sheet-lines.js';
import { clamp } from '../helpers/easing.js';

const COARSE = 8; // cells per metre, for the physics
export const FINE = 34; // texels per metre, for the eye

export class FrostMemory {
  constructor() {
    this.length = SHEET.end - SHEET.start;
    this.width = SHEET.halfWidth * 2;
    this.cols = Math.ceil(this.length * COARSE) + 1;
    this.rows = Math.ceil(this.width * COARSE) + 1;
    this.keenness = new Float32Array(this.cols * this.rows);
    this.texWidth = Math.round(this.length * FINE);
    this.texHeight = Math.round(this.width * FINE);
    this.texture = new Uint8Array(this.texWidth * this.texHeight * 4);
    this.changed = true;
    this.pending = [];
    this.strokes = 0;
  }

  wipe() {
    this.keenness.fill(0);
    this.texture.fill(0);
    this.pending.length = 0;
    this.changed = true;
  }

  /** How far the frost is worn at a point: 0 is a fresh sheet, 1 is polished blue ice. */
  keennessAt(x, y) {
    const cx = (x - SHEET.start) * COARSE;
    const cy = (y + SHEET.halfWidth) * COARSE;
    if (cx < 0 || cy < 0 || cx >= this.cols - 1 || cy >= this.rows - 1) return 0;
    const ix = cx | 0;
    const iy = cy | 0;
    const fx = cx - ix;
    const fy = cy - iy;
    const at = iy * this.cols + ix;
    const k = this.keenness;
    return (k[at] * (1 - fx) + k[at + 1] * fx) * (1 - fy) + (k[at + this.cols] * (1 - fx) + k[at + this.cols + 1] * fx) * fy;
  }

  /** A stone's running band shows at once, but only changes the ice for the stones that come after it. */
  recordStoneTrack(x, y, travelled) {
    this.stampDisc(x, y, STONE_RADIUS * 0.62, 0, clamp(travelled * 95, 0, 30), 0.5);
    this.pending.push({ x, y, wear: travelled * 0.62 });
  }

  /** One pull of a broom: a slanted stroke across the line, at angle, worth effort 0..1. */
  recordBroomStroke(x, y, angle, effort) {
    const reach = 0.165;
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    for (let i = -3; i <= 3; i++) {
      const t = (i / 3) * reach;
      this.stampDisc(x + ca * t, y + sa * t, 0.085, 1, 46 * effort, 0.7);
      if (Math.abs(i) === 3 || (this.strokes + i) % 3 === 0) this.stampDisc(x + ca * t, y + sa * t, 0.032, 2, 175 * effort, 0.4);
    }
    this.strokes += 1;
    this.stampDisc(x, y, 0.2, 0, 13 * effort, 0.8);
    this.pending.push({ x, y, wear: 0.024 * effort });
  }

  stampDisc(x, y, radius, channel, amount, hardness) {
    const px = (x - SHEET.start) * FINE;
    const py = (y + SHEET.halfWidth) * FINE;
    const r = radius * FINE;
    const x0 = Math.max(0, Math.floor(px - r));
    const x1 = Math.min(this.texWidth - 1, Math.ceil(px + r));
    const y0 = Math.max(0, Math.floor(py - r));
    const y1 = Math.min(this.texHeight - 1, Math.ceil(py + r));
    for (let j = y0; j <= y1; j++) {
      for (let i = x0; i <= x1; i++) {
        const d = Math.hypot(i - px, j - py) / r;
        if (d >= 1) continue;
        const at = (j * this.texWidth + i) * 4 + channel;
        this.texture[at] = Math.min(255, this.texture[at] + amount * (d < hardness ? 1 : (1 - d) / (1 - hardness)));
      }
    }
    this.changed = true;
  }

  /** The stone has come to rest: its track now counts for the next one. */
  settleTracks() {
    for (const { x, y, wear } of this.pending) {
      const cx = (x - SHEET.start) * COARSE;
      const cy = (y + SHEET.halfWidth) * COARSE;
      const ix = Math.round(cx);
      const iy = Math.round(cy);
      for (let j = iy - 1; j <= iy + 1; j++) {
        for (let i = ix - 1; i <= ix + 1; i++) {
          if (i < 0 || j < 0 || i >= this.cols || j >= this.rows) continue;
          const near = Math.max(0, 1 - Math.hypot(i - cx, j - cy) / 1.7);
          const at = j * this.cols + i;
          this.keenness[at] = Math.min(1, this.keenness[at] + wear * near);
        }
      }
    }
    this.pending.length = 0;
  }

  /** Frost creeps back: a little between stones, a good deal between ends. */
  frostOver(share) {
    const keep = 1 - share;
    for (let i = 0; i < this.keenness.length; i++) this.keenness[i] *= keep;
    const strokes = 1 - Math.min(1, share * 5);
    const fresh = 1 - Math.min(1, share * 3);
    for (let i = 0; i < this.texture.length; i += 4) {
      this.texture[i] *= keep;
      this.texture[i + 1] *= fresh;
      this.texture[i + 2] *= strokes;
    }
    this.changed = true;
  }
}
