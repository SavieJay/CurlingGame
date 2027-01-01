// The view from above: which stretch of the sheet is on screen, at how many pixels to the metre. For the moments worth
// it, the view leans in close on the house and the boards get out of the way.

import { SHEET } from '../rules/sheet-lines.js';
import { clamp, mix, smooth } from '../helpers/easing.js';

const PAST_THE_HOUSE = 2.42; // the furthest right the view goes beside the slate, in metres
const ACROSS = 4.78; // the sheet and a strip of each bank
const CLOSE_ACROSS = 3.5; // metres from top to bottom in a close look, and never fewer than this from side to side:
const CLOSE_ALONG = 5.6;
const LEAN_TIME = 0.55;

export class RinkCamera {
  constructor() {
    this.x = -2.1;
    this.goal = -2.1;
    this.jolt = 0;
    this.jx = 0;
    this.jy = 0;
    this.near = { x: 0, y: 0 };
    this.leaning = 0;
    this.leanTo = 0;
    this.resize(1280, 800, { top: 0, right: 0, bottom: 0 });
  }

  /** inset: the pixels at each edge that the boards cover. */
  resize(width, height, inset) {
    const bare = inset.right === 0;
    this.width = width;
    this.height = height;
    this.top = inset.top;
    this.right = width - inset.right;
    this.wideScale = bare ? Math.min(height * 0.157, width / 9.7) : Math.min((height - inset.top - inset.bottom) / ACROSS, this.right / 8.7);
    this.wideX = this.right / 2;
    this.wideY = (inset.top + height - inset.bottom) / 2;
    this.edge = bare ? 3.25 : PAST_THE_HOUSE;
    this.frame();
  }

  /** Blends the wide view with the close one, by how far we are leaning in. */
  frame() {
    const t = smooth(0, 1, this.leaning);
    this.scale = mix(this.wideScale, Math.min((this.height - this.top) / CLOSE_ACROSS, this.width / CLOSE_ALONG), t);
    this.middleX = mix(this.wideX, this.width / 2, t);
    this.middleY = mix(this.wideY, (this.top + this.height) / 2, t);
    this.lookX = mix(this.x, this.near.x, t);
    this.lookY = mix(0, this.near.y, t);
  }

  get houseX() {
    return this.edge - this.wideX / this.wideScale;
  }

  get hackX() {
    return SHEET.start - 0.9 + this.wideX / this.wideScale;
  }

  watchHouse() {
    this.goal = this.houseX;
  }

  followStone(stone) {
    this.goal = clamp(stone.x + (this.right / this.wideScale) * 0.14, this.hackX, this.houseX);
  }

  /** Leans in on a spot until stepBack; the boards at the side slide off while it lasts. */
  leanIn(x, y) {
    this.near = { x: clamp(x, -1.4, 0.5), y: clamp(y, -0.5, 0.5) };
    this.leanTo = 1;
  }

  stepBack() {
    this.leanTo = 0;
  }

  get isClose() {
    return this.leanTo === 1;
  }

  cutTo() {
    this.x = this.goal;
    this.leaning = this.leanTo;
    this.frame();
  }

  shake(amount) {
    this.jolt = Math.min(1, this.jolt + amount);
  }

  update(dt, eagerness = 3.2) {
    this.x += (this.goal - this.x) * (1 - Math.exp(-eagerness * dt));
    const step = dt / LEAN_TIME;
    this.leaning = this.leanTo > this.leaning ? Math.min(1, this.leaning + step) : Math.max(0, this.leaning - step);
    this.frame();
    this.jolt = Math.max(0, this.jolt - dt * 3.4);
    const t = performance.now() / 1000;
    this.jx = Math.sin(t * 71) * this.jolt * this.jolt * 0.05;
    this.jy = Math.cos(t * 63) * this.jolt * this.jolt * 0.05;
  }

  /** The spot on the sheet under the middle of the whole window, for the ice shader. */
  get centre() {
    return this.toSheet(this.width / 2, this.height / 2);
  }

  screenX(x) {
    return (x - this.lookX - this.jx) * this.scale + this.middleX;
  }

  screenY(y) {
    return (y - this.lookY - this.jy) * this.scale + this.middleY;
  }

  toSheet(px, py) {
    return { x: (px - this.middleX) / this.scale + this.lookX + this.jx, y: (py - this.middleY) / this.scale + this.lookY + this.jy };
  }

  sees(x, margin = 1) {
    const px = this.screenX(x);
    return px > -margin * this.scale && px < this.width + margin * this.scale;
  }
}
