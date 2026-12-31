// Third rink: patient builders of guards, on ice that swings.

import { curler } from './four-curlers.js';

export const HERONRY = {
  id: 'heronry',
  name: 'The Heronry',
  skip: 'Isbel Wray',
  line: 'Patience. The loch does half the work.',
  habit: 'Stacks guards and creeps in behind them.',
  cap: [0.08, 0.5, 0.31],
  css: '#1f9a62',
  ink: '#effff6',
  kit: { coat: '#1b7a50', trim: '#dcffe9', hat: '#125238' },
  rings: { outer: [0.32, 0.2, 0.5], inner: [0.78, 0.42, 0.12] },
  taste: { guards: 2.1, hits: -0.2, draws: 0.2, shake: 0.62, lead: 0.95 },
  ice: { drag: 0.98, curl: 1.18, report: 'Swinging ice, watch the last ten feet' },
  curlers: [curler('Wick', 'guards', 0.95, 1.2), curler('Maren', 'guards', 1.0, 1.1), curler('Coll', 'draws', 1.0, 1.0), curler('Isbel', 'draws', 0.9, 1.0)],
  says: { good: 'The heron waits, then strikes.', bad: 'The loch is teaching me something.', heavy: 'So much hurry.', light: 'It wanted another breath.', wreck: 'My guard is still awake.', fine: 'Lovely. I shall come around it.' },
};
