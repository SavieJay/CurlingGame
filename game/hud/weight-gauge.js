// The weight gauge and the handle: set by pointer here, or by wheel and keys through the director.

import { WEIGHTS, weightName } from '../physics/delivery-weights.js';
import { $, make } from './elements.js';

export class WeightGauge {
  constructor() {
    this.gauge = $('gauge');
    this.needle = $('needle');
    this.handle = $('handle');
    this.zones = WEIGHTS.map(({ name, from, to }) => {
      const zone = make('span', '', name);
      zone.dataset.kind = from < 70 ? 'draw' : 'hit';
      zone.style.flexGrow = to - from;
      return zone;
    });
    $('zones').append(...this.zones);
  }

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

  show(weight) {
    const name = weightName(weight);
    this.needle.style.left = `${weight}%`;
    $('weight-name').textContent = `${name} weight`;
    $('weight-kind').textContent = weight <= 32 ? 'stops short of the house' : weight <= 70 ? 'stops on the brass line' : 'runs through: a hit';
    this.zones.forEach((z, i) => z.classList.toggle('lit', WEIGHTS[i].name === name));
  }

  turn(handle) {
    this.handle.dataset.turn = handle > 0 ? 'in' : 'out';
    $('handle-name').textContent = handle > 0 ? 'In-turn' : 'Out-turn';
    $('handle-way').textContent = handle > 0 ? 'curls down' : 'curls up';
  }
}
