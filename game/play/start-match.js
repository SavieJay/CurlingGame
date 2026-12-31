// Sets a match going on the director: a friendly, a night of the bonspiel, two at the bench, a set piece, or the
// two rinks that play on behind the title.

import { HOME, RIVALS } from '../rinks/all-rinks.js';
import { SET_PIECES } from '../set-pieces/all-set-pieces.js';
import { tossForHammer } from '../rules/hammer.js';

const anySeed = () => Math.floor(Math.random() * 1e9);
const HONEST_ICE = { drag: 1, curl: 1 };

/** settings: { kind, rival, ends, stones, hammer: 'ours' | 'theirs' | 'toss', seed }. onNight gets the finished match. */
export function startMatch(director, settings, read, onNight) {
  const { kind, rival, ends, stones, hammer } = settings;
  const visitors = kind === 'hotSeat' ? { ...rival, name: 'Visitors', skip: 'Your friend' } : rival;
  const teams = [HOME, visitors];
  director.beginMatch({
    teams,
    players: ['you', kind === 'hotSeat' ? 'you' : 'rival'],
    ends,
    stonesPerSide: stones,
    hammer: hammer === 'ours' ? 0 : hammer === 'theirs' ? 1 : tossForHammer(Math.random),
    ice: rival.ice,
    read,
    seed: settings.seed ?? anySeed(),
    onOver: ({ match, winner }) => onNight({ kind, teams, match, winner, book: director.book, fours: director.fours, planLog: director.planLog, isHome: kind !== 'hotSeat' }),
  });
}

export function startSetPiece(director, index, read, onDone) {
  const piece = SET_PIECES[index];
  director.beginMatch({
    teams: [HOME, RIVALS[(index + 1) % 4]],
    players: ['you', 'rival'],
    ends: 1,
    stonesPerSide: 8,
    hammer: 0,
    ice: HONEST_ICE,
    read,
    seed: 40 + index,
    piece,
    onOver: ({ tally }) => onDone({ kind: 'piece', piece, solved: tally.team === 0 && tally.points >= piece.need }),
  });
}

export function startTitleMatch(director, onOver) {
  director.beginMatch({
    teams: [HOME, RIVALS[Math.floor(Math.random() * RIVALS.length)]],
    players: ['rival', 'rival'],
    ends: 8,
    stonesPerSide: 8,
    hammer: 1,
    ice: HONEST_ICE,
    demo: true,
    seed: anySeed(),
    onOver,
  });
}
