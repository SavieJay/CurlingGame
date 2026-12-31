// The view from above: which stretch of the sheet is on screen, at how many pixels to the metre.

import { SHEET } from './sheet.js';
import { clamp } from './random.js';

export class RinkCamera {
  constructor() {
    this.x = -2.1;
    this.y = 0;
    this.zoom = 1;
    this.goal = { x: -2.1, zoom: 1 };
    this.jolt = 0;
    this.jx = 0;
    this.jy = 0;
    this.resize(1280, 800);
  }

  resize(width, height) {
    this.width = width;
    this.height = height;
    this.fit = Math.min(height * 0.157, width / 9.7);
  }

  get scale() {
    return this.fit * this.zoom;
  }

  /** The furthest right the view goes: the house, the back line and the bank behind it. */
  get houseX() {
    return 3.25 - this.width / 2 / this.fit;
  }

  get hackX() {
    return SHEET.start - 0.9 + this.width / 2 / this.fit;
  }

  watchHouse() {
    this.goal = { x: this.houseX, zoom: 1 };
  }

  watchHack() {
    this.goal = { x: this.hackX, zoom: 1 };
  }

  followStone(stone) {
    const lead = (this.width / this.fit) * 0.14;
    this.goal = { x: clamp(stone.x + lead, this.hackX, this.houseX), zoom: 1 };
  }

  cutTo() {
    this.x = this.goal.x;
    this.zoom = this.goal.zoom;
  }

  shake(amount) {
    this.jolt = Math.min(1, this.jolt + amount);
  }

  update(dt, eagerness = 3.2) {
    const k = 1 - Math.exp(-eagerness * dt);
    this.x += (this.goal.x - this.x) * k;
    this.zoom += (this.goal.zoom - this.zoom) * k;
    this.jolt = Math.max(0, this.jolt - dt * 3.4);
    const t = performance.now() / 1000;
    this.jx = Math.sin(t * 71) * this.jolt * this.jolt * 0.05;
    this.jy = Math.cos(t * 63) * this.jolt * this.jolt * 0.05;
  }

  get centre() {
    return { x: this.x + this.jx, y: this.y + this.jy };
  }

  screenX(x) {
    return (x - this.x - this.jx) * this.scale + this.width / 2;
  }

  screenY(y) {
    return (y - this.y - this.jy) * this.scale + this.height / 2;
  }

  toSheet(px, py) {
    return { x: (px - this.width / 2) / this.scale + this.x, y: (py - this.height / 2) / this.scale + this.y };
  }

  sees(x, margin = 1) {
    return Math.abs(x - this.x) < this.width / 2 / this.scale + margin;
  }
}
