// The two sweepers: how hard they are brushing, on which edge, and how much wind they have left.

import { clamp } from './random.js';

const STRIDE = 0.125; // metres of ice between broom strokes

export class SweepCrew {
  constructor() {
    this.wind = 1;
    this.reset();
  }

  reset() {
    this.effort = 0;
    this.side = 0;
    this.phase = 0;
    this.lastStroke = null;
    this.standOff = 0;
    this.slant = 1;
  }

  /** wanted 0..1 is how hard the caller would like them to brush. */
  brush(wanted, side, dt) {
    const able = this.wind > 0.02 ? 1 : 0.25;
    const target = clamp(wanted, 0, 1) * able;
    this.effort += (target - this.effort) * (1 - Math.exp(-12 * dt));
    if (this.effort < 0.04) this.effort = 0;
    if (wanted > 0.05) this.side = side;
    this.wind = clamp(this.wind + (this.effort > 0.05 ? -0.092 * this.effort : 0.05) * dt, 0, 1);
    this.phase += dt * (this.effort > 0 ? 26 + this.effort * 14 : 6);
  }

  rest(share) {
    this.wind = Math.min(1, this.wind + share);
  }

  get broom() {
    return { effort: this.effort, side: this.side };
  }

  get pull() {
    return this.effort > 0 ? Math.sin(this.phase) : 0;
  }

  /** Where the broom heads meet the ice, ahead of the stone. */
  headAt(stone) {
    const speed = Math.hypot(stone.vx, stone.vy) || 1;
    const ux = stone.vx / speed;
    const uy = stone.vy / speed;
    const across = this.side * 0.12;
    return { x: stone.x + ux * 0.31 - uy * across, y: stone.y + uy * 0.31 + ux * across };
  }

  /** Lays strokes in the frost for the ice travelled since the last one. */
  markIce(stone, memory) {
    if (this.effort < 0.1) {
      this.lastStroke = null;
      return 0;
    }
    const head = this.headAt(stone);
    if (!this.lastStroke) this.lastStroke = head;
    let laid = 0;
    let gone = Math.hypot(head.x - this.lastStroke.x, head.y - this.lastStroke.y);
    while (gone >= STRIDE) {
      const t = STRIDE / gone;
      this.lastStroke = { x: this.lastStroke.x + (head.x - this.lastStroke.x) * t, y: this.lastStroke.y + (head.y - this.lastStroke.y) * t };
      this.slant = -this.slant;
      memory.recordBroomStroke(this.lastStroke.x, this.lastStroke.y, Math.PI / 2 + this.slant * 0.36, 0.45 + this.effort * 0.55);
      gone -= STRIDE;
      laid += 1;
    }
    return laid;
  }
}
