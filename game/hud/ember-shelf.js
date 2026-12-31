// The brazier's three tools, each costing one ember, on the shelf beside the weight gauge.

import { EMBER_TOOLS } from '../strategy/ember-tools.js';
import { $, make } from './elements.js';

const PICTURES = {
  hotBrooms: '<path d="M6 30 24 10" stroke="#d9a867" stroke-width="4" stroke-linecap="round"/><path d="M2 27l9 9 5-5-9-9z" fill="#4fc3e4" stroke="#1a1410" stroke-width="1.5"/><path d="M27 22c5 3 4 8 0 11-5-1-7-6-3-9 0 2 1 3 2 3 1-2 0-3 1-5z" fill="#ff8a2a"/>',
  steadyHand: '<path d="M9 34V17q0-3 3-3t3 3V8q0-3 3-3t3 3v2q0-3 3-3t3 3v4q0-3 3-3t2 3v11q0 9-8 9z" fill="#f0d9b8" stroke="#1a1410" stroke-width="2"/><path d="M15 17v6M21 12v9M27 14v8" stroke="#1a1410" stroke-width="1.4"/>',
  viceWord: '<circle cx="13" cy="15" r="8" fill="#c97c0c" stroke="#1a1410" stroke-width="2"/><circle cx="13" cy="12" r="3" fill="#fff1cc"/><path d="M20 20h16v11H26l-4 4v-4h-2z" fill="#fffaf0" stroke="#1a1410" stroke-width="1.6"/>',
};

export class EmberShelf {
  constructor() {
    this.buttons = EMBER_TOOLS.map(({ id, name, does }, i) => {
      const button = make('button', 'tool');
      button.title = `${does} (${i + 1})`;
      button.innerHTML = `<svg viewBox="0 0 40 40" aria-hidden="true">${PICTURES[id]}</svg><b>${name}</b><small><kbd>${i + 1}</kbd><i class="ember"></i></small>`;
      button.dataset.tool = id;
      return button;
    });
    $('embers').append(...this.buttons);
  }

  connect(onSpend) {
    for (const button of this.buttons) button.addEventListener('click', () => onSpend(button.dataset.tool));
  }

  show(brazier) {
    for (const button of this.buttons) {
      button.classList.toggle('burning', brazier.has(button.dataset.tool));
      button.disabled = brazier.embers < 1 && !brazier.has(button.dataset.tool);
    }
  }
}
