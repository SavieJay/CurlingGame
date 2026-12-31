// Fifth and last rink: Dame Hester Vane, unbeaten under these lamps since they were candles.

import { curler } from './four-curlers.js';

export const LAST_FERRY = {
  id: 'ferry',
  name: 'Last Ferry',
  skip: 'Dame Hester Vane',
  line: 'I have not lost under these lamps since they were candles.',
  habit: 'Reads the worn ice better than anyone.',
  cap: [0.86, 0.3, 0.52],
  css: '#d44c84',
  ink: '#fff3ea',
  kit: { coat: '#a8336a', trim: '#ffe3ee', hat: '#5e1a3c' },
  rings: { outer: [0.05, 0.12, 0.26], inner: [0.72, 0.18, 0.36] },
  taste: { guards: 1.7, hits: 0.08, draws: 0.1, shake: 0.26, lead: 0.7 },
  ice: { drag: 0.92, curl: 1.12, report: 'Black ice under the frost: fast and bending' },
  curlers: [curler('Silas', 'guards', 1.1, 1.3), curler('Oona', 'draws', 1.15, 1.2), curler('Jory', 'hits', 1.2, 1.2), curler('Hester', 'last', 1.0, 1.1)],
  says: { good: 'Naturally.', bad: 'I shall allow you that one.', heavy: 'Eager, are we?', light: 'It has fallen asleep.', wreck: 'I left that guard for you.', fine: 'Who taught you that?' },
};
