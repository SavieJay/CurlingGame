// The release gate: let go as the stone slides between the two lamps. A steadier hand hangs them further apart.

import { SHEET } from '../rules/sheet-lines.js';
import { slideX } from '../play/slide-phase.js';
import { smooth } from '../helpers/easing.js';

export function paintLetGoGate(g, camera, [from, to], stone) {
  const [left, right] = [slideX(from), slideX(to)];
  const middle = (left + right) / 2;
  const near = smooth(1.8, 0.2, Math.abs(stone.x - middle));
  const [top, tall] = [camera.screenY(-SHEET.halfWidth), camera.scale * SHEET.halfWidth * 2];
  g.fillStyle = `rgb(255 196 92 / ${0.22 + near * 0.4})`;
  g.fillRect(camera.screenX(left), top, (right - left) * camera.scale, tall);
  g.fillStyle = '#ffd27a';
  for (const edge of [left, right]) g.fillRect(camera.screenX(edge) - 2, top, 4, tall);
  g.font = `${camera.scale * 0.28}px "Alfa Slab One", serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  g.lineWidth = 7;
  g.strokeStyle = '#1a1410';
  g.strokeText('LET GO', camera.screenX(middle), camera.screenY(-1.5));
  g.fillStyle = '#ffe3a1';
  g.fillText('LET GO', camera.screenX(middle), camera.screenY(-1.5));
}
