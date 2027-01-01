// The card of the night: how every house was left, what each end was worth, whose plans were kept and how we threw.

import { END_PLANS } from '../strategy/end-plans.js';
import { LANTERNS_A_RINK } from '../bonspiel/lantern-bonspiel.js';
import { houseSketch } from './house-sketch.js';
import { hammerPicture } from '../hud/elements.js';

export function nightCardBoard({ teams, match, winner, book, fours, planLog, kind, wonNight, lanterns, isHome }) {
  const won = teams[winner];
  const colours = teams.map((t) => t.css);
  const line = wonNight ? 'Five rinks, one night. The brass lantern is yours.' : winner === 0 || !isHome ? 'Hands are shaken. The kettle is passed.' : `“${won.line}”`;
  const next = kind === 'ladder' ? '<button class="big" data-do="ladder">To the map</button>' : '<button class="big" data-do="restart">Play again</button>';
  return `<section class="board card-of-night" style="--team:${won.css};--ink:${won.ink}">
    <header>${[0, 1].map((i) => `<p class="club-total ${i === winner ? 'won' : ''}" style="--team:${teams[i].css};--ink:${teams[i].ink}"><b>${match.total(i)}</b><span>${teams[i].name}${i === winner ? ' win' : ''}</span></p>`).join('')}</header>
    <div class="reckoned"><div class="ends" style="--across:${Math.ceil(match.houses.length / 2)}">${match.houses.map((stones, i) => endCard({ stones, i, match, teams, colours, plan: planLog[i]?.[0] })).join('')}</div>
    <div class="reckoning">
      <div><h3>How we threw</h3>${fours[0].map((c, i) => bar(c.name, c.role, book.percent(0, i))).join('')}</div>
      <div class="deeds"><h3>What we made of it</h3>${deeds({ match, book, planLog, fours, teams, lanterns, kind })}<p class="line">${line}</p></div>
    </div></div>
    <footer><button data-do="leave">Leave the sheet</button>${next}</footer>
  </section>`;
}

function endCard({ stones, i, match, teams, colours, plan }) {
  const side = match.scores[0][i] ? 0 : match.scores[1][i] ? 1 : null;
  const points = side === null ? 0 : match.scores[side][i];
  const steal = side !== null && match.hammerLog[i] !== side;
  return `<figure style="--team:${side === null ? '#8a93a0' : colours[side]}">
    ${houseSketch(stones, { colours, rings: teams[1].rings, up: 4.25 })}
    <figcaption><strong>${points}</strong><b>${i + 1}. ${side === null ? 'Blank' : `${teams[side].name.split(' ').at(-1)}${steal ? ' steal' : ''}`}</b>
    <small class="${plan?.kept ? 'kept' : ''}">${plan ? `${END_PLANS[plan.plan].name}: ${plan.kept ? 'kept' : 'missed'}` : ''}</small></figcaption>
    ${match.hammerLog[i] === 0 ? hammerPicture('small-hammer').outerHTML : ''}</figure>`;
}

const bar = (name, role, percent) => `<p class="mark"><b>${name}</b><span>${role}</span><i><i style="width:${percent ?? 0}%"></i></i><em>${percent === null ? '–' : `${percent}%`}</em></p>`;

function deeds({ match, book, planLog, fours, teams, lanterns, kind }) {
  const mine = planLog.map((end) => end?.[0]).filter(Boolean);
  const steals = match.scores[0].filter((n, i) => n > 0 && match.hammerLog[i] === 1).length;
  const rows = [
    ['Plans kept', `${mine.filter((p) => p.kept).length} of ${mine.length}`],
    ['Ends stolen', String(steals)],
    ['Marks for the rink', `${book.teamPercent(0) ?? 0}% to ${teams[1].name}’s ${book.teamPercent(1) ?? 0}%`],
    ['Stone of the night', book.best ? `${fours[0][book.best.curler].name}, end ${book.best.end}: ${book.best.text}` : 'None worth the name'],
  ];
  if (kind === 'ladder') rows.unshift(['Lanterns lit', `<span class="lanterns">${Array.from({ length: LANTERNS_A_RINK }, (_, n) => `<i class="${n < lanterns ? 'lit' : ''}"></i>`).join('')}</span>`]);
  return `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
}
