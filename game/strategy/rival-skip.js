// The rival skip: plays every candidate shot out on the real ice, plays the promising ones again with an unsteady
// hand, weighs the best answer to each, and calls the one that leaves the best sheet behind.

import { isHogged } from '../rules/sheet-lines.js';
import { otherTeam } from '../rules/hammer.js';
import { scoreEnd } from '../rules/scoring.js';
import { breaksGuardRule, guardsProtectedUntil } from '../rules/free-guard-zone.js';
import { candidateShots } from './candidate-shots.js';
import { judgeBoard } from './board-judgement.js';
import { aimToRest, playOut } from './shot-solver.js';
import { END_PLANS } from './end-plans.js';
import { bellCurve } from '../helpers/seeded-random.js';

export function viewOf(match, taste, plan) {
  const lean = plan ? END_PLANS[plan].lean : { guards: 1, hits: 0 };
  return {
    hammer: match.hammer,
    left: match.stonesThisEnd - match.thrown - 1,
    stonesThisEnd: match.stonesThisEnd,
    taste: { ...taste, guards: taste.guards * lean.guards, hits: taste.hits + lean.hits * 0.5 },
    plan,
  };
}

/** Thinks a slice at a time: iterate it across frames, and its return value is { call, shot, worth }. */
export function* chooseShot(match, team, ice, taste, random, plan = null) {
  const board = match.stones.filter((s) => s.inPlay);
  const view = viewOf(match, taste, plan);
  const opening = openingGuard(match, team, ice, view.taste, random);
  if (opening) return opening;
  const protectedYet = match.thrown < guardsProtectedUntil(match.stonesPerSide);
  const outcome = (shot, slip) => {
    const { stones, thrown } = playOut(board, shot, ice, { slip, team });
    if (isHogged(thrown)) thrown.inPlay = false;
    if (protectedYet && breaksGuardRule(board, stones, team, match.thrown, match.stonesPerSide)) return -3;
    return judgeBoard(stones, team, view);
  };
  const ideas = [];
  for (const idea of candidateShots(board, team, ice)) {
    ideas.push({ ...idea, worth: outcome(idea.shot) + leaning(idea, view.taste) });
    yield;
  }
  ideas.sort((a, b) => b.worth - a.worth);
  let best = null;
  for (const idea of shortList(ideas)) {
    let sum = idea.worth;
    for (let i = 0; i < 4; i++) {
      sum += outcome(idea.shot, unsteady(taste.shake, random));
      yield;
    }
    let worth = sum / 5;
    if (view.left > 0) {
      const reply = yield* bestReply(playOut(board, idea.shot, ice, { team }).stones, otherTeam(team), ice, view);
      worth = worth * 0.45 - reply.worth * 0.55 + leaning(idea, view.taste);
    }
    if (!best || worth > best.worth) best = { ...idea, worth };
  }
  return best;
}

/**
 * A skip who trusts guards opens the end with one: up the middle without the hammer, to block the way in, or out in
 * the corner with it, to keep the middle clear for the last stone.
 */
function openingGuard(match, team, ice, taste, random) {
  if (match.thrown > 1 || random() >= taste.lead) return null;
  const handle = random() < 0.5 ? 1 : -1;
  if (team !== match.hammer) return { call: 'Centre guard', shot: aimToRest(-2.9 - random() * 0.8, (random() - 0.5) * 0.3, handle, ice), worth: 0 };
  if (scoreEnd(match.stones).team !== null) return null;
  return { call: 'Corner guard', shot: aimToRest(-2.8 - random() * 0.5, handle * (1.0 + random() * 0.25), handle, ice), worth: 0 };
}

/** A skip's habits tip close decisions, though nobody throws a stone away out of habit. */
function leaning({ call, shot }, taste) {
  if (call === 'Through the house') return 0;
  return shot.weight > 70 ? taste.hits : taste.draws;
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

const SELDOM = new Set(['Draw the wing', 'Corner guard', 'Hit and roll out']);

/** The most the other skip can make of the board we would leave, had they a steady hand: { call, worth, lying }. */
export function* bestReply(board, team, ice, view) {
  let most = { call: '', worth: -Infinity, stones: board };
  const after = { ...view, left: view.left - 1, plan: null };
  for (const { call, shot } of candidateShots(board, team, ice)) {
    if (SELDOM.has(call)) continue;
    const { stones, thrown } = playOut(board, shot, ice, { team });
    if (isHogged(thrown)) thrown.inPlay = false;
    const worth = judgeBoard(stones, team, after);
    if (worth > most.worth) most = { call, worth, stones };
    yield;
  }
  return most;
}

export function unsteady(shake, random) {
  return { weight: bellCurve(random) * shake, line: bellCurve(random) * shake };
}
