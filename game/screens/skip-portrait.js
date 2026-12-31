// A skip as the loch sees them, from straight above, for the map and the boards.

import { drawOnlooker } from '../paint/curlers-from-above.js';

const drawn = new Map();

export function skipPortrait(rink) {
  if (!drawn.has(rink.id)) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 220;
    const g = canvas.getContext('2d');
    g.translate(110, 118);
    g.scale(285, 285);
    g.rotate(Math.PI / 2);
    drawOnlooker(g, { ...rink.kit, mug: rink.id === 'kettle' }, rink.id === 'peatcutters' ? 1 : 0, 0);
    drawn.set(rink.id, canvas.toDataURL());
  }
  return `<img class="portrait" src="${drawn.get(rink.id)}" alt="">`;
}
