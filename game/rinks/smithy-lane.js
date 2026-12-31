// Fourth rink: twin skips who freeze close and break it open late.

import { curler } from './four-curlers.js';

export const SMITHY_LANE = {
  id: 'smithy',
  name: 'Smithy Lane',
  skip: 'Con & Corrie Bain',
  line: 'We measure twice and hit once.',
  habit: 'Freezes close, then breaks it open late.',
  cap: [0.2, 0.22, 0.27],
  css: '#4a505c',
  ink: '#f4f1ea',
  kit: { coat: '#363b46', trim: '#d8d3c6', hat: '#1d2128' },
  rings: { outer: [0.62, 0.3, 0.08], inner: [0.14, 0.17, 0.22] },
  taste: { guards: 1.5, hits: 0.12, draws: 0.08, shake: 0.45, lead: 0.6 },
  ice: { drag: 0.94, curl: 0.95, report: 'Keen and quick, throw it soft' },
  curlers: [curler('Rook', 'draws', 1.15, 1.1), curler('Ansel', 'hits', 1.25, 1.1), curler('Con', 'draws', 1.1, 1.0), curler('Corrie', 'last', 1.1, 1.0)],
  says: { good: 'Struck true.', bad: 'Back in the fire with that one.', heavy: 'Too much hammer.', light: 'Not enough heat.', wreck: 'Iron meets iron.', fine: 'Measured. Hm. Close.' },
};
