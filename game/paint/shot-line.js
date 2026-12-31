// The skip's read: a dotted line of the shot to come, a ghost of the stone where it will stop, and what it will move.

import { SHEET, STONE_RADIUS } from '../rules/sheet-lines.js';
import { restingLine } from '../physics/delivery-weights.js';

const TAU = Math.PI * 2;

/** path is [x, y, x, y, ...]; reach is how much of it the skip is willing to show. */
export function paintShotLine(g, camera, path, colour, { reach = 1, ghost = true, contact = null } = {}) {
  const last = Math.max(2, Math.floor((path.length / 2) * reach)) * 2;
  let start = 0;
  while (start < last - 2 && !camera.sees(path[start], 0.5)) start += 2;
  g.lineCap = 'round';
  for (const [stroke, wider] of [['rgb(12 24 44 / 0.5)', 3.5], [colour, 0]]) {
    g.strokeStyle = stroke;
    g.lineWidth = Math.max(2.5, camera.scale * 0.045) + wider;
    g.setLineDash([camera.scale * 0.1, camera.scale * 0.13]);
    g.beginPath();
    for (let i = start; i < last; i += 2) g.lineTo(camera.screenX(path[i]), camera.screenY(path[i + 1]));
    g.stroke();
  }
  g.setLineDash([]);
  if (contact) paintGhost(g, camera, contact.x, contact.y, colour, 0.95);
  else if (ghost && reach >= 1) paintGhost(g, camera, path[last - 2], path[last - 1], colour, 0.95);
}

export function paintGhost(g, camera, x, y, colour, alpha) {
  if (x - STONE_RADIUS > SHEET.backLine || Math.abs(y) > SHEET.halfWidth) return;
  g.globalAlpha = alpha;
  g.lineWidth = Math.max(2.5, camera.scale * 0.035);
  ring(g, camera, x, y, STONE_RADIUS + 0.018, 'rgb(12 24 44 / 0.6)');
  ring(g, camera, x, y, STONE_RADIUS, colour);
  g.fillStyle = 'rgb(255 255 255 / 0.3)';
  g.fill();
  g.globalAlpha = 1;
}

function ring(g, camera, x, y, radius, colour) {
  g.strokeStyle = colour;
  g.beginPath();
  g.arc(camera.screenX(x), camera.screenY(y), camera.scale * radius, 0, TAU);
  g.stroke();
}

/** A hit read right through: an arrow from every stone it would move to where that stone would go. */
export function paintContact(g, camera, preview, teams) {
  const { stones, before } = moved(preview);
  stones.forEach((to, i) => {
    const from = before[i];
    const run = Math.hypot(to.x - from.x, to.y - from.y);
    if (run < 0.12) return;
    const way = Math.atan2(to.y - from.y, to.x - from.x);
    const length = Math.min(run, 1.5);
    arrow(g, camera, from.x + Math.cos(way) * 0.2, from.y + Math.sin(way) * 0.2, way, length, teams[from.team].css, !to.inPlay);
  });
}

/** Pairs each stone the read disturbs with where it stood; the thrower's own stone starts from the point of contact. */
function moved({ stones, hit, stood }) {
  const thrown = stones.at(-1);
  return { stones, before: [...stood, { x: hit.x, y: hit.y, team: thrown.team }] };
}

function arrow(g, camera, x, y, way, length, colour, leaves) {
  const s = camera.scale;
  g.save();
  g.translate(camera.screenX(x), camera.screenY(y));
  g.rotate(way);
  const shape = () => {
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo((length - 0.12) * s, 0);
    g.stroke();
    g.beginPath();
    g.moveTo(length * s, 0);
    g.lineTo((length - 0.17) * s, -0.09 * s);
    g.lineTo((length - 0.17) * s, 0.09 * s);
    g.closePath();
    g.fill();
  };
  g.lineCap = 'round';
  g.strokeStyle = g.fillStyle = 'rgb(12 24 44 / 0.7)';
  g.lineWidth = 0.085 * s;
  shape();
  g.strokeStyle = g.fillStyle = leaves ? '#ffffff' : colour;
  g.lineWidth = 0.045 * s;
  shape();
  g.restore();
}

/** The fan of ice the brooms could steer the stone over, from its top edge to its low edge. */
export function paintBroomReach(g, camera, { top, low }) {
  const inView = (path) => {
    const points = [];
    for (let i = 0; i < path.length; i += 2) if (camera.sees(path[i], 0.3)) points.push([camera.screenX(path[i]), camera.screenY(path[i + 1])]);
    return points;
  };
  const [upper, lower] = [inView(top), inView(low)];
  if (upper.length < 2 || lower.length < 2) return;
  g.fillStyle = 'rgb(30 150 205 / 0.2)';
  g.beginPath();
  for (const [x, y] of [...upper, ...lower.reverse()]) g.lineTo(x, y);
  g.fill();
  g.strokeStyle = 'rgb(20 110 165 / 0.6)';
  g.lineWidth = 2;
  for (const edge of [upper, lower]) {
    g.beginPath();
    for (const [x, y] of edge) g.lineTo(x, y);
    g.stroke();
  }
}

/** A brass rule across the sheet where a draw of this weight would die. */
export function paintRestingRule(g, camera, weight) {
  const rest = restingLine(weight);
  if (rest === null) return;
  g.strokeStyle = 'rgb(255 205 110 / 0.9)';
  g.lineWidth = 2.5;
  g.setLineDash([3, 7]);
  g.beginPath();
  g.moveTo(camera.screenX(rest), camera.screenY(-SHEET.halfWidth));
  g.lineTo(camera.screenX(rest), camera.screenY(SHEET.halfWidth));
  g.stroke();
  g.setLineDash([]);
}
