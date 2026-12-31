// The end is over: the measure comes out, the counting stones are numbered, and each skip's plan is settled.

import { planKept } from '../strategy/end-plans.js';

const PER_STONE = 0.55;

export const tallyPhase = {
  enter(rink) {
    const { match, braziers, plans } = rink;
    const end = match.end;
    const hadHammer = match.hammer;
    const result = match.closeEnd();
    const outcomes = [0, 1].map((team) => {
      if (!plans[team]) return null;
      const kept = planKept(plans[team], result, team);
      return { plan: plans[team], kept, embers: kept ? braziers[team].add(rink.planOf(team).embers) : 0 };
    });
    rink.planLog[end - 1] = outcomes;
    rink.tally = { ...result, end, outcomes, shown: 0, posted: false, stolen: result.team !== null && result.team !== hadHammer };
    rink.everyoneBreathes(0.5);
    rink.hud.showTally(rink);
  },

  update(rink) {
    const { tally, picture, sound } = rink;
    const clock = rink.clock * rink.hurry;
    const due = Math.min(tally.points, Math.floor(clock / PER_STONE));
    if (due > tally.shown) {
      tally.shown = due;
      sound.plate();
      const stone = tally.counting[due - 1];
      picture.effects.strike(stone.x, stone.y, 0.25);
    }
    if (!tally.posted && clock > 0.6 + tally.points * PER_STONE) hangPlates(rink);
    const patience = (rink.demo ? 3 : 5) + tally.points * PER_STONE;
    if (clock > patience) leave(rink);
  },
};

function hangPlates(rink) {
  const { tally, picture, sound } = rink;
  tally.posted = true;
  rink.hud.hangPlates(rink);
  sound.plate();
  if (tally.outcomes.some((o, team) => o?.kept && rink.players[team] === 'you')) sound.ember();
  if (!tally.points) return;
  picture.lochside.cheer(1);
  sound.cheer(0.5 + tally.points * 0.15);
}

function leave(rink) {
  const { match } = rink;
  if (rink.piece || match.winner !== null) {
    rink.phase = 'over';
    rink.onOver?.({ match, winner: match.winner, tally: rink.tally });
    return;
  }
  rink.frost.frostOver(0.45);
  rink.tally = null;
  rink.leaving = [];
  match.startNextEnd();
  rink.enter('plan');
}
