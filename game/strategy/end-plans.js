// What a skip sets out to do with an end. With the hammer you want two or nothing; without it you steal, or you
// make them settle for one. A plan that is kept earns embers for the brazier, and bolder plans earn more.

/** lean: how the plan tips a skip's taste for guards and for hitting. kept(ours, theirs) reads the end's score. */
export const END_PLANS = {
  takeTwo: {
    name: 'Take two', withHammer: true, embers: 1, goal: 'Score two or more',
    how: 'Guards in the corners, middle left open for the last stone.',
    lean: { guards: 1.15, hits: 0 }, kept: (ours) => ours >= 2,
    house: [[0, -0.45, -0.95], [0, 0.3, 0.3], [0, -2.7, 1.15], [1, 0.95, -0.2]],
  },
  bigEnd: {
    name: 'Big end', withHammer: true, embers: 3, goal: 'Score three or more',
    how: 'Leave everything lying. Pile stones up behind cover.',
    lean: { guards: 1.6, hits: -0.25 }, kept: (ours) => ours >= 3,
    house: [[0, -0.5, -0.7], [0, 0.25, 0.25], [0, 0.55, -0.75], [0, -2.7, -1.0], [1, 1.2, 0.7]],
  },
  blankIt: {
    name: 'Blank it', withHammer: true, embers: 1, goal: 'Nobody scores',
    how: 'Hit everything and roll out. Keep the hammer for the next end.',
    lean: { guards: 0.1, hits: 0.35 }, kept: (ours, theirs) => ours === 0 && theirs === 0,
    house: [],
  },
  forceOne: {
    name: 'Force the one', withHammer: false, embers: 1, goal: 'Hold them to one',
    how: 'Sit on the button so their hammer buys only a single.',
    lean: { guards: 0.8, hits: 0.15 }, kept: (ours, theirs) => theirs <= 1,
    house: [[0, 0.35, 0.05], [1, -0.05, 0.05], [0, -0.6, 0.95]],
  },
  steal: {
    name: 'Steal one', withHammer: false, embers: 2, goal: 'Score without the hammer',
    how: 'Guard the middle early, then bury one behind it.',
    lean: { guards: 1.6, hits: -0.1 }, kept: (ours) => ours >= 1,
    house: [[0, 0.1, 0.05], [0, -3.0, -0.05], [1, 0.75, -0.7]],
  },
  raid: {
    name: 'Raid the house', withHammer: false, embers: 3, goal: 'Steal two or more',
    how: 'Freeze on, clog the four-foot and dare them to clear it.',
    lean: { guards: 2.0, hits: -0.3 }, kept: (ours) => ours >= 2,
    house: [[0, 0.15, 0.1], [0, -0.4, -0.35], [0, -3.0, 0.1], [1, 0.45, 0.5]],
  },
};

export const plansFor = (holdsHammer) => Object.entries(END_PLANS).filter(([, p]) => p.withHammer === holdsHammer).map(([id, plan]) => ({ id, ...plan }));

/** Splits an end's score into ours and theirs. */
export function sharesOf(end, team) {
  return { ours: end.team === team ? end.points : 0, theirs: end.team !== null && end.team !== team ? end.points : 0 };
}

export function planKept(plan, end, team) {
  const { ours, theirs } = sharesOf(end, team);
  return END_PLANS[plan].kept(ours, theirs);
}

/** What a rival sets out to do, from the score, the ends left and their own habits. */
export function rivalPlan({ holdsHammer, lead, endsLeft, taste, random }) {
  if (holdsHammer) {
    if (lead <= -3 || (lead <= -2 && endsLeft === 1)) return 'bigEnd';
    if (endsLeft > 1 && lead >= -1 && random() < 0.12 + Math.max(0, taste.hits)) return 'blankIt';
    return 'takeTwo';
  }
  if (lead <= -3 || (lead <= -2 && endsLeft === 1)) return 'raid';
  if (lead < 0 || random() < 0.25 * taste.guards) return 'steal';
  return 'forceOne';
}

/** How the plan stands if the end stopped this minute. */
export function planStanding(plan, end, team) {
  const { ours, theirs } = sharesOf(end, team);
  const words = ours ? `We lie ${ours}` : theirs ? `They lie ${theirs}` : 'House empty';
  return { kept: END_PLANS[plan].kept(ours, theirs), words };
}
