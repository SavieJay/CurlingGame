// Before an end: each skip settles what they want from it. Rivals decide for themselves; the bench picks a card.

import { END_PLANS, plansFor, rivalPlan } from '../strategy/end-plans.js';

export const planPhase = {
  enter(rink) {
    const { match, teams, players, random } = rink;
    rink.camera.watchHouse();
    rink.stone = null;
    rink.plans = [0, 1].map((team) => {
      if (players[team] === 'you') return null;
      const lead = match.total(team) - match.total(1 - team);
      return rivalPlan({ holdsHammer: match.hammer === team, lead, endsLeft: Math.max(1, match.ends - match.end + 1), taste: teams[team].taste, random });
    });
    askNext(rink);
  },

  update() {},

  pick(rink, id) {
    if (!END_PLANS[id] || rink.asking === null || END_PLANS[id].withHammer !== (rink.match.hammer === rink.asking)) return;
    rink.plans[rink.asking] = id;
    rink.sound.plate();
    askNext(rink);
  },
};

function askNext(rink) {
  const next = rink.plans.indexOf(null);
  rink.asking = next === -1 ? null : next;
  if (rink.asking === null) {
    rink.hud.planCards.hide();
    return rink.enter('aim');
  }
  rink.hud.showPlanning(rink, plansFor(rink.match.hammer === rink.asking));
}
