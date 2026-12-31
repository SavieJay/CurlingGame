// The first thing anyone sees, with two rinks playing on behind it.

import { RIVALS } from '../rinks/all-rinks.js';
import { SET_PIECES } from '../set-pieces/all-set-pieces.js';

export function titleBoard({ notebook, bonspiel }) {
  const { rung } = notebook.ladder;
  const solved = Object.keys(notebook.solved).length;
  return `
    <header class="marquee"><p>Night curling on Lantern Loch</p><h1>Keen Ice</h1><p>Settle a plan. Read the ice. Bend the line.</p></header>
    <nav class="menu">
      <button class="big" data-do="ladder">Lantern Bonspiel<small>${bonspiel.isWon ? `Won, with ${bonspiel.lanternsLit} lanterns lit` : `Rink ${rung + 1} of ${RIVALS.length}: ${bonspiel.rival.name}`}</small></button>
      <button data-do="friendly">Friendly match<small>Pick a rival and the ends</small></button>
      <button data-do="pieces">Set pieces<small>${solved} of ${SET_PIECES.length} solved</small></button>
      <button data-do="hotSeat">Two at the bench<small>Share the mouse</small></button>
      <button data-do="help">How to play</button>
    </nav>`;
}
