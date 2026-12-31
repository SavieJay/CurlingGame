// Lights the lamps: puts the rink, the boards, the controls and the sound together, and keeps the frames coming.

import { RinkDirector } from './play/rink-director.js';
import { startMatch, startSetPiece, startTitleMatch } from './play/start-match.js';
import { LanternBonspiel } from './bonspiel/lantern-bonspiel.js';
import { loadNotebook, saveNotebook } from './bonspiel/notebook.js';
import { HOME, RIVALS, rivalById } from './rinks/all-rinks.js';
import { SET_PIECES } from './set-pieces/all-set-pieces.js';
import { Screens } from './screens/screens.js';
import { MouseAndKeys } from './input/mouse-and-keys.js';
import { RinkSound } from './sound/rink-sound.js';
import { EMBER_TOOLS } from './strategy/ember-tools.js';
import { Hud } from './hud/hud.js';
import { $ } from './hud/elements.js';

const notebook = loadNotebook();
const bonspiel = new LanternBonspiel(notebook);
const sound = new RinkSound(notebook);
const hud = new Hud();
const controls = new MouseAndKeys($('play'));
const director = new RinkDirector({ iceCanvas: $('ice'), playCanvas: $('play'), hud, sound });
let current = null; // how to start this match again

const screens = new Screens($('screens'), notebook, bonspiel, {
  playFriendly: () => play({ ...screens.friendly, kind: 'friendly', rival: rivalById(screens.friendly.rival) }),
  playLadder: () => {
    const { ends, stonesPerSide, hammer } = bonspiel.matchSettings;
    play({ kind: 'ladder', rival: bonspiel.rival, ends, stones: stonesPerSide, hammer: hammer ? 'theirs' : 'ours' });
  },
  hotSeat: () => play({ kind: 'hotSeat', rival: RIVALS[0], ends: 4, stones: 8, hammer: 'toss' }),
  playPiece: (i) => playPiece(Number(i)),
  nextPiece: () => playPiece((current.index + 1) % SET_PIECES.length),
  restart: () => (current.kind === 'piece' ? playPiece(current.index) : play(current)),
  leave: showTitle,
  resume,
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

function play(settings) {
  current = settings;
  resume();
  startMatch(director, settings, notebook.read, (night) => {
    if (night.kind === 'ladder') {
      const plans = night.planLog.map((end) => end?.[0]).filter(Boolean);
      const [ours, theirs] = [night.match.total(0), night.match.total(1)];
      night.lanterns = bonspiel.record({ ours, theirs, marks: night.book.teamPercent(0) ?? 0, plansKept: plans.filter((p) => p.kept).length, plansMade: plans.length });
      night.wonNight = bonspiel.isWon;
      saveNotebook(notebook);
    }
    screens.result(night);
  });
}

function playPiece(index) {
  current = { kind: 'piece', index };
  resume();
  startSetPiece(director, index, notebook.read, (result) => {
    if (result.solved) remember({ solved: { ...notebook.solved, [result.piece.name]: true } });
    screens.result(result);
  });
}

function showTitle() {
  director.paused = false;
  startTitleMatch(director, showTitle);
  screens.title();
}

function pause() {
  if (screens.isOpen) return director.paused ? resume() : undefined;
  if (director.demo || director.phase === 'over') return;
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
  showSwitches();
}

function toggleMusic() {
  remember({ music: !notebook.music });
  sound.setMusic(notebook.music);
  showSwitches();
}

function showSwitches() {
  $('sound').classList.toggle('off', !notebook.sound);
  $('music').classList.toggle('off', !notebook.music);
}

/** The number keys deal with whatever is on offer: a plan before the end, a tool from the brazier before a stone. */
function pickNumber(index) {
  if (screens.isOpen) return;
  if (director.phase === 'plan') director.pickPlan(hud.planCards.idAt(index));
  else if (EMBER_TOOLS[index]) director.spendEmber(EMBER_TOOLS[index].id);
}

hud.gauge.connect({ onWeight: (w) => director.setWeight(w), onFlip: () => director.flipHandle() });
hud.shelf.connect((tool) => director.spendEmber(tool));
hud.planCards.connect((id) => director.pickPlan(id));
controls.on = {
  press: () => !screens.isOpen && !director.paused && director.press(),
  letGo: () => !director.paused && director.openHand(),
  weight: (by) => director.changeWeight(by),
  flip: (to) => director.flipHandle(to),
  number: pickNumber,
  pause,
  mute: toggleSound,
};
$('sound').addEventListener('click', toggleSound);
$('music').addEventListener('click', toggleMusic);
$('pause').addEventListener('click', pause);
showSwitches();
for (const event of ['pointerdown', 'keydown']) addEventListener(event, () => sound.wake());

/** The boards are sized in rem; the rink keeps clear of them, except behind the title. */
function resize() {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  const inset = director.demo ? { top: 0, right: 0, bottom: 0 } : { top: 7.5 * rem, right: 16.4 * rem, bottom: 7 * rem };
  director.resize(innerWidth, innerHeight, Math.min(devicePixelRatio || 1, 2), inset);
}
addEventListener('resize', resize);

let last = performance.now();
let pace = 1 / 60; // a running average of the frame time
let wasDemo = null;

/** On a slow machine the ice is painted at fewer pixels; stones, people and words stay sharp. */
function easeThePainter(dt) {
  pace += (Math.min(dt, 0.2) - pace) * 0.04;
  if (pace > 1 / 32 && director.picture.sharpness > 0.5) {
    director.picture.sharpness -= 0.25;
    pace = 1 / 60;
    resize();
  }
}

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  easeThePainter((now - last) / 1000);
  last = now;
  if (director.demo !== wasDemo) {
    wasDemo = director.demo;
    document.body.classList.toggle('demo', !!wasDemo);
    resize();
    director.camera.watchHouse();
    director.camera.cutTo();
  }
  director.update(dt, controls);
  director.paint();
  document.body.dataset.phase = director.phase;
  requestAnimationFrame(frame);
}

document.fonts.ready.then(() => {
  showTitle();
  requestAnimationFrame(frame);
});

export { bonspiel, controls, director, HOME, play, playPiece, screens };
globalThis.keenIce = { bonspiel, controls, director, notebook, play, playPiece, screens };
