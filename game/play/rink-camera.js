// The view from above: which stretch of the sheet is on screen, at how many pixels to the metre.

import { SHEET } from '../rules/sheet-lines.js';
import { clamp } from '../helpers/easing.js';

const PAST_THE_HOUSE = 2.42; // the furthest right the view goes beside the slate, in metres
const ACROSS = 4.78; // the sheet and a strip of each bank

export class RinkCamera {
  constructor() {
    this.x = -2.1;
    this.goal = -2.1;
    this.jolt = 0;
    this.jx = 0;
    this.jy = 0;
    this.resize(1280, 800, { top: 0, right: 0, bottom: 0 });
  }

  /** inset: the pixels at each edge that the boards cover. */
  resize(width, height, inset) {
    const bare = inset.right === 0;
    this.width = width;
    this.height = height;
    this.right = width - inset.right;
    this.scale = bare ? Math.min(height * 0.157, width / 9.7) : Math.min((height - inset.top - inset.bottom) / ACROSS, this.right / 8.7);
    this.middleX = this.right / 2;
    this.middleY = (inset.top + height - inset.bottom) / 2;
    this.edge = bare ? 3.25 : PAST_THE_HOUSE;
  }

  get houseX() {
    return this.edge - this.middleX / this.scale;
  }

  get hackX() {
    return SHEET.start - 0.9 + this.middleX / this.scale;
  }

  watchHouse() {
    this.goal = this.houseX;
  }

  followStone(stone) {
    this.goal = clamp(stone.x + (this.right / this.scale) * 0.14, this.hackX, this.houseX);
  }

  cutTo() {
    this.x = this.goal;
  }

  shake(amount) {
    this.jolt = Math.min(1, this.jolt + amount);
  }

  update(dt, eagerness = 3.2) {
    this.x += (this.goal - this.x) * (1 - Math.exp(-eagerness * dt));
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
    return (x - this.x - this.jx) * this.scale + this.middleX;
  }

  screenY(y) {
    return (y - this.jy) * this.scale + this.middleY;
  }

  toSheet(px, py) {
    return { x: (px - this.middleX) / this.scale + this.x + this.jx, y: (py - this.middleY) / this.scale + this.jy };
  }

  sees(x, margin = 1) {
    const px = this.screenX(x);
    return px > -margin * this.scale && px < this.width + margin * this.scale;
  }
}
