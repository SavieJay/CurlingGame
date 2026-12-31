// Second rink: big arms, no patience. Anything that sits still gets hit.

import { curler } from './four-curlers.js';

export const PEATCUTTERS = {
  id: 'peatcutters',
  name: 'Peatcutters',
  skip: 'Big Tam Orrin',
  line: "If it's in the house, it's in the way.",
  habit: 'Hits everything that sits still.',
  cap: [0.42, 0.24, 0.66],
  css: '#7a4fbd',
  ink: '#f6efff',
  kit: { coat: '#6a43a6', trim: '#e9dcff', hat: '#4d2f80' },
  rings: { outer: [0.5, 0.16, 0.12], inner: [0.12, 0.3, 0.5] },
  taste: { guards: 0.5, hits: 0.4, draws: -0.1, shake: 0.85, lead: 0 },
  ice: { drag: 1.0, curl: 1.0, report: 'Honest ice, five feet of curl' },
  curlers: [curler('Hob', 'hits', 1.25, 0.9), curler('Greer', 'hits', 1.2, 1.0), curler('Dougal', 'guards', 1.3, 0.8), curler('Tam', 'hits', 1.2, 0.8)],
  says: { good: 'HA! Clear the road!', bad: 'Who moved the ice?', heavy: "Now THAT's a stone!", light: 'Throw it, man, throw it!', wreck: 'Crash! Go on, crash!', fine: "I'll be hitting that." },
};
