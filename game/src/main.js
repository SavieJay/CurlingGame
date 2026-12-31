// Lights the lamps: builds the rink, the bench and the boards, and keeps the frames coming.

import { RinkDirector } from './rink-director.js';
import { Scoreboard } from './scoreboard.js';
import { Hud } from './hud.js';
import { Screens } from './screens.js';
import { Controls } from './controls.js';
import { RinkSound } from './sound.js';
import { Bonspiel } from './bonspiel.js';
import { HOME, RIVALS, rivalById } from './rinks.js';
import { SET_PIECES } from './set-pieces.js';
import { loadNotebook, saveNotebook } from './storage.js';

const $ = (id) => document.getElementById(id);
const notebook = loadNotebook();
const bonspiel = new Bonspiel(notebook);
const sound = new RinkSound(notebook);
const hud = new Hud();
const controls = new Controls($('play'));
const director = new RinkDirector({ iceCanvas: $('ice'), playCanvas: $('play'), hud, scoreboard: new Scoreboard($('scoreboard')), sound });
let current = null; // how to start this match again

const screens = new Screens($('screens'), notebook, bonspiel, {
  playFriendly: () => startMatch({ ...screens.friendly, kind: 'friendly', rival: rivalById(screens.friendly.rival) }),
  playLadder: () => {
    const { ends, stonesPerSide, hammer } = bonspiel.matchSettings;
    startMatch({ kind: 'ladder', rival: bonspiel.rival, ends, stones: stonesPerSide, hammer: hammer ? 'theirs' : 'ours' });
  },
  hotSeat: () => startMatch({ kind: 'hotSeat', rival: RIVALS[0], ends: 4, stones: 8, hammer: 'toss' }),
  playPiece: (i) => startPiece(Number(i)),
  nextPiece: () => startPiece((current.index + 1) % SET_PIECES.length),
  restart: () => (current.kind === 'piece' ? startPiece(current.index) : startMatch(current)),
  leave: () => showTitle(),
  resume: () => resume(),
  pauseAgain: () => screens.pause(),
  setRead: (value) => remember({ read: value }),
  readNow: (value) => {
    remember({ read: value });
    director.read = value;
    screens.pause();
  },
  resetLadder: () => {
    bonspiel.startOver();
    saveNotebook(notebook);
  },
});

function remember(changes) {
  Object.assign(notebook, changes);
  saveNotebook(notebook);
}

function startMatch(settings) {
  current = settings;
  const { kind, rival, ends, stones, hammer } = settings;
  const teams = [HOME, kind === 'hotSeat' ? { ...rival, name: 'Visitors', skip: 'Your friend' } : rival];
  const first = hammer === 'ours' ? 0 : hammer === 'theirs' ? 1 : Math.random() < 0.5 ? 0 : 1;
  resume();
  director.beginMatch({
    teams,
    players: ['you', kind === 'hotSeat' ? 'you' : 'rival'],
    ends,
    stonesPerSide: stones,
    hammer: first,
    ice: rival.ice,
    read: notebook.read,
    seed: settings.seed ?? Math.floor(Math.random() * 1e9),
    onOver: ({ match, winner }) => {
      if (kind === 'ladder') {
        bonspiel.record(match.total(0), match.total(1));
        saveNotebook(notebook);
      }
      screens.result({ teams, match, winner, kind, wonNight: kind === 'ladder' && bonspiel.isWon });
    },
  });
}

function startPiece(index) {
  const piece = SET_PIECES[index];
  current = { kind: 'piece', index };
  const rival = RIVALS[(index + 1) % 4];
  const teams = [HOME, rival];
  resume();
  director.beginMatch({
    teams,
    players: ['you', 'rival'],
    ends: 1,
    stonesPerSide: 8,
    hammer: 0,
    ice: { drag: 1, curl: 1 },
    read: notebook.read,
    seed: 40 + index,
    piece,
    onOver: ({ match, tally }) => {
      const solved = tally.team === 0 && tally.points >= piece.need;
      if (solved) remember({ solved: { ...notebook.solved, [piece.name]: true } });
      screens.result({ teams, match, kind: 'piece', solved, piece });
    },
  });
}

/** Behind the title two rinks play on by themselves. */
function showTitle() {
  director.paused = false;
  director.beginMatch({
    teams: [HOME, RIVALS[Math.floor(Math.random() * 4)]],
    players: ['rival', 'rival'],
    ends: 8,
    stonesPerSide: 8,
    hammer: 1,
    ice: { drag: 1, curl: 1 },
    demo: true,
    seed: Math.floor(Math.random() * 1e9),
    onOver: showTitle,
  });
  screens.title();
}

function pause() {
  if (director.demo || director.phase === 'over' || screens.isOpen) return screens.isOpen && director.paused ? resume() : undefined;
  director.paused = true;
  screens.pause();
}

function resume() {
  director.paused = false;
  screens.close();
}

function toggleSound() {
  remember({ sound: !notebook.sound });
  sound.setSound(notebook.sound);
  $('sound').classList.toggle('off', !notebook.sound);
}

hud.connect({ onWeight: (w) => director.setWeight(w), onFlip: () => director.flipHandle() });
controls.on = {
  press: () => {
    if (screens.isOpen || director.paused) return;
    if (director.phase === 'aim' && director.yourThrow && director.clock > 0.15) director.beginSlide();
    else director.skipAhead();
  },
  letGo: () => !director.paused && director.openHand(),
  weight: (by) => director.changeWeight(by),
  flip: (to) => director.flipHandle(to),
  pause,
  mute: toggleSound,
};
$('sound').addEventListener('click', toggleSound);
$('music').addEventListener('click', () => {
  remember({ music: !notebook.music });
  sound.setMusic(notebook.music);
  $('music').classList.toggle('off', !notebook.music);
});
$('pause').addEventListener('click', pause);
$('sound').classList.toggle('off', !notebook.sound);
$('music').classList.toggle('off', !notebook.music);
for (const event of ['pointerdown', 'keydown']) addEventListener(event, () => sound.wake());

function resize() {
  director.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2));
}
addEventListener('resize', resize);
resize();

let last = performance.now();
let pace = 1 / 60; // a running average of the frame time

/** On a slow machine the ice is painted at fewer pixels; stones, people and words stay sharp. */
function easeThePainter(dt) {
  pace += (Math.min(dt, 0.2) - pace) * 0.04;
  if (pace > 1 / 32 && director.sharpness > 0.5) {
    director.sharpness -= 0.25;
    pace = 1 / 60;
    resize();
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  easeThePainter((now - last) / 1000);
  last = now;
  director.update(dt, controls);
  director.paint();
  hud.drawMap(director, director.ratio);
  document.body.dataset.phase = director.phase;
  document.body.classList.toggle('demo', !!director.demo);
  requestAnimationFrame(frame);
}

document.fonts.ready.then(() => {
  showTitle();
  requestAnimationFrame(frame);
});

export { director, controls, screens, startMatch, startPiece };
globalThis.keenIce = { director, controls, screens, startMatch, startPiece };
