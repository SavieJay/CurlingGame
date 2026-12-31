// The home rink: they light the loch, then they curl on it.

import { curler } from './four-curlers.js';

export const LAMPLIGHTERS = {
  id: 'lamplighters',
  name: 'Lamplighters',
  skip: 'You',
  cap: [0.97, 0.67, 0.07],
  css: '#f3a81b',
  ink: '#2a1a04',
  kit: { coat: '#e09a16', trim: '#fff1cc', hat: '#c97c0c' },
  taste: { guards: 1.3, hits: 0, draws: 0.05, shake: 0.35, lead: 0.4 },
  curlers: [
    curler('Nell', 'guards', 1.0, 1.35, 'Could sweep to the far shore and back'),
    curler('Odd', 'hits', 1.25, 0.95, 'Arms like oars'),
    curler('Pip', 'draws', 0.95, 1.05, 'Reads frost like print'),
    curler('You', 'last', 0.85, 0.9, 'Never hurries a last stone'),
  ],
};
