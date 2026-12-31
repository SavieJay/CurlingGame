// What the brooms are worth: the line the stone would have kept if nobody had brushed it, against the one it keeps.

import { playOn } from '../strategy/shot-solver.js';

export class BentLine {
  /** Traced once, as the stone leaves the hand. */
  constructor(stones, thrownIndex, ice) {
    const path = [];
    const { thrown, firstHit } = playOn(stones, thrownIndex, ice, undefined, path);
    this.path = firstHit ? path.slice(0, Math.max(4, firstHit.at)) : path;
    this.rest = { x: thrown.x, y: thrown.y, inPlay: thrown.inPlay };
    this.hit = firstHit;
    this.bent = 0;
    this.gap = null; // where the bend is measured: { x, from, to }
    this.carried = 0;
  }

  /** Where the unswept stone crosses x, or null past its end. */
  crossingAt(x) {
    const { path } = this;
    if (x < path[0] || x > path[path.length - 2]) return null;
    let i = 0;
    while (path[i + 2] < x) i += 2;
    const t = (x - path[i]) / (path[i + 2] - path[i] || 1);
    return path[i + 1] + (path[i + 3] - path[i + 1]) * t;
  }

  /** Measures the stone against the line it left, for as long as that line runs beside it. */
  measure(stone) {
    const y = this.crossingAt(stone.x);
    if (y === null) return;
    this.bent = stone.y - y;
    this.gap = { x: stone.x, from: y, to: stone.y };
  }

  /** And where it is now bound, against where it would have stopped. */
  compare(forecast) {
    if (forecast && !this.hit) this.carried = Math.max(0, forecast.x - this.rest.x);
  }

  /** What would have become of it: on to a stone, short, through, or fine. */
  get fate() {
    if (this.hit) return this.hit.stone.x < -1.83 ? 'hits the guard' : 'hits a stone';
    if (!this.rest.inPlay) return 'through the house';
    return this.rest.x < -6.4 ? 'hogged' : '';
  }
}
