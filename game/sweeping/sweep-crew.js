// The two curlers with brooms: how hard they brush, on which edge, and how much wind each has left.

import { clamp } from '../helpers/easing.js';

export class SweepCrew {
  constructor() {
    this.sweepers = [];
    this.reset();
  }

  /** Two curlers step out for this stone; `hot` brooms bite half as hard again and cost no wind. */
  stepOut(sweepers, { hot = false } = {}) {
    this.sweepers = sweepers;
    this.hot = hot;
    this.reset();
  }

  reset() {
    this.effort = 0;
    this.side = 0;
    this.phase = 0;
    this.standOff = 0;
  }

  /** wanted 0..1 is how hard the caller would like them to brush. */
  brush(wanted, side, dt) {
    const target = clamp(wanted, 0, 1) * (this.wind > 0.02 ? 1 : 0.25);
    this.effort += (target - this.effort) * (1 - Math.exp(-12 * dt));
    if (this.effort < 0.04) this.effort = 0;
    if (wanted > 0.05) this.side = side;
    for (const curler of this.sweepers) {
      const spent = this.hot ? 0 : (0.092 * this.effort) / curler.lungs;
      curler.wind = clamp(curler.wind + (this.effort > 0.05 ? -spent : 0.05) * dt, 0, 1);
    }
    this.phase += dt * (this.effort > 0 ? 26 + this.effort * 14 : 6);
  }

  get wind() {
    return this.sweepers.length ? this.sweepers.reduce((sum, c) => sum + c.wind, 0) / this.sweepers.length : 1;
  }

  /** What the stone feels: effort times the pair's strength. */
  get broom() {
    return { effort: this.effort * this.strength, side: this.side };
  }

  get strength() {
    const arms = this.sweepers.length ? this.sweepers.reduce((sum, c) => sum + c.arms, 0) / this.sweepers.length : 1;
    return arms * (this.hot ? 1.5 : 1);
  }

  get pull() {
    return this.effort > 0 ? Math.sin(this.phase) : 0;
  }
}
