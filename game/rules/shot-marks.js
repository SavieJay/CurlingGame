// Club marks: every throw is marked nought to four for how near the sheet came to what was called, and the marks
// become each curler's percentage for the night.

export const FULL_MARKS = 4;
const FARTHEST = 1.8; // metres; a stone further out than this from its call is simply wrong

/** How far one sheet of stones is from another, in metres per stone that either throw disturbed. */
export function sheetApart(called, came, before) {
  let apart = 0;
  let disturbed = 0;
  came.forEach((stone, i) => {
    const wanted = called[i];
    const was = before[i];
    if (!wanted) return;
    const still = was && stone.inPlay && wanted.inPlay && Math.hypot(stone.x - was.x, stone.y - was.y) < 0.02 && Math.hypot(wanted.x - was.x, wanted.y - was.y) < 0.02;
    if (still) return;
    disturbed += 1;
    if (stone.inPlay !== wanted.inPlay) apart += FARTHEST * 0.7;
    else if (stone.inPlay) apart += Math.min(FARTHEST, Math.hypot(stone.x - wanted.x, stone.y - wanted.y));
  });
  return disturbed ? apart / disturbed : 0;
}

export function markShot(apart, hogged) {
  if (hogged) return 0;
  return apart < 0.22 ? 4 : apart < 0.45 ? 3 : apart < 0.8 ? 2 : apart < 1.25 ? 1 : 0;
}

/** The night's marks, kept curler by curler for both sides. */
export class ShotBook {
  constructor() {
    this.marks = [0, 1].map(() => Array.from({ length: 4 }, () => []));
    this.best = null;
  }

  record(team, curler, marks, words, end) {
    this.marks[team][curler].push(marks);
    if (team === 0 && marks >= 3 && words && (!this.best || words.weight >= this.best.weight)) this.best = { ...words, end, curler, marks };
  }

  percent(team, curler) {
    return percentOf(this.marks[team][curler]);
  }

  teamPercent(team) {
    return percentOf(this.marks[team].flat());
  }
}

function percentOf(list) {
  return list.length ? Math.round((list.reduce((sum, n) => sum + n, 0) / (list.length * FULL_MARKS)) * 100) : null;
}
