// The rinks who turn up at the loch: their colours, their skip's habits, and the ice they like to play on.
// taste.guards: how much they trust a guard; hits / draws: a lean towards either; shake: how unsteady the hand is;
// lead: how often they open an end with a guard.

const kit = (coat, trim, hat) => ({ coat, trim, hat });

export const HOME = {
  id: 'lamplighters',
  name: 'Lamplighters',
  skip: 'You',
  cap: [0.97, 0.67, 0.07],
  css: '#f3a81b',
  ink: '#2a1a04',
  kit: kit('#e09a16', '#fff1cc', '#c97c0c'),
  taste: { guards: 1.3, hits: 0, draws: 0.05, shake: 0.35, lead: 0.4 },
};

export const RIVALS = [
  {
    id: 'kettle',
    name: 'Kettle Row',
    skip: 'Mags Dunnet',
    line: 'Tea first, then curling. In that order.',
    habit: 'Draws to the open side and hopes.',
    cap: [0.8, 0.12, 0.15],
    css: '#cf2a30',
    ink: '#fff3ea',
    kit: kit('#b3262c', '#ffe7d6', '#8d1b22'),
    taste: { guards: 0.8, hits: -0.3, draws: 0.25, shake: 1.15, lead: 0.2 },
    ice: { drag: 1.04, curl: 0.85, report: 'Heavy frost, gentle curl' },
  },
  {
    id: 'peatcutters',
    name: 'Peatcutters',
    skip: 'Big Tam Orrin',
    line: "If it's in the house, it's in the way.",
    habit: 'Hits everything that sits still.',
    cap: [0.33, 0.2, 0.5],
    css: '#6b46a3',
    ink: '#f6efff',
    kit: kit('#59388c', '#e9dcff', '#43286e'),
    taste: { guards: 0.5, hits: 0.4, draws: -0.1, shake: 0.85, lead: 0 },
    ice: { drag: 1.0, curl: 1.0, report: 'Honest ice, five feet of curl' },
  },
  {
    id: 'heronry',
    name: 'The Heronry',
    skip: 'Isbel Wray',
    line: 'Patience. The loch does half the work.',
    habit: 'Stacks guards and creeps in behind them.',
    cap: [0.08, 0.42, 0.26],
    css: '#1f8a58',
    ink: '#effff6',
    kit: kit('#1b6f49', '#dcffe9', '#125238'),
    taste: { guards: 2.1, hits: -0.2, draws: 0.2, shake: 0.62, lead: 0.95 },
    ice: { drag: 0.98, curl: 1.18, report: 'Swinging ice, watch the last ten feet' },
  },
  {
    id: 'smithy',
    name: 'Smithy Lane',
    skip: 'Con & Corrie Bain',
    line: 'We measure twice and hit once.',
    habit: 'Freezes close, then breaks it open late.',
    cap: [0.12, 0.13, 0.16],
    css: '#3a3f49',
    ink: '#f4f1ea',
    kit: kit('#2b2f38', '#d8d3c6', '#171a20'),
    taste: { guards: 1.5, hits: 0.12, draws: 0.08, shake: 0.45, lead: 0.6 },
    ice: { drag: 0.94, curl: 0.95, report: 'Keen and quick, throw it soft' },
  },
  {
    id: 'ferry',
    name: 'Last Ferry',
    skip: 'Dame Hester Vane',
    line: 'I have not lost under these lamps since they were candles.',
    habit: 'Reads the worn ice better than anyone.',
    cap: [0.86, 0.3, 0.52],
    css: '#d44c84',
    ink: '#fff3ea',
    kit: kit('#a8336a', '#ffe3ee', '#5e1a3c'),
    taste: { guards: 1.7, hits: 0.08, draws: 0.1, shake: 0.26, lead: 0.7 },
    ice: { drag: 0.92, curl: 1.12, report: 'Black ice under the frost: fast and bending' },
  },
];

export const rivalById = (id) => RIVALS.find((r) => r.id === id) ?? RIVALS[0];
