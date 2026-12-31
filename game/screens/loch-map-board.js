// The bonspiel as a map of the loch by night: five rinks along the skated path, lanterns lit where you have won.

import { RIVALS } from '../rinks/all-rinks.js';
import { LANTERNS_A_RINK } from '../bonspiel/lantern-bonspiel.js';
import { skipPortrait } from './skip-portrait.js';

const STOPS = [[118, 262], [306, 122], [500, 254], [694, 118], [878, 250]];
const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;

export function lochMapBoard({ bonspiel, notebook, chosen }) {
  const { rung } = notebook.ladder;
  const shown = RIVALS[chosen ?? Math.min(rung, RIVALS.length - 1)];
  const index = RIVALS.indexOf(shown);
  const { ends, stonesPerSide, hammer } = bonspiel.settingsFor(index);
  const playable = index === rung;
  return `<section class="board map">
    <header><h2>The Lantern Bonspiel</h2><p>${bonspiel.isWon ? 'The brass lantern is yours' : `Rink ${rung + 1} of ${RIVALS.length}`}<b>${bonspiel.lanternsLit} of ${RIVALS.length * LANTERNS_A_RINK} lanterns lit</b></p></header>
    <div class="loch">${lochScene(rung)}${RIVALS.map((r, i) => stop(r, i, rung, bonspiel, r === shown)).join('')}</div>
    <div class="tonight" style="--team:${shown.css};--ink:${shown.ink}">
      ${skipPortrait(shown)}
      <div><h3>${shown.name}<span>${shown.skip}</span></h3><q>${shown.line}</q></div>
      <dl><dt>Ice</dt><dd>${shown.ice.report}</dd><dt>Habit</dt><dd>${shown.habit}</dd>
      <dt>Match</dt><dd>${ends} ends, ${stonesPerSide} stones a side, ${hammer ? 'their' : 'our'} hammer</dd></dl>
    </div>
    <footer><button data-do="title">Back</button>${rung ? '<button data-do="resetLadder">Start over</button>' : ''}
    ${playable ? `<button class="big" data-do="playLadder">Play ${shown.name}</button>` : ''}</footer>
  </section>`;
}

function stop(rink, i, rung, bonspiel, chosen) {
  const [x, y] = STOPS[i];
  const state = i < rung ? 'won' : i === rung ? 'next' : 'later';
  const best = bonspiel.resultAgainst(rink);
  const lit = i < rung ? (best?.lanterns ?? 1) : 0;
  const note = state === 'won' ? `${best.ours} – ${best.theirs}` : state === 'next' ? (best ? `Lost ${best.ours} – ${best.theirs}` : 'Tonight') : 'Waiting';
  return `<button class="stop ${state} ${chosen ? 'chosen' : ''}" style="left:${x / 10}%;top:${(y / 372) * 100}%;--team:${rink.css};--ink:${rink.ink}" data-do="lookAt:${i}">
    ${sheet(rink)}<b>${rink.name}</b><small>${note}</small>
    <span class="lanterns">${Array.from({ length: LANTERNS_A_RINK }, (_, n) => `<i class="${n < lit ? 'lit' : ''}"></i>`).join('')}</span></button>`;
}

/** Each rink's own sheet, small, in its own ring colours. */
function sheet({ rings, css: colour }) {
  return `<svg viewBox="-7.4 -1.5 9.2 3" aria-hidden="true"><rect x="-7.4" y="-1.5" width="9.2" height="3" rx=".3" fill="#e3f0f6"/>
    <circle r="1.3" fill="${css(rings.outer)}"/><circle r=".86" fill="#eef6f9"/><circle r=".46" fill="${css(rings.inner)}"/><circle r=".14" fill="#fff"/>
    <path d="M-5.2-1.5v3" stroke="#b3262b" stroke-width=".14"/><circle cx="-.5" cy=".5" r=".27" fill="${colour}" stroke="#17202c" stroke-width=".08"/><circle cx="-2.6" cy="-.4" r=".27" fill="#f3a81b" stroke="#17202c" stroke-width=".08"/></svg>`;
}

function lochScene(rung) {
  const path = STOPS.map(([x, y], i) => (i === 0 ? `M20 330Q60 300 ${x} ${y}` : `S${(STOPS[i - 1][0] + x) / 2 + 40} ${y + (i % 2 ? -20 : 40)} ${x} ${y}`)).join('');
  const pines = Array.from({ length: 46 }, (_, i) => {
    const x = (i * 83.7) % 1000;
    const y = i % 2 ? 6 + ((i * 37) % 34) : 346 + ((i * 29) % 26);
    const s = 9 + ((i * 13) % 9);
    return `<path d="M${x} ${y - s}l${s * 0.7} ${s * 1.6}h${-s * 1.4}z" fill="${i % 3 ? '#16353a' : '#1f4644'}"/>`;
  }).join('');
  const glows = STOPS.map(([x, y], i) => (i <= rung ? `<circle cx="${x}" cy="${y}" r="125" fill="url(#glow)" opacity="${i < rung ? 1 : 0.65}"/>` : '')).join('');
  return `<svg class="scene" viewBox="0 0 1000 372" preserveAspectRatio="none" aria-hidden="true">
    <defs><radialGradient id="glow"><stop offset="0" stop-color="#ffc46a" stop-opacity=".85"/><stop offset=".45" stop-color="#ff9c3a" stop-opacity=".28"/><stop offset="1" stop-color="#ff8a20" stop-opacity="0"/></radialGradient>
    <linearGradient id="deep" y2="1" x2="0"><stop stop-color="#132c4c"/><stop offset="1" stop-color="#0c1c33"/></linearGradient>
    <linearGradient id="aurora"><stop stop-color="#2fd6a0" stop-opacity="0"/><stop offset=".4" stop-color="#2fd6a0" stop-opacity=".34"/><stop offset=".75" stop-color="#7a5be0" stop-opacity=".3"/><stop offset="1" stop-color="#7a5be0" stop-opacity="0"/></linearGradient></defs>
    <rect width="1000" height="372" fill="#33507f"/><path d="M0 44C140 22 240 58 380 34S640 18 760 44 920 30 1000 40V336C880 352 760 326 620 346S300 330 180 348 60 336 0 342z" fill="url(#deep)" stroke="#9fc3e4" stroke-width="3"/>
    <path d="M0 190C200 110 380 230 560 150S860 90 1000 150V210C840 160 700 230 540 220S220 200 0 250z" fill="url(#aurora)"/>
    ${glows}<path d="${path}" fill="none" stroke="#cfe6f5" stroke-width="5" stroke-dasharray="2 13" stroke-linecap="round" opacity=".85"/>${pines}</svg>`;
}
