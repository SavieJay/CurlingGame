// Everything has stopped: rule on the throw, mark it, and say what came of it.

import { distanceToTee, inTheHouse, ringUnder } from '../rules/sheet-lines.js';
import { markShot, sheetApart } from '../rules/shot-marks.js';

const ON_THE_BUTTON = 0.2;

export const restPhase = {
  enter(rink) {
    const { match, stone, throwing: team, thrower, picture, sound } = rink;
    const before = match.before;
    const hadPlay = rink.stones.map((s) => ({ ...s }));
    const ruling = match.settleStone();
    rink.camera.watchHouse();
    rink.frost.settleTracks();
    rink.frost.frostOver(0.018);
    rink.forecast = null;
    rink.worth = null;
    rink.everyoneBreathes(0.16);
    const gone = before.filter((was, i) => was.inPlay && !rink.stones[i].inPlay && was.team !== team).length;
    const words = describe(ruling, stone, gone);
    const marks = ruling === 'guard' ? 0 : markShot(sheetApart(calledSheet(rink), hadPlay, before), ruling === 'hogged');
    rink.book.record(team, thrower, marks, { text: words, weight: marks + gone * 2 + (stone.inPlay && distanceToTee(stone) < 0.4 ? 2 : 0) }, match.end);
    rink.verdict = { words, marks, team, curler: rink.fours[team][thrower].name };
    const lovely = marks >= 3 && (gone > 0 || (stone.inPlay && distanceToTee(stone) < 0.45));
    if (lovely || marks < 2) rink.say((rink.players[team] === 'rival') === lovely ? 'good' : 'bad');
    if (ruling === 'hogged') {
      picture.effects.snowPuff(stone.x, stone.y);
      sound.groan();
    } else if (gone > 1 || (stone.inPlay && distanceToTee(stone) < 0.45)) {
      picture.lochside.cheer(0.9);
      sound.cheer(0.7);
    } else if (gone || inTheHouse(stone)) sound.cheer(0.25);
    if (stone.inPlay && distanceToTee(stone) < ON_THE_BUTTON && !rink.demo) {
      rink.camera.leanIn(0, 0);
      picture.effects.shout('ON THE BUTTON!', 0, 0, rink.teams[team].css, 2.2);
    }
    rink.hud.showVerdict(rink);
  },

  update(rink) {
    const linger = rink.demo ? 0.9 : rink.camera.isClose ? 2.6 : 1.35;
    if (rink.clock <= linger / rink.hurry) return;
    rink.camera.stepBack();
    rink.enter(rink.match.endIsOver ? 'tally' : 'aim');
  },
};

/** The sheet as the shot was called, lined up with the stones that are really there; those long gone stand for themselves. */
function calledSheet({ wish, stones, match }) {
  let next = 0;
  return stones.map((s, i) => (i === stones.length - 1 || match.before[i].inPlay ? wish.stones[next++] : s));
}

function describe(ruling, stone, gone) {
  if (ruling === 'hogged') return 'Short of the hog line: stone removed';
  if (ruling === 'guard') return 'Protected guard removed: stones go back';
  if (gone > 2) return 'Triple take-out!';
  if (gone === 2) return 'Double take-out!';
  if (gone === 1) return stone.inPlay && inTheHouse(stone) ? 'Hit and stay' : 'Take-out';
  if (!stone.inPlay) return 'Through the house';
  const ring = ringUnder(stone);
  if (ring === 'button') return 'On the button!';
  if (ring) return `Resting in the ${ring}`;
  return 'A guard, out front';
}
