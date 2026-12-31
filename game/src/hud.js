// The bench by the ice: weight gauge, handle, brooms, the skip's words and the little map of the house.

import { WEIGHTS, weightName } from './delivery.js';
import { RINGS, SHEET, STONE_RADIUS } from './sheet.js';

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor() {
    this.bench = $('bench');
    this.gauge = $('gauge');
    this.needle = $('needle');
    this.weightLabel = $('weight-name');
    this.handle = $('handle');
    this.callBoard = $('call');
    this.hint = $('hint');
    this.map = $('house-map');
    this.wind = $('wind-bar');
    this.edges = [...document.querySelectorAll('#edges i')];
    this.buildGauge();
  }

  buildGauge() {
    const zones = $('zones');
    for (const { name, from, to } of WEIGHTS) {
      const zone = document.createElement('span');
      zone.textContent = name;
      zone.dataset.kind = from < 70 ? 'draw' : 'hit';
      zone.style.flexGrow = to - from;
      zones.append(zone);
    }
    this.zones = [...zones.children];
  }

  /** onWeight(0..100), onFlip(): the gauge and the handle can be clicked as well as keyed. */
  connect({ onWeight, onFlip }) {
    const pick = (e) => {
      const box = this.gauge.getBoundingClientRect();
      onWeight(((e.clientX - box.left) / box.width) * 100);
    };
    this.gauge.addEventListener('pointerdown', (e) => {
      this.gauge.setPointerCapture(e.pointerId);
      pick(e);
    });
    this.gauge.addEventListener('pointermove', (e) => e.buttons && pick(e));
    this.handle.addEventListener('click', () => onFlip());
  }

  mode(name) {
    this.bench.dataset.mode = name;
  }

  say(words, colour = '#f3dfb4') {
    this.callBoard.textContent = words;
    this.callBoard.style.setProperty('--team', colour);
    this.callBoard.classList.toggle('quiet', !words);
  }

  showWeight(weight) {
    this.needle.style.left = `${weight}%`;
    const name = weightName(weight);
    this.weightLabel.textContent = name;
    this.zones.forEach((z, i) => z.classList.toggle('lit', WEIGHTS[i].name === name));
  }

  showHandle(handle) {
    this.handle.dataset.turn = handle > 0 ? 'in' : 'out';
    $('handle-name').textContent = handle > 0 ? 'In-turn' : 'Out-turn';
    $('handle-way').textContent = handle > 0 ? 'curls down' : 'curls up';
  }

  showAim(director) {
    const team = director.teams[director.throwing];
    const { yourThrow, match, shot, call } = director;
    this.mode(yourThrow ? 'aim' : 'watch');
    this.showWeight(shot.weight);
    this.showHandle(shot.handle);
    const last = match.isLastStone ? 'Last stone. ' : '';
    if (yourThrow) this.say(director.piece ? director.piece.brief : `${last}${team.name} to throw`, team.css);
    else this.say(call ? `${team.skip} calls: ${call}` : `${team.skip} reads the ice…`, team.css);
    this.hint.textContent = yourThrow ? 'Move the broom to aim · wheel or A/D sets weight · right-click or X flips the handle · hold to slide' : 'Hold F to hurry them along';
  }

  showSlide(director) {
    this.mode(director.yourThrow ? 'slide' : 'watch');
    if (director.yourThrow) this.hint.textContent = 'Let go between the lamps';
  }

  showTravel(director) {
    this.mode(director.yourThrow ? 'sweep' : 'watch');
    const { shot, yourThrow, teams, throwing } = director;
    if (yourThrow) this.say(`${weightName(shot.weight)} weight. Watch the line…`, teams[throwing].css);
    if (yourThrow) this.hint.textContent = 'Hold and scrub to sweep · scrub above or below the stone to bend its line · or hold Space with W/S';
  }

  /** What the skip wants from the brooms, spelled out on the call board. */
  showAdvice({ yourThrow, teams, throwing }, { effort, side }) {
    if (!yourThrow) return;
    const words = effort === 0 ? 'Brooms up, let it curl' : side === 0 ? 'Sweep! Carry it on' : side < 0 ? 'Brush the top edge, bend it up' : 'Brush the low edge, bend it down';
    this.say(words, teams[throwing].css);
  }

  showBrooms(crew, advice) {
    this.wind.style.transform = `scaleX(${crew.wind})`;
    this.wind.classList.toggle('spent', crew.wind < 0.25);
    this.edges.forEach((edge, i) => {
      edge.classList.toggle('lit', crew.effort > 0.1 && crew.side === i - 1);
      edge.classList.toggle('wanted', !!advice && advice.effort > 0 && advice.side === i - 1);
    });
  }

  showVerdict({ verdict, teams, lastShot }) {
    this.say(verdict, teams[lastShot.team].css);
    this.mode('watch');
    this.hint.textContent = 'Click to carry on';
  }

  showTally({ teams }, tally) {
    this.mode('watch');
    if (tally.team === null) this.say('Blank end. The hammer stays where it is.');
    else {
      const team = teams[tally.team];
      const deed = tally.stolen ? 'steal' : 'count';
      this.say(`${team.name} ${deed} ${tally.points}`, team.css);
    }
    this.hint.textContent = 'Click to carry on';
  }

  /** The far house in miniature, for when the camera is up the ice with the stone. */
  drawMap(director, ratio) {
    const { camera, stones, teams, stone, forecast, phase } = director;
    const away = (phase === 'travel' || phase === 'slide') && camera.x < camera.houseX - 1.6;
    this.map.classList.toggle('shown', away && !director.demo);
    if (!away) return;
    const [w, h] = [216, 112];
    if (this.map.width !== w * ratio) {
      this.map.width = w * ratio;
      this.map.height = h * ratio;
    }
    const g = this.map.getContext('2d');
    const s = 25;
    const at = (x, y) => [w - 52 + x * s, h / 2 + y * s];
    g.setTransform(ratio, 0, 0, ratio, 0, 0);
    g.fillStyle = '#dcebf3';
    g.fillRect(0, 0, w, h);
    ['#1a4f8f', '#e6f1f6', '#1b6f70', '#ffffff'].forEach((fill, i) => {
      g.fillStyle = fill;
      g.beginPath();
      g.arc(...at(0, 0), RINGS[3 - i].radius * s, 0, 7);
      g.fill();
    });
    g.fillStyle = '#b3262b';
    g.fillRect(at(SHEET.hogLine, 0)[0] - 1.5, 0, 3, h);
    for (const other of stones) {
      if (!other.inPlay && other !== stone) continue;
      g.fillStyle = '#1a2230';
      g.beginPath();
      g.arc(...at(other.x, other.y), STONE_RADIUS * s + 1.6, 0, 7);
      g.fill();
      g.fillStyle = teams[other.team].css;
      g.beginPath();
      g.arc(...at(other.x, other.y), STONE_RADIUS * s, 0, 7);
      g.fill();
    }
    if (forecast) {
      g.strokeStyle = '#ff7a1a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(...at(Math.min(forecast.x, 2.2), forecast.y), STONE_RADIUS * s + 2.5, 0, 7);
      g.stroke();
    }
  }
}
