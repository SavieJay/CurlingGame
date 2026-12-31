// One match: whose stone it is, who holds the hammer, what each end was worth, and how each house was left.

import { hammerAfter, isLastStone, whoThrows } from './hammer.js';
import { scoreEnd } from './scoring.js';
import { breaksGuardRule } from './free-guard-zone.js';
import { isHogged } from './sheet-lines.js';
import { makeStone } from '../physics/sliding-stones.js';

export class Match {
  constructor({ ends = 4, stonesPerSide = 8, hammer = 0 } = {}) {
    this.ends = ends;
    this.stonesPerSide = stonesPerSide;
    this.hammer = hammer;
    this.end = 1;
    this.scores = [[], []];
    this.hammerLog = [];
    this.houses = [];
    this.beginEnd();
  }

  beginEnd() {
    this.stones = [];
    this.thrown = 0;
    this.lastEnd = null;
    this.hammerLog[this.end - 1] = this.hammer;
  }

  get stonesThisEnd() {
    return this.stonesPerSide * 2;
  }

  get throwing() {
    return whoThrows(this.thrown, this.hammer);
  }

  get isLastStone() {
    return isLastStone(this.thrown, this.stonesThisEnd);
  }

  get endIsOver() {
    return this.thrown >= this.stonesThisEnd;
  }

  stonesLeft(team) {
    const gone = team === this.hammer ? Math.floor(this.thrown / 2) : Math.ceil(this.thrown / 2);
    return this.stonesPerSide - gone;
  }

  total(team) {
    return this.scores[team].reduce((sum, n) => sum + n, 0);
  }

  nextStone() {
    this.before = this.stones.map((s) => ({ ...s }));
    const stone = makeStone(this.throwing, Math.floor(this.thrown / 2) + 1);
    this.stones.push(stone);
    return stone;
  }

  /** Everything has stopped: judge the throw. Answers 'hogged', 'guard' or null. */
  settleStone() {
    const stone = this.stones.at(-1);
    let ruling = null;
    if (isHogged(stone)) {
      stone.inPlay = false;
      ruling = 'hogged';
    } else if (breaksGuardRule(this.before, this.stones, this.throwing, this.thrown, this.stonesPerSide)) {
      this.before.forEach((was, i) => Object.assign(this.stones[i], was));
      stone.inPlay = false;
      ruling = 'guard';
    }
    for (const s of this.stones) s.touched = false;
    this.thrown += 1;
    return ruling;
  }

  closeEnd() {
    const result = scoreEnd(this.stones);
    for (const team of [0, 1]) this.scores[team][this.end - 1] = result.team === team ? result.points : 0;
    this.houses[this.end - 1] = this.stones.filter((s) => s.inPlay).map(({ team, x, y }) => ({ team, x, y, counts: result.counting.some((c) => c.x === x && c.y === y) }));
    this.hammer = hammerAfter(result, this.hammer);
    this.lastEnd = result;
    return result;
  }

  /** After the last end a level match plays on; otherwise the higher total wins. */
  get winner() {
    if (this.end < this.ends || this.lastEnd === null) return null;
    const [a, b] = [this.total(0), this.total(1)];
    return a === b ? null : a > b ? 0 : 1;
  }

  startNextEnd() {
    this.end += 1;
    this.beginEnd();
  }
}
