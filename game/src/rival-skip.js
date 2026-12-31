// The rival skip. It lists the shots a curler would think of, plays each one out on the real ice, plays the
// promising ones again with an unsteady hand, and calls the one that leaves the best sheet behind.

import { SHEET, STONE_RADIUS, HOUSE_RADIUS, distanceToTee } from './sheet.js';
import { guardsProtectedUntil, breaksGuardRule, inTheHouse, isHogged, otherTeam, scoreEnd } from './curling-rules.js';
import { aimAtStone, aimToRest, aimThrough, playOn, playOut } from './shot-solver.js';
import { bellCurve } from './random.js';

const HANDLES = [1, -1];

/** Every shot worth a thought on this board, as { call, shot }. */
export function* candidateShots(board, team, ice) {
  const live = board.filter((s) => s.inPlay);
  const mine = live.filter((s) => s.team === team);
  const theirs = live.filter((s) => s.team !== team);
  const guards = live.filter((s) => s.x < -HOUSE_RADIUS && s.x > SHEET.hogLine);
  for (const handle of HANDLES) {
    yield { call: 'Draw to the button', shot: aimToRest(0, 0, handle, ice) };
    yield { call: 'Draw the four-foot', shot: aimToRest(-0.5, handle * 0.3, handle, ice) };
    yield { call: 'Draw the wing', shot: aimToRest(-0.2, handle * 1.1, handle, ice) };
    yield { call: 'Centre guard', shot: aimToRest(-3.1, 0, handle, ice) };
    yield { call: 'Corner guard', shot: aimToRest(-2.9, handle * 1.15, handle, ice) };
    for (const g of guards.slice(0, 4)) {
      yield { call: 'Come around the guard', shot: aimToRest(-0.35, g.y * 0.85, handle, ice) };
      yield { call: 'Bury it behind the guard', shot: aimToRest(0.45, g.y * 0.7, handle, ice) };
    }
    for (const s of mine.filter(inTheHouse).slice(0, 3)) {
      yield { call: 'Guard our shot stone', shot: aimToRest(Math.min(-2.3, s.x - 1.9), s.y * 0.92, handle, ice) };
    }
    for (const s of theirs) {
      if (s.x < -HOUSE_RADIUS - 0.4) {
        yield { call: 'Peel the guard', shot: aimAtStone(s, handle * 0.5, 96, handle, ice) };
        continue;
      }
      yield { call: 'Freeze to it', shot: aimToRest(s.x - STONE_RADIUS * 2.04, s.y, handle, ice) };
      yield { call: 'Take-out', shot: aimAtStone(s, 0, 88, handle, ice) };
      yield { call: 'Hit and stay', shot: aimAtStone(s, 0, 78, handle, ice) };
      yield { call: 'Hit and roll in', shot: aimAtStone(s, s.y > 0 ? -0.7 : 0.7, 84, handle, ice) };
      yield { call: 'Hit and roll out', shot: aimAtStone(s, s.y > 0 ? 0.8 : -0.8, 86, handle, ice) };
    }
    for (const s of mine) {
      if (s.x < -0.6) yield { call: 'Raise it in', shot: aimAtStone(s, 0, 66, handle, ice) };
    }
  }
  yield { call: 'Through the house', shot: aimThrough(0, 1.9, 99, 1, ice) };
}

/** What a resting board is worth to `team`, given how much of the end is left and who has the hammer. */
export function judgeBoard(stones, team, view) {
  const end = scoreEnd(stones);
  const lying = end.team === null ? 0 : end.team === team ? end.points : -end.points;
  const holdsHammer = view.hammer === team;
  if (view.left === 0) {
    if (lying === 0) return holdsHammer ? 0.35 : -0.35;
    return lying - Math.sign(lying) * 0.55 + (lying === 1 && holdsHammer ? -0.1 : 0);
  }
  const ripeness = 1 - view.left / view.stonesThisEnd;
  let worth = lying * (0.15 + 0.7 * ripeness);
  const shotStone = end.counting[0];
  for (const s of stones) {
    if (!s.inPlay) continue;
    const side = s.team === team ? 1 : -1;
    if (inTheHouse(s)) {
      // A stone in the open is only on loan while the other side has shots left; one under cover is money in hand.
      const kept = isCovered(s, stones) ? 1 + 0.35 * view.taste.guards : 0.55 + 0.45 * ripeness;
      worth += side * kept * (0.16 + 0.38 * (1 - distanceToTee(s) / 2));
      // Behind the tee a stone is a backstop for the other side.
      if (s.x > 0.7) worth -= side * 0.1;
    } else if (s.x > SHEET.hogLine) {
      const centre = Math.abs(s.y) < 0.55;
      const wanted = centre ? !holdsHammer : holdsHammer;
      worth += (wanted ? 0.34 : -0.2) * view.taste.guards * (1 - ripeness * 0.8);
      if (shotStone && Math.abs(s.y - shotStone.y) < 0.24) worth += (shotStone.team === team ? 0.22 : -0.24) * view.taste.guards;
    }
  }
  return worth;
}

function isCovered(stone, stones) {
  return stones.some((g) => g.inPlay && g !== stone && g.x < stone.x - 0.8 && Math.abs(g.y - stone.y * 0.9) < 0.26);
}

