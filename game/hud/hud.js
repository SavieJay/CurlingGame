// Everything around the ice, told what is going on by the director: scoreboard, slate, call board, bench and hints.

import { weightName } from '../physics/delivery-weights.js';
import { $ } from './elements.js';
import { Scoreboard } from './scoreboard.js';
import { SkipSlate } from './skip-slate.js';
import { PlanCards } from './plan-cards.js';
import { WeightGauge } from './weight-gauge.js';
import { EmberShelf } from './ember-shelf.js';
import { BroomBench } from './broom-bench.js';
import { HouseMap } from './house-map.js';
import { SheetStrip } from './sheet-strip.js';

const HINTS = {
  plan: 'Pick a card, or press 1, 2 or 3',
  aim: 'Point the broom · wheel or A D for weight · right-click or X flips the handle · hold to slide',
  slide: 'Let go between the lamps',
  sweep: 'Hold and scrub to sweep · above or below the stone brushes that edge · or Space with W S',
  rival: 'Hold F to hurry them along',
  wait: 'Click to carry on',
};

export class Hud {
  constructor() {
    this.bench = $('bench');
    this.callBoard = $('call');
    this.hint = $('hint');
    this.scoreboard = new Scoreboard($('scoreboard'));
    this.slate = new SkipSlate();
    this.planCards = new PlanCards();
    this.gauge = new WeightGauge();
    this.shelf = new EmberShelf();
    this.brooms = new BroomBench();
    this.map = new HouseMap();
    this.strip = new SheetStrip();
  }

  weightWords(weight) {
    return weightName(weight);
  }

  newMatch(rink) {
    this.scoreboard.build(rink.match, rink.teams);
    this.scoreboard.show(rink.match);
    this.slate.newMatch(rink);
    this.planCards.hide();
  }

  mode(name, hint) {
    this.bench.dataset.mode = name;
    this.hint.textContent = HINTS[hint] ?? '';
  }

  say(words, colour = '#f3dfb4') {
    this.callBoard.textContent = words;
    this.callBoard.style.setProperty('--team', colour);
    this.callBoard.classList.toggle('quiet', !words);
  }

  showPlanning(rink, plans) {
    const { match, teams, asking, braziers } = rink;
    this.scoreboard.show(match);
    this.mode('watch', 'plan');
    this.say('');
    this.planCards.deal({
      end: match.end, ends: match.ends, team: teams[asking], rival: teams[1 - asking], holdsHammer: match.hammer === asking,
      plans, rings: teams[1].rings, embers: braziers[asking].embers, theyWant: rink.planOf(1 - asking)?.name,
    });
  }

  showAim(rink) {
    const { yourThrow, match, shot, call, team, four, thrower } = rink;
    const curler = four[thrower];
    this.scoreboard.show(match);
    this.mode(yourThrow ? 'aim' : 'watch', yourThrow ? 'aim' : 'rival');
    this.gauge.show(shot.weight);
    this.gauge.turn(shot.handle);
    this.shelf.show(rink.brazier);
    const last = match.isLastStone ? 'Last stone. ' : '';
    if (!yourThrow) return this.say(call ? `${team.skip} calls: ${call}` : `${team.skip} reads the ice…`, team.css);
    if (rink.piece) return this.say(rink.piece.brief, team.css);
    this.say(`${last}${curler.name === 'You' ? 'You throw' : `${curler.name} throws`}. ${rink.knackOf(curler)}`, team.css);
  }

  showSlide({ yourThrow }) {
    this.mode(yourThrow ? 'slide' : 'follow', yourThrow ? 'slide' : 'rival');
  }

  showTravel({ shot, yourThrow, team }) {
    this.mode(yourThrow ? 'sweep' : 'follow', yourThrow ? 'sweep' : 'rival');
    if (yourThrow) this.say(`${weightName(shot.weight)} weight. Watch the line…`, team.css);
  }

  showStrike({ yourThrow }) {
    this.mode('follow', yourThrow ? 'wait' : 'rival');
    this.say('Granite on granite!');
  }

  showVerdict({ verdict, teams, match }) {
    this.say(verdict.words, teams[verdict.team].css);
    this.mode('watch', 'wait');
    this.scoreboard.show(match);
  }

  showTally({ teams, tally }) {
    this.mode('watch', 'wait');
    if (tally.team === null) return this.say('Blank end. The hammer stays where it is.');
    const team = teams[tally.team];
    this.say(`${team.name} ${tally.stolen ? 'steal' : 'count'} ${tally.points}`, team.css);
  }

  hangPlates({ match, tally }) {
    this.scoreboard.show(match, tally.end);
  }

  /** Every frame: the slate, the brooms and the little map keep up with the stone. */
  follow(rink) {
    if (rink.demo) return;
    this.slate.follow(rink);
    if (rink.phase === 'travel') this.brooms.show(rink.crew, rink.yourThrow ? rink.advice : null);
    if (rink.phase === 'travel' || rink.phase === 'slide') this.strip.show(rink);
    document.body.classList.toggle('close-look', rink.camera.isClose);
    this.map.follow(rink);
  }
}
