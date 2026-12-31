// One match: whose stone it is, who holds the hammer, and what each end was worth.

import { makeStone } from './stone-physics.js';
import { breaksGuardRule, hammerAfter, isHogged, otherTeam, scoreEnd } from './curling-rules.js';

export class Match {
  constructor({ ends = 4, stonesPerSide = 8, hammer = 0 } = {}) {
    this.ends = ends;
    this.stonesPerSide = stonesPerSide;
    this.hammer = hammer;
    this.end = 1;
    this.scores = [[], []];
    this.hammerLog = [];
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

  /** The side without the hammer leads off, and the sides take turns. */
  get throwing() {
    return this.thrown % 2 === 0 ? otherTeam(this.hammer) : this.hammer;
  }

  get isLastStone() {
    return this.thrown === this.stonesThisEnd - 1;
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
    const thrower = this.throwing;
    const stone = this.stones[this.stones.length - 1];
    let ruling = null;
    if (isHogged(stone)) {
      stone.inPlay = false;
      ruling = 'hogged';
    } else if (breaksGuardRule(this.before, this.stones, thrower, this.thrown, this.stonesPerSide)) {
      this.before.forEach((was, i) => Object.assign(this.stones[i], was));
      stone.inPlay = false;
      ruling = 'guard';
    }
    for (const s of this.stones) s.touched = false;
    this.thrown += 1;
    return ruling;
  }

  get endIsOver() {
    return this.thrown >= this.stonesThisEnd;
  }

  closeEnd() {
    const result = scoreEnd(this.stones);
    this.scores[0][this.end - 1] = result.team === 0 ? result.points : 0;
    this.scores[1][this.end - 1] = result.team === 1 ? result.points : 0;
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
