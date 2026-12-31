// The Lantern Bonspiel: five rinks, one night, each better than the last. Lose and you may play them again.
// A win lights a lantern at that rink; good marks and kept plans light two more.

import { RIVALS } from '../rinks/all-rinks.js';

export const LANTERNS_A_RINK = 3;
const GOOD_MARKS = 70;

export class LanternBonspiel {
  constructor(notebook) {
    this.ladder = notebook.ladder;
  }

  get isWon() {
    return this.ladder.rung >= RIVALS.length;
  }

  get rival() {
    return RIVALS[Math.min(this.ladder.rung, RIVALS.length - 1)];
  }

  /** The first night is short and kind; the last two rinks want six ends of you. */
  settingsFor(rung) {
    return { ends: rung >= 3 ? 6 : 4, stonesPerSide: rung === 0 ? 5 : 8, hammer: rung % 2 };
  }

  get matchSettings() {
    return this.settingsFor(Math.min(this.ladder.rung, RIVALS.length - 1));
  }

  /** night: { ours, theirs, marks, plansKept, plansMade }. Answers the lanterns it lit. */
  record({ ours, theirs, marks, plansKept, plansMade }) {
    const won = ours > theirs;
    const lanterns = won ? 1 + (marks >= GOOD_MARKS ? 1 : 0) + (plansKept * 2 >= plansMade ? 1 : 0) : 0;
    this.ladder.results.push({ rival: this.rival.id, ours, theirs, lanterns });
    if (won) this.ladder.rung += 1;
    return lanterns;
  }

  /** The best result so far against a rival, or null. */
  resultAgainst(rival) {
    const games = this.ladder.results.filter((r) => r.rival === rival.id);
    return games.find((r) => r.ours > r.theirs) ?? games.at(-1) ?? null;
  }

  get lanternsLit() {
    return this.ladder.results.reduce((sum, r) => sum + (r.lanterns ?? 0), 0);
  }

  startOver() {
    this.ladder.rung = 0;
    this.ladder.results = [];
  }
}
