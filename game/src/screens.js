// The boards propped by the fire: title, friendly, bonspiel ladder, set pieces, how to play, pause and the result.

import { HOME, RIVALS } from './rinks.js';
import { SET_PIECES } from './set-pieces.js';

const READS = [
  ['full', 'Whole line'],
  ['half', 'Half the line'],
  ['broom', 'Broom only'],
];

export class Screens {
  constructor(root, notebook, bonspiel, actions) {
    this.root = root;
    this.notebook = notebook;
    this.bonspiel = bonspiel;
    this.actions = actions;
    this.friendly = { rival: 'peatcutters', ends: 4, stones: 8, hammer: 'toss' };
    root.addEventListener('click', (e) => {
      const button = e.target.closest('[data-do]');
      if (!button) return;
      this.lastChoice = button.dataset.do;
      const [name, value] = button.dataset.do.split(':');
      this.choose(name, value);
    });
  }

  show(html, kind) {
    this.root.innerHTML = html;
    this.root.dataset.kind = kind;
    this.root.classList.add('open');
    document.body.classList.toggle('at-title', kind === 'title');
    const again = this.lastChoice && this.root.querySelector(`.chip[data-do="${this.lastChoice}"], .rival[data-do="${this.lastChoice}"]`);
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

  choose(name, value) {
    const f = this.friendly;
    const pages = {
      title: () => this.title(),
      friendly: () => this.friendlyBoard(),
      ladder: () => this.ladder(),
      pieces: () => this.setPieces(),
      help: () => this.help(value),
      rival: () => ((f.rival = value), this.friendlyBoard()),
      ends: () => ((f.ends = Number(value)), this.friendlyBoard()),
      stones: () => ((f.stones = Number(value)), this.friendlyBoard()),
      hammer: () => ((f.hammer = value), this.friendlyBoard()),
      read: () => (this.actions.setRead(value), this.friendlyBoard()),
      resetLadder: () => (this.actions.resetLadder(), this.ladder()),
    };
    if (pages[name]) return pages[name]();
    this.actions[name]?.(value);
  }

  title() {
    const { rung } = this.notebook.ladder;
    this.show(`
      <header class="marquee"><p>Night curling on Lantern Loch</p><h1>Keen Ice</h1><p>Brush the frost away and the ice remembers.</p></header>
      <nav class="menu">
        <button class="big" data-do="ladder">Lantern Bonspiel<small>${rung ? `Rink ${Math.min(rung + 1, 5)} of 5` : 'Five rinks, one night'}</small></button>
        <button data-do="friendly">Friendly match<small>Pick a rival and the ends</small></button>
        <button data-do="hotSeat">Two at the bench<small>Share the mouse</small></button>
        <button data-do="pieces">Set pieces<small>${Object.keys(this.notebook.solved).length} of ${SET_PIECES.length} solved</small></button>
        <button data-do="help">How to play</button>
      </nav>`, 'title');
  }

  friendlyBoard() {
    const f = this.friendly;
    const pick = (name, options, now) => options.map(([v, label]) => `<button class="chip ${String(v) === String(now) ? 'on' : ''}" data-do="${name}:${v}">${label}</button>`).join('');
    this.show(`<section class="board">
      <h2>Friendly match</h2>
      <div class="rivals">${RIVALS.map((r) => `<button class="rival ${r.id === f.rival ? 'on' : ''}" style="--team:${r.css};--ink:${r.ink}" data-do="rival:${r.id}">
        <b>${r.name}</b><span>${r.skip}</span><small>${r.habit}</small></button>`).join('')}</div>
      <p class="report">Ice: ${RIVALS.find((r) => r.id === f.rival).ice.report}.</p>
      <div class="choice"><span>Ends</span>${pick('ends', [[2, '2'], [4, '4'], [6, '6'], [8, '8']], f.ends)}</div>
      <div class="choice"><span>Stones a side</span>${pick('stones', [[4, '4'], [5, '5'], [8, '8']], f.stones)}</div>
      <div class="choice"><span>First hammer</span>${pick('hammer', [['toss', 'Toss for it'], ['ours', 'Ours'], ['theirs', 'Theirs']], f.hammer)}</div>
      <div class="choice"><span>Your skip shows</span>${pick('read', READS, this.notebook.read)}</div>
      <footer><button data-do="title">Back</button><button class="big" data-do="playFriendly">Step on the ice</button></footer>
    </section>`, 'board');
  }

  ladder() {
    const { bonspiel } = this;
    const rung = this.notebook.ladder.rung;
    this.show(`<section class="board">
      <h2>The Lantern Bonspiel</h2>
      <ol class="ladder">${RIVALS.map((r, i) => {
        const best = bonspiel.resultAgainst(r);
        const state = i < rung ? 'won' : i === rung ? 'next' : 'later';
        return `<li class="${state}" style="--team:${r.css};--ink:${r.ink}"><b>${r.name}</b><span>${state === 'later' ? 'Waiting by the fire' : `“${r.line}”`}</span>
          <em>${best ? `${best.ours} – ${best.theirs}` : state === 'next' ? 'Next' : ''}</em></li>`;
      }).join('')}</ol>
      <p class="report">${bonspiel.isWon ? 'The brass lantern is yours. Light it and walk home.' : `Tonight: ${bonspiel.rival.name}. ${bonspiel.rival.ice.report}.`}</p>
      <footer><button data-do="title">Back</button>${rung ? '<button data-do="resetLadder">Start over</button>' : ''}
      ${bonspiel.isWon ? '' : `<button class="big" data-do="playLadder">Play ${bonspiel.rival.name}</button>`}</footer>
    </section>`, 'board');
  }

  setPieces() {
    this.show(`<section class="board">
      <h2>Set pieces</h2><p class="report">One stone, one chance. You have the hammer.</p>
      <div class="pieces">${SET_PIECES.map((p, i) => `<button class="piece ${this.notebook.solved[p.name] ? 'done' : ''}" data-do="playPiece:${i}">
        ${boardSketch(p)}<b>${p.name}</b><small>${p.brief}</small></button>`).join('')}</div>
      <footer><button data-do="title">Back</button></footer>
    </section>`, 'board');
  }

  help(from) {
    const back = from === 'pause' ? 'pauseAgain' : 'title';
    this.show(`<section class="board help">
      <h2>How to play</h2>
      <div class="steps">
        <div><h3>1. Point the broom</h3><p>Your skip stands where you point. The stone sets off at the broom, then curls away from that line as it slows.</p><p><kbd>Mouse</kbd> or <kbd>W</kbd> <kbd>S</kbd></p></div>
        <div><h3>2. Weight and handle</h3><p>Draw weights stop on the brass rule. Hits run through. In-turn curls down the screen, out-turn curls up.</p><p><kbd>Wheel</kbd> or <kbd>A</kbd> <kbd>D</kbd>, then <kbd>Right-click</kbd> or <kbd>X</kbd></p></div>
        <div><h3>3. Slide and let go</h3><p>Hold to push out of the hack. Let go between the lamps for a clean release. Early comes up light, late runs heavy.</p><p><kbd>Hold</kbd> mouse or <kbd>Space</kbd></p></div>
        <div><h3>4. Sweep</h3><p>Scrub ahead of the stone to carry it further and straighter. Scrub its top or low edge to bend it that way. Sweepers tire.</p><p><kbd>Scrub</kbd> or <kbd>Space</kbd> with <kbd>W</kbd> <kbd>S</kbd></p></div>
        <div><h3>The score</h3><p>When all stones are thrown, the side nearest the tee counts every stone closer than the other side's best. The other side throws last next end: that is the hammer. A blank end keeps it.</p></div>
        <div><h3>The ice remembers</h3><p>Every stone and every broom wears the frost off. Worn blue ice runs further and curls less, for them as well as you, until the frost creeps back.</p></div>
      </div>
      <footer><button class="big" data-do="${back}">Right you are</button></footer>
    </section>`, 'board');
  }

  pause() {
    this.show(`<section class="board small">
      <h2>Kettle's on</h2>
      <div class="choice"><span>Your skip shows</span>${READS.map(([v, l]) => `<button class="chip ${v === this.notebook.read ? 'on' : ''}" data-do="readNow:${v}">${l}</button>`).join('')}</div>
      <nav class="menu"><button class="big" data-do="resume">Back to the ice</button><button data-do="help:pause">How to play</button><button data-do="restart">Start this one again</button><button data-do="leave">Leave the sheet</button></nav>
    </section>`, 'board');
  }

  /** result: { teams, match, winner, kind, solved, piece, bonspiel } */
  result({ teams, match, winner, kind, solved, piece, wonNight }) {
    if (kind === 'piece') {
      return this.show(`<section class="board small">
        <h2>${solved ? 'Solved!' : 'Not this time'}</h2><p class="report">${piece.name}. ${solved ? 'The crowd stamps its feet.' : piece.brief}</p>
        <footer><button data-do="pieces">All set pieces</button><button class="big" data-do="${solved ? 'nextPiece' : 'restart'}">${solved ? 'Next one' : 'Throw it again'}</button></footer>
      </section>`, 'board');
    }
    const won = teams[winner];
    const ours = teams[0] === HOME;
    const line = wonNight ? 'Five rinks, one night. The brass lantern is yours.' : winner === 0 && ours ? 'Hands are shaken. The kettle is passed.' : ours ? `“${won.line}”` : 'Hands are shaken.';
    this.show(`<section class="board small" style="--team:${won.css};--ink:${won.ink}">
      <h2>${won.name} win</h2>
      <p class="final"><b>${match.total(0)}</b><span>${teams[0].name}</span><i>–</i><span>${teams[1].name}</span><b>${match.total(1)}</b></p>
      <p class="report">${line}</p>
      <footer><button data-do="leave">Leave the sheet</button>${kind === 'ladder' ? '<button class="big" data-do="ladder">To the ladder</button>' : '<button class="big" data-do="restart">Play again</button>'}</footer>
    </section>`, 'board');
  }
}

function boardSketch({ stones }) {
  const dot = ([team, x, y]) => `<circle cx="${104 + x * 17}" cy="${40 + y * 17}" r="4.4" fill="${team ? '#cf2a30' : '#f3a81b'}" stroke="#17202c" stroke-width="1.3"/>`;
  return `<svg viewBox="0 0 144 80" aria-hidden="true"><rect width="144" height="80" fill="#dcebf3"/>
    <circle cx="104" cy="40" r="31" fill="#1a4f8f"/><circle cx="104" cy="40" r="20.7" fill="#e6f1f6"/><circle cx="104" cy="40" r="10.4" fill="#1b6f70"/><circle cx="104" cy="40" r="3" fill="#fff"/>
    ${stones.map(dot).join('')}</svg>`;
}