/** Thinks a slice at a time: iterate it across frames, and its return value is the shot it calls. */
export function* chooseShot(match, team, ice, temperament, random) {
  const board = match.stones.filter((s) => s.inPlay);
  const view = {
    hammer: match.hammer,
    left: match.stonesThisEnd - match.thrown - 1,
    stonesThisEnd: match.stonesThisEnd,
    taste: temperament,
  };
  const protectedYet = match.thrown < guardsProtectedUntil(match.stonesPerSide);
  const outcome = (shot, slip) => {
    const { stones, thrown } = playOut(board, shot, ice, { slip, team });
    if (isHogged(thrown)) thrown.inPlay = false;
    if (protectedYet && breaksGuardRule(board, stones, team, match.thrown, match.stonesPerSide)) return -3;
    return judgeBoard(stones, team, view);
  };
  const opening = openingGuard(match, team, ice, temperament, random);
  if (opening) return opening;
  const ideas = [];
  for (const idea of candidateShots(board, team, ice)) {
    ideas.push({ ...idea, worth: outcome(idea.shot) + leaning(idea, temperament) });
    yield;
  }
  ideas.sort((a, b) => b.worth - a.worth);
  let best = null;
  for (const idea of shortList(ideas)) {
    let sum = idea.worth;
    for (let i = 0; i < 4; i++) {
      sum += outcome(idea.shot, unsteady(temperament, random));
      yield;
    }
    let worth = sum / 5;
    if (view.left > 0) {
      const reply = yield* bestReply(playOut(board, idea.shot, ice, { team }).stones, otherTeam(team), ice, view);
      worth = worth * 0.45 - reply * 0.55 + leaning(idea, temperament);
    }
    if (!best || worth > best.worth) best = { ...idea, worth };
  }
  return best;
}

/**
 * A skip who trusts guards opens the end with one: up the middle without the hammer, to block the way in, or out in
 * the corner with it, to keep the middle clear for the last stone.
 */
function openingGuard(match, team, ice, temperament, random) {
  if (match.thrown > 1 || random() >= temperament.lead) return null;
  const handle = random() < 0.5 ? 1 : -1;
  if (team !== match.hammer) return { call: 'Centre guard', shot: aimToRest(-2.9 - random() * 0.8, (random() - 0.5) * 0.3, handle, ice) };
  if (scoreEnd(match.stones).team !== null) return null;
  return { call: 'Corner guard', shot: aimToRest(-2.8 - random() * 0.5, handle * (1.0 + random() * 0.25), handle, ice) };
}

/** A skip's habits tip close decisions, though nobody throws a stone away out of habit. */
function leaning({ call, shot }, temperament) {
  if (call === 'Through the house') return 0;
  return shot.weight > 70 ? temperament.hits : temperament.draws;
}

/** The best few ideas, but never all of one kind: the best guard, draw and hit always get a second look. */
function shortList(ideas) {
  const list = ideas.slice(0, 7);
  const kinds = [(w) => w <= 32, (w) => w > 32 && w <= 70, (w) => w > 70];
  for (const kind of kinds) {
    const found = ideas.find((i) => kind(i.shot.weight));
    if (found && !list.includes(found)) list.push(found);
  }
  return list;
}

/** The most the other skip can make of the board we would leave, had they a steady hand. */
function* bestReply(board, team, ice, view) {
  let most = -Infinity;
  const after = { ...view, left: view.left - 1 };
  for (const { call, shot } of candidateShots(board, team, ice)) {
    if (call === 'Draw the wing' || call === 'Corner guard' || call === 'Hit and roll out') continue;
    const { stones, thrown } = playOut(board, shot, ice, { team });
    if (isHogged(thrown)) thrown.inPlay = false;
    const worth = judgeBoard(stones, team, after);
    if (worth > most) most = worth;
    yield;
  }
  return most;
}

export function unsteady(temperament, random) {
  return { weight: bellCurve(random) * temperament.shake, line: bellCurve(random) * temperament.shake };
}

const SWEEP_CHOICES = [
  { effort: 0, side: 0 },
  { effort: 1, side: 0 },
  { effort: 1, side: -1 },
  { effort: 1, side: 1 },
];

/** Compares leaving the stone alone with each way of brushing it, against where the shot was meant to finish. */
export function adviseSweep(stones, thrownIndex, plan, ice, current = null) {
  let best = SWEEP_CHOICES[0];
  let least = Infinity;
  for (const choice of SWEEP_CHOICES) {
    const { thrown, firstHit } = playOn(stones, thrownIndex, ice, choice);
    let miss;
    if (plan.hit) {
      miss = firstHit ? Math.abs(firstHit.y - plan.hit.y) + (firstHit.stone.number === plan.hit.stone.number && firstHit.stone.team === plan.hit.stone.team ? 0 : 1) : 2;
    } else {
      miss = Math.hypot(thrown.x - plan.rest.x, thrown.y - plan.rest.y) + (thrown.inPlay ? 0 : 1.5);
    }
    miss += choice.effort * 0.05 + (choice.side !== 0 ? 0.02 : 0);
    // A skip who changes the call every second is no help to anyone.
    if (current && current.effort === choice.effort && current.side === choice.side) miss -= 0.09;
    if (miss < least) {
      least = miss;
      best = choice;
    }
  }
  return best;
}

export const opponentOf = otherTeam;
