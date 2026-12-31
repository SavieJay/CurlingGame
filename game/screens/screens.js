// Which board is propped by the fire, and what its buttons do.

import { titleBoard } from './title-board.js';
import { lochMapBoard } from './loch-map-board.js';
import { friendlyBoard } from './friendly-board.js';
import { setPieceBoard } from './set-piece-board.js';
import { howToPlayBoard } from './how-to-play-board.js';
import { pauseBoard } from './pause-board.js';
import { nightCardBoard } from './night-card-board.js';
import { setPieceResultBoard } from './set-piece-result-board.js';

export class Screens {
  /** actions: what a button does when it is more than turning to another board. */
  constructor(root, notebook, bonspiel, actions) {
    Object.assign(this, { root, notebook, bonspiel, actions });
    this.friendly = { rival: 'peatcutters', ends: 4, stones: 8, hammer: 'toss' };
    root.addEventListener('click', (e) => {
      const button = e.target.closest('[data-do]');
      if (!button) return;
      this.lastChoice = button.dataset.do;
      this.choose(...button.dataset.do.split(':'));
    });
  }

  choose(name, value) {
    const f = this.friendly;
    const settle = (key, to) => {
      f[key] = to;
      this.show(friendlyBoard(this));
    };
    const pages = {
      title: () => this.title(),
      ladder: () => this.map(null),
      lookAt: () => this.map(Number(value)),
      friendly: () => this.show(friendlyBoard(this)),
      pieces: () => this.show(setPieceBoard(this)),
      help: () => this.show(howToPlayBoard({ from: value })),
      rival: () => settle('rival', value),
      ends: () => settle('ends', Number(value)),
      stones: () => settle('stones', Number(value)),
      hammer: () => settle('hammer', value),
      read: () => (this.actions.setRead(value), this.show(friendlyBoard(this))),
      resetLadder: () => (this.actions.resetLadder(), this.map(null)),
    };
    if (pages[name]) return pages[name]();
    this.actions[name]?.(value);
  }

  title() {
    this.show(titleBoard(this), 'title');
  }

  map(chosen) {
    this.show(lochMapBoard({ ...this, chosen }));
  }

  pause() {
    this.show(pauseBoard(this));
  }

  /** The end of a match, or of a set piece. */
  result(night) {
    this.show(night.kind === 'piece' ? setPieceResultBoard(night) : nightCardBoard(night));
  }

  show(html, kind = 'board') {
    this.root.innerHTML = html;
    this.root.dataset.kind = kind;
    this.root.classList.add('open');
    document.body.classList.toggle('at-title', kind === 'title');
    const again = this.lastChoice && this.root.querySelector(`:is(.chip, .rival, .stop)[data-do="${this.lastChoice}"]`);
    (again ?? this.root.querySelector('button.big') ?? this.root.querySelector('button'))?.focus({ preventScroll: true });
  }

  close() {
    this.root.classList.remove('open');
    this.root.replaceChildren();
    document.body.classList.remove('at-title');
  }

  get isOpen() {
    return this.root.classList.contains('open');
  }
}
