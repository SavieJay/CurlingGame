// Three cards on the ice before each end: what do we want from it?

import { houseSketch } from '../screens/house-sketch.js';
import { $, make } from './elements.js';
import { drawEmbers } from './skip-slate.js';

export class PlanCards {
  constructor() {
    this.root = $('plan-cards');
  }

  connect(onPick) {
    this.root.addEventListener('click', (e) => {
      const card = e.target.closest('[data-plan]');
      if (card) onPick(card.dataset.plan);
    });
  }

  /** The nth card, for the number keys. */
  idAt(index) {
    return this.root.querySelectorAll('[data-plan]')[index]?.dataset.plan;
  }

  deal({ end, ends, team, rival, holdsHammer, plans, rings, embers, theyWant }) {
    const colours = [team.css, rival.css];
    this.root.style.setProperty('--team', team.css);
    this.root.innerHTML = `<header><p>${end > ends ? 'Extra end' : `End ${end} of ${ends}`} · ${holdsHammer ? 'we hold the hammer' : `${rival.name} hold the hammer`}</p>
      <h2>What do we want from it?</h2></header>
      <div class="cards">${plans.map((p, i) => `<button class="card" data-plan="${p.id}">
        ${houseSketch(p.house, { colours, rings })}
        <b>${p.name}</b><span>${p.goal}</span><small>${p.how}</small>
        <footer><kbd>${i + 1}</kbd><em>earns ${'<i class="ember"></i>'.repeat(p.embers)}</em></footer></button>`).join('')}</div>
      <p class="aside">${rival.skip} ${theyWant ? `wants to ${theyWant.toLowerCase()}` : 'is thinking'}. Our brazier: <span class="embers"></span></p>`;
    drawEmbers(this.root.querySelector('.embers'), embers);
    this.root.classList.add('dealt');
  }

  hide() {
    this.root.classList.remove('dealt');
    this.root.replaceChildren(make('span'));
  }
}
