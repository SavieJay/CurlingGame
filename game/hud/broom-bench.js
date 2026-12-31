// While a stone is travelling: which edge is being brushed, which the skip wants, and the two sweepers' wind.

import { $, put } from './elements.js';

export class BroomBench {
  constructor() {
    this.edges = [...document.querySelectorAll('#edges i')];
    this.winds = [...document.querySelectorAll('#winds .wind')].map((el) => ({ name: el.querySelector('span'), bar: el.querySelector('i') }));
  }

  show(crew, advice) {
    this.edges.forEach((edge, i) => {
      edge.classList.toggle('lit', crew.effort > 0.1 && crew.side === i - 1);
      edge.classList.toggle('wanted', !!advice && advice.effort > 0 && advice.side === i - 1);
    });
    this.winds.forEach(({ name, bar }, i) => {
      const c = crew.sweepers[i];
      if (!c) return;
      put(name, c.name);
      bar.style.transform = `scaleX(${c.wind.toFixed(3)})`;
      bar.classList.toggle('spent', c.wind < 0.25);
      bar.classList.toggle('hot', crew.hot);
    });
    $('brooms').classList.toggle('hot', crew.hot);
  }
}
