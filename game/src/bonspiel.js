// The Lantern Bonspiel: five rinks, one night, each better than the last. Lose and you may play them again.

import { RIVALS } from './rinks.js';

export class Bonspiel {
  constructor(notebook) {
    this.ladder = notebook.ladder;
  }

  get isWon() {
    return this.ladder.rung >= RIVALS.length;
  }

  get rival() {
    return RIVALS[Math.min(this.ladder.rung, RIVALS.length - 1)];
  }

  get matchSettings() {
    const late = this.ladder.rung >= 3;
    return { ends: late ? 6 : 4, stonesPerSide: this.ladder.rung === 0 ? 5 : 8, hammer: this.ladder.rung % 2 };
  }

  record(ours, theirs) {
    this.ladder.results.push({ rival: this.rival.id, ours, theirs });
    if (ours > theirs) this.ladder.rung += 1;
  }

  /** The best result so far against a rival, or null. */
  resultAgainst(rival) {
    const games = this.ladder.results.filter((r) => r.rival === rival.id);
    return games.find((r) => r.ours > r.theirs) ?? games.at(-1) ?? null;
  }

  startOver() {
    this.ladder.rung = 0;
    this.ladder.results = [];
  }
}
