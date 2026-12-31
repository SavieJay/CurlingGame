// The end's reckoning on the ice: the measure swings from the tee, and every stone that counts gets a numbered tag.

import { distanceToTee, HOUSE_RADIUS, STONE_RADIUS } from '../rules/sheet-lines.js';
import { bestAgainst } from '../rules/scoring.js';
import { smooth } from '../helpers/easing.js';

/** The circle inside which every stone belongs to the side that is counting. */
export function paintMeasure(g, camera, { tally, stones, clock }) {
  if (tally.team === null) return;
  const rival = bestAgainst(tally.team, stones);
  const reach = rival ? distanceToTee(rival) - STONE_RADIUS : HOUSE_RADIUS;
  const sweep = -Math.PI / 2 + smooth(0, 0.9, clock) * Math.PI * 2;
  const [cx, cy, r] = [camera.screenX(0), camera.screenY(0), reach * camera.scale];
  g.fillStyle = 'rgb(255 214 130 / 0.3)';
  g.beginPath();
  g.moveTo(cx, cy);
  g.arc(cx, cy, r, -Math.PI / 2, sweep);
  g.fill();
  g.strokeStyle = '#ffd27a';
  g.lineWidth = 4;
  g.beginPath();
  g.arc(cx, cy, r, -Math.PI / 2, sweep);
  g.stroke();
}

export function paintCounts(g, camera, tally) {
  const size = camera.scale * 0.21;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const disc = (x, y, r, fill) => {
    g.fillStyle = fill;
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
  };
  tally.counting.slice(0, tally.shown).forEach((stone, i) => {
    const [x, y] = [camera.screenX(stone.x), camera.screenY(stone.y)];
    g.strokeStyle = '#ffd27a';
    g.lineWidth = 5;
    g.beginPath();
    g.arc(x, y, camera.scale * (STONE_RADIUS + 0.035), 0, 7);
    g.stroke();
    const above = y - camera.scale * 0.37;
    disc(x, above, size, '#1a1410');
    disc(x, above, size * 0.86, '#fff1cc');
    g.fillStyle = '#1a1410';
    g.font = `${size * 1.25}px "Alfa Slab One", serif`;
    g.fillText(String(i + 1), x, above + size * 0.06);
  });
}
