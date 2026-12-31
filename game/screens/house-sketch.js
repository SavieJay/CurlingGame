// A house drawn small, with its stones: for the plan cards, the set pieces and the card of the night.

import { HOUSE_RADIUS, RINGS } from '../rules/sheet-lines.js';

const css = (c) => `rgb(${c.map((v) => Math.round(v * 255)).join(' ')})`;
const CLUB = { outer: [0.1, 0.31, 0.56], inner: [0.11, 0.44, 0.44] };

/** stones: [[team, x, y]] or [{ team, x, y, counts }]; up: metres of ice to show in front of the tee. */
export function houseSketch(stones, { colours, rings = CLUB, up = 3.9 }) {
  const wide = up + 2.1;
  const at = (s) => (Array.isArray(s) ? { team: s[0], x: s[1], y: s[2] } : s);
  const fills = ['#ffffff', css(rings.inner), '#e6f1f6', css(rings.outer)];
  const house = [3, 2, 1, 0].map((i) => `<circle r="${RINGS[i].radius}" fill="${fills[i]}"/>`).join('');
  const dots = stones.map(at).map(({ team, x, y, counts }) => `<circle cx="${x}" cy="${y}" r=".215" fill="${colours[team]}" stroke="${counts ? '#fff' : '#17202c'}" stroke-width="${counts ? 0.09 : 0.07}"/>`).join('');
  return `<svg class="house" viewBox="${-up} -2.05 ${wide} 4.1" aria-hidden="true"><rect x="${-up}" y="-2.05" width="${wide}" height="4.1" fill="#dcebf3"/>
    ${house}<path d="M${-up} 0H${HOUSE_RADIUS}M0-2.05V2.05" stroke="#17304a" stroke-width=".03" opacity=".5"/>${dots}</svg>`;
}
