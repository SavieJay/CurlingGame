// The club scoreboard: a tarred plank with tin number plates hung end by end, the end being played, and the hammer.

import { otherTeam } from '../rules/hammer.js';
import { hammerPicture, make } from './elements.js';

export class Scoreboard {
  constructor(root) {
    this.root = root;
  }

  build(match, teams) {
    this.teams = teams;
    this.root.replaceChildren();
    this.endPlaque = make('div', 'plaque end-plaque');
    this.endPlaque.append(make('span', 'plaque-label', 'END'), (this.endNumber = make('span', 'plaque-number')), (this.endOf = make('span', 'plaque-of')));
    const board = make('div', 'plank');
    const columns = Math.max(match.ends, match.end);
    board.style.setProperty('--ends', columns);
    const head = make('div', 'row head');
    head.append(make('span', 'side', 'Lantern Loch Curling Club'));
    for (let e = 1; e <= columns; e++) head.append(make('span', 'end', String(e)));
    head.append(make('span', 'total', 'Total'));
    board.append(head);
    this.columns = columns;
    this.rows = teams.map((team) => {
      const row = make('div', 'row');
      row.style.setProperty('--team', team.css);
      const side = make('span', 'side');
      const pips = make('span', 'pips');
      side.append(make('b', 'name', team.name), pips);
      const plates = Array.from({ length: columns }, () => make('span', 'plate empty'));
      const total = make('span', 'total-plate', '0');
      row.append(side, ...plates, total);
      board.append(row);
      return { row, pips, plates, total };
    });
    this.hammerPlaque = make('div', 'plaque hammer-plaque');
    this.hammerPlaque.append(make('span', 'plaque-label', 'HAMMER'), hammerPicture(), (this.hammerName = make('span', 'plaque-of')));
    this.root.append(this.endPlaque, board, this.hammerPlaque);
  }

  /** fresh is the end whose plates have just been hung, so they can swing. */
  show(match, fresh = 0) {
    if (match.end > this.columns) this.build(match, this.teams);
    this.endNumber.textContent = String(match.end);
    this.endOf.textContent = match.end > match.ends ? 'extra end' : `of ${match.ends}`;
    this.rows.forEach(({ row, pips, plates, total }, team) => {
      plates.forEach((plate, i) => {
        const score = match.scores[team][i];
        plate.textContent = score === undefined ? '' : String(score);
        plate.classList.toggle('empty', score === undefined);
        plate.classList.toggle('blank', score === 0);
        plate.classList.toggle('now', i === match.end - 1 && score === undefined);
        plate.classList.toggle('swing', i === fresh - 1);
        plate.classList.toggle('had-hammer', match.hammerLog[i] === team);
      });
      total.textContent = String(match.total(team));
      row.classList.toggle('throwing', !match.endIsOver && match.throwing === team);
      const left = match.endIsOver ? 0 : match.stonesLeft(team);
      pips.replaceChildren(...Array.from({ length: match.stonesPerSide }, (_, i) => make('i', i < left ? 'pip' : 'pip gone')));
    });
    const holder = match.hammer;
    this.hammerPlaque.style.setProperty('--team', this.teams[holder].css);
    this.hammerPlaque.style.setProperty('--ink', this.teams[holder].ink);
    this.hammerName.textContent = this.teams[holder].name;
    this.rows[holder].row.classList.add('has-hammer');
    this.rows[otherTeam(holder)].row.classList.remove('has-hammer');
  }
}
