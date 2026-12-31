// The set pieces, each drawn as it lies.

import { SET_PIECES } from '../set-pieces/all-set-pieces.js';
import { houseSketch } from './house-sketch.js';

const COLOURS = ['#f3a81b', '#cf2a30'];

export function setPieceBoard({ notebook }) {
  return `<section class="board">
    <h2>Set pieces</h2><p class="report">One stone, one chance. You have the hammer.</p>
    <div class="pieces">${SET_PIECES.map((p, i) => `<button class="piece ${notebook.solved[p.name] ? 'done' : ''}" data-do="playPiece:${i}">
      ${houseSketch(p.stones, { colours: COLOURS, up: 4.4 })}<b>${p.name}</b><small>${p.brief}</small></button>`).join('')}</div>
    <footer><button data-do="title">Back</button></footer>
  </section>`;
}
