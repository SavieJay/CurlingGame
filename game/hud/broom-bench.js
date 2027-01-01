// Which edge of the stone is being brushed, and which one the skip is calling for.

import { $ } from './elements.js';

export class BroomBench {
  constructor() {
    this.edges = [...document.querySelectorAll('#edges i')];
  }

  show(crew, advice) {
    this.edges.forEach((edge, i) => {
      edge.classList.toggle('lit', crew.effort > 0.1 && crew.side === i - 1);
      edge.classList.toggle('wanted', !!advice && advice.effort > 0 && advice.side === i - 1);
    });
    $('brooms').classList.toggle('hot', crew.hot);
  }
}
