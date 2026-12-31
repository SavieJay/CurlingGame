// A friendly: who to play, how long, who has the first hammer, and how much of the line the skip shows.

import { RIVALS } from '../rinks/all-rinks.js';
import { skipPortrait } from './skip-portrait.js';

export const READS = [
  ['full', 'The whole line'],
  ['half', 'Half the line'],
  ['broom', 'Broom only'],
];

export const chips = (name, options, now) => options.map(([v, label]) => `<button class="chip ${String(v) === String(now) ? 'on' : ''}" data-do="${name}:${v}">${label}</button>`).join('');

export function friendlyBoard({ notebook, friendly: f }) {
  return `<section class="board">
    <h2>Friendly match</h2>
    <div class="rivals">${RIVALS.map((r) => `<button class="rival ${r.id === f.rival ? 'on' : ''}" style="--team:${r.css};--ink:${r.ink}" data-do="rival:${r.id}">
      ${skipPortrait(r)}<b>${r.name}</b><span>${r.skip}</span><small>${r.habit}</small></button>`).join('')}</div>
    <p class="report">Ice: ${RIVALS.find((r) => r.id === f.rival).ice.report}.</p>
    <div class="choice"><span>Ends</span>${chips('ends', [[2, '2'], [4, '4'], [6, '6'], [8, '8']], f.ends)}</div>
    <div class="choice"><span>Stones a side</span>${chips('stones', [[4, '4'], [5, '5'], [8, '8']], f.stones)}</div>
    <div class="choice"><span>First hammer</span>${chips('hammer', [['toss', 'Toss for it'], ['ours', 'Ours'], ['theirs', 'Theirs']], f.hammer)}</div>
    <div class="choice"><span>Your skip shows</span>${chips('read', READS, notebook.read)}</div>
    <footer><button data-do="title">Back</button><button class="big" data-do="playFriendly">Step on the ice</button></footer>
  </section>`;
}
