// Shows what the brooms are worth: the line the stone would have kept, and how far they have bent it.

import { paintLabel } from './label.js';
import { paintShotLine } from './shot-line.js';

const INK = 'rgb(14 34 70 / 0.82)';

/** The unswept line, dotted dark on the ice, ending in a crossed ghost where that stone would have finished. */
export function paintLeftAlone(g, camera, line) {
  const { path } = line;
  const end = path.length - 2;
  const s = camera.scale;
  g.strokeStyle = INK;
  g.lineWidth = Math.max(2, s * 0.032);
  g.lineCap = 'round';
  g.setLineDash([s * 0.012, s * 0.1]);
  g.beginPath();
  for (let i = 0; i <= end; i += 2) if (camera.sees(path[i])) g.lineTo(camera.screenX(path[i]), camera.screenY(path[i + 1]));
  g.stroke();
  const [x, y] = [camera.screenX(path[end]), camera.screenY(path[end + 1])];
  g.setLineDash([s * 0.06, s * 0.07]);
  g.beginPath();
  g.arc(x, y, s * 0.165, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.beginPath();
  for (const k of [-1, 1]) {
    g.moveTo(x - s * 0.06, y - k * s * 0.06);
    g.lineTo(x + s * 0.06, y + k * s * 0.06);
  }
  g.stroke();
}

/** A brass bracket from the old line to the stone, with the bend written on it, and the fate it has been saved from. */
export function paintBend(g, camera, line) {
  const s = camera.scale;
  const end = line.path.length - 2;
  const [ex, ey] = [line.path[end], line.path[end + 1]];
  const above = line.bent < 0 ? 1 : -1;
  const words = line.fate ? `left alone: ${line.fate}` : 'left alone';
  if (camera.sees(ex, 0)) paintLabel(g, camera.screenX(ex - 0.62), camera.screenY(ey + above * 0.34), words, { size: s * 0.15, ink: '#ffffff', back: INK });
  if (!line.gap || Math.abs(line.bent) < 0.07) return;
  const x = camera.screenX(line.gap.x);
  const [from, to] = [camera.screenY(line.gap.from), camera.screenY(line.gap.to)];
  g.lineCap = 'round';
  for (const [colour, width] of [['rgb(20 16 12 / 0.85)', 0.06], ['#ffd27a', 0.032]]) {
    g.strokeStyle = colour;
    g.lineWidth = s * width;
    g.beginPath();
    for (const y of [from, to]) {
      g.moveTo(x - s * 0.08, y);
      g.lineTo(x + s * 0.08, y);
    }
    g.moveTo(x, from);
    g.lineTo(x, to);
    g.stroke();
  }
  if (Math.abs(line.bent) > 0.2) paintLabel(g, x - s * 0.5, (from + to) / 2, `bent ${Math.abs(line.bent).toFixed(2)} m`, { size: s * 0.15, ink: '#2a1a04', back: '#ffd27a' });
}

/** While aiming at a guard: the way round it that the brooms could find, and where that would finish. */
export function paintSweptRead(g, camera, { path, rest }) {
  paintShotLine(g, camera, path, '#4fd0f5');
  paintLabel(g, camera.screenX(rest.x), camera.screenY(rest.y) + camera.scale * 0.33, 'if we sweep it', { size: camera.scale * 0.14, ink: '#06222e', back: '#7fe0fb' });
}
