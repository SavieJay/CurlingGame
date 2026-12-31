// First rink on the ladder: kindly, warm-handed, and not very straight.

import { curler } from './four-curlers.js';

export const KETTLE_ROW = {
  id: 'kettle',
  name: 'Kettle Row',
  skip: 'Mags Dunnet',
  line: 'Tea first, then curling. In that order.',
  habit: 'Draws to the open side and hopes.',
  cap: [0.8, 0.12, 0.15],
  css: '#cf2a30',
  ink: '#fff3ea',
  kit: { coat: '#b3262c', trim: '#ffe7d6', hat: '#8d1b22' },
  rings: { outer: [0.09, 0.31, 0.58], inner: [0.07, 0.43, 0.42] },
  taste: { guards: 0.8, hits: -0.3, draws: 0.25, shake: 1.15, lead: 0.2 },
  ice: { drag: 1.04, curl: 0.85, report: 'Heavy frost, gentle curl' },
  curlers: [curler('Bram', 'guards', 0.9, 0.9), curler('Tilly', 'draws', 0.85, 1.0), curler('Fergus', 'hits', 1.0, 0.8), curler('Mags', 'last', 0.8, 0.8)],
  says: { good: 'Well, would you look at that!', bad: 'Oh, put the kettle on.', heavy: "She's away like a goat!", light: "That'll never get here, pet.", wreck: 'Mind the guard, dear!', fine: "Ooh, that's a bonny line." },
};
