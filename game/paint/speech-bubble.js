// What the other skip calls out from behind the house, in a bubble with their colours on it.

import { WATCHING_FROM } from './curlers-on-ice.js';

export function paintSpeech(g, camera, { words, age, life }, team) {
  const s = camera.scale;
  const pop = Math.min(1, age / 0.14);
  const size = s * 0.165;
  g.save();
  g.globalAlpha = Math.min(1, (life - age) * 3);
  const clearOfTheBoards = camera.top + s * 0.45;
  g.translate(camera.screenX(WATCHING_FROM.x) - s * 0.3, Math.max(clearOfTheBoards, camera.screenY(WATCHING_FROM.y) - s * 0.06));
  g.scale(0.7 + 0.3 * pop, 0.7 + 0.3 * pop);
  g.font = `700 ${size}px "Zilla Slab", serif`;
  const wide = g.measureText(words).width + size * 1.3;
  const tall = size * 1.85;
  const shape = (grow) => {
    g.beginPath();
    g.roundRect(-wide - grow - s * 0.1, -tall / 2 - grow, wide + grow * 2, tall + grow * 2, size * 0.5);
    g.fill();
    g.beginPath();
    g.moveTo(-s * 0.12, -size * 0.4 - grow);
    g.lineTo(s * 0.06 + grow, size * 0.1);
    g.lineTo(-s * 0.12, size * 0.5 + grow);
    g.fill();
  };
  g.fillStyle = team.css;
  shape(s * 0.028);
  g.fillStyle = '#fffaf0';
  shape(0);
  g.fillStyle = '#1d1712';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(words, -wide / 2 - s * 0.1, size * 0.06);
  g.restore();
}
