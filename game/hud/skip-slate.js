// The skip's slate, hung at the end of the sheet: the plan for the end and how it stands, who lies shot, what this
// stone should do and what they will answer, our four with their wind and their marks, and the skip across the ice.

import { distanceToTee, STONE_RADIUS } from '../rules/sheet-lines.js';
import { scoreEnd } from '../rules/scoring.js';
import { planStanding } from '../strategy/end-plans.js';
import { MOST_EMBERS } from '../strategy/ember-tools.js';
import { winOdds } from '../strategy/night-odds.js';
import { $, make, put } from './elements.js';

const metres = (n) => `${Math.abs(n).toFixed(2)} m`;
const percent = (n) => `${Math.round(n * 100)}%`;

export class SkipSlate {
  constructor() {
    const root = $('slate');
    const block = (name, title) => {
      const el = make('section', name);
      if (title) el.append(make('h3', '', title));
      root.append(el);
      return el;
    };
    this.root = root;
    const plan = block('plan', '');
    plan.append((this.planTitle = make('h3', '', 'The plan')), (this.planName = make('strong')), (this.planGoal = make('p')), (this.planStanding = make('p', 'standing')));
    const shot = block('lying', 'Shot stone');
    shot.append((this.lyingWho = make('b', 'who')), (this.lyingHow = make('span', 'how')));
    this.reading = block('reading', '');
    this.reading.append((this.readingTitle = make('h3')), ...(this.lines = [0, 1, 2].map(() => pair())).map((l) => l.el));
    this.four = block('four', '');
    this.four.append((this.fourTitle = make('h3', '', 'Our four')));
    this.curlers = [0, 1, 2, 3].map(() => {
      const row = make('div', 'curler');
      const [name, job, wind, marks] = [make('b'), make('span', 'job'), make('i', 'breath'), make('em')];
      wind.append(make('i'));
      row.append(name, job, wind, marks);
      this.four.append(row);
      return { row, name, job, bar: wind.firstChild, marks };
    });
    const them = block('them', '');
    them.append((this.themTitle = make('h3')), (this.themWant = make('p')), (this.themEmbers = make('div', 'embers')));
    const odds = block('odds', "Tonight's odds");
    odds.append((this.oddsBar = make('div', 'bar')), (this.oddsWords = make('p')));
    this.oddsBar.append(make('i'));
  }

  newMatch({ teams }) {
    this.root.style.setProperty('--ours', teams[0].css);
    this.root.style.setProperty('--theirs', teams[1].css);
    this.next = 0;
  }

  /** Called every frame; writes a few times a second, and at once when the phase turns. */
  follow(rink) {
    if (rink.phase === this.phase && rink.time < this.next) return;
    this.phase = rink.phase;
    this.next = rink.time + 0.08;
    const us = rink.bench;
    const them = 1 - us;
    this.writePlan(rink, us);
    this.writeLying(rink);
    this.writeReading(rink, us);
    this.writeFour(rink, us);
    const friend = rink.players[them] === 'you';
    put(this.themTitle, friend ? rink.teams[them].name : rink.teams[them].skip);
    const want = rink.planOf(them);
    put(this.themWant, want ? `${friend ? 'want' : 'wants'} to ${want.name.toLowerCase()}` : rink.teams[them].habit ?? '');
    drawEmbers(this.themEmbers, rink.piece ? 0 : rink.braziers[them].embers);
    const odds = winOdds(rink.match, us);
    this.oddsBar.firstChild.style.transform = `scaleX(${(us === 0 ? odds : 1 - odds).toFixed(3)})`;
    put(this.oddsWords, `${rink.teams[us].name} ${percent(odds)}`);
    this.root.classList.toggle('piece', !!rink.piece);
  }

  writePlan(rink, us) {
    const plan = rink.planOf(us);
    if (rink.piece) {
      put(this.planTitle, 'Set piece');
      put(this.planName, rink.piece.name);
      put(this.planGoal, `Score ${rink.piece.need} with one stone`);
    } else {
      put(this.planTitle, `Plan for end ${rink.match.end}`);
      put(this.planName, plan ? plan.name : 'Not settled');
      put(this.planGoal, plan ? plan.goal : 'Pick a card');
    }
    const outcome = rink.phase === 'tally' ? rink.tally.outcomes[us] : null;
    const standing = plan ? planStanding(rink.plans[us], scoreEnd(rink.stones), us) : null;
    const kept = outcome ? outcome.kept : standing?.kept;
    const earned = outcome?.embers ? `, ${outcome.embers} ember${outcome.embers > 1 ? 's' : ''} earned` : '';
    put(this.planStanding, outcome ? (kept ? `Kept${earned}` : 'Not this end') : standing ? `${kept ? 'On course' : 'Not yet'}: ${standing.words.toLowerCase()}` : '');
    this.planStanding.dataset.kept = kept ? 'yes' : 'no';
  }

  writeLying({ stones, teams }) {
    const end = scoreEnd(stones);
    const best = end.counting[0];
    this.lyingWho.style.setProperty('--team', best ? teams[end.team].css : 'transparent');
    put(this.lyingWho, best ? `${teams[end.team].name} lie ${end.points}` : 'House empty');
    const gap = best ? Math.max(0, distanceToTee(best) - STONE_RADIUS) : 0;
    put(this.lyingHow, best ? (gap < 0.02 ? 'on the pin' : `${metres(gap)} from the pin`) : 'all to play for');
  }

  writeReading(rink, us) {
    const { phase, yourThrow, bentLine, odds, verdict, match } = rink;
    const write = (title, ...rows) => {
      put(this.readingTitle, title);
      this.lines.forEach(({ el, name, value }, i) => {
        const [label, words, mood = ''] = rows[i] ?? ['', ''];
        put(name, label);
        put(value, words);
        el.dataset.mood = mood;
        el.classList.toggle('off', !label && !words);
      });
    };
    if (phase === 'aim' && yourThrow) {
      const nth = `Stone ${Math.floor(match.thrown / 2) + 1} of ${match.stonesPerSide}`;
      if (rink.read === 'broom') return write(nth, ['Odds', 'you judge']);
      const { odds: comes, lying, answer } = odds;
      return write(
        match.isLastStone ? 'Last stone, our hammer' : nth,
        ['Comes off', comes === undefined ? '…' : percent(comes), comes > 0.6 ? 'good' : comes < 0.35 ? 'bad' : ''],
        ['Leaves', lying === undefined ? '…' : lie(lying), lying > 0 ? 'good' : lying < 0 ? 'bad' : ''],
        match.isLastStone ? ['', ''] : ['They answer', answer ? answer.call : '…'],
      );
    }
    if (phase === 'plan') return write('Before a stone is thrown', ['Hammer', rink.teams[match.hammer].name], ['Ends to play', String(Math.max(1, match.ends - match.end + 1))]);
    if (phase === 'travel' && rink.struck) {
      const gone = clearedBy(rink);
      return write('The hit', ['Cleared', gone ? String(gone) : 'nothing yet', gone ? 'good' : ''], ['Shooter', rink.stone.inPlay ? ringWords(rink.stone) : 'gone']);
    }
    if (phase === 'travel' && yourThrow && rink.wish.hit) return write('The brooms', ['Line bent', metres(bentLine?.bent ?? 0)], ['Meant for', 'their stone'], ['Bound for', rink.forecast?.hit ? 'a stone' : 'nothing', rink.forecast?.hit ? 'good' : 'bad']);
    if (phase === 'travel' && yourThrow && bentLine) {
      return write(
        'The brooms',
        ['Line bent', metres(bentLine.bent), Math.abs(bentLine.bent) > 0.05 ? 'good' : ''],
        bentLine.hit ? ['Unswept', bentLine.fate, 'bad'] : ['Carried on', metres(bentLine.carried), bentLine.carried > 0.05 ? 'good' : ''],
        ['Bound for', boundFor(rink.forecast)],
      );
    }
    if (phase === 'rest') return write(verdict.curler === 'You' ? 'Your stone' : `${verdict.curler}'s stone`, [verdict.words, ''], ['Marks', `${verdict.marks} of 4`, verdict.marks > 2 ? 'good' : verdict.marks < 2 ? 'bad' : '']);
    if (phase === 'tally') {
      const { team, points, stolen } = rink.tally;
      return write('The measure', [team === null ? 'Blank end' : `${rink.teams[team].name} ${stolen ? 'steal' : 'count'}`, team === null ? '' : String(points), team === us ? 'good' : 'bad'], ['Hammer next', rink.teams[match.hammer].name]);
    }
    if (yourThrow) return write('This stone', ['Weight', rink.shot ? rink.hud.weightWords(rink.shot.weight) : '']);
    return write('Their stone', [rink.call || 'Reading the ice', '']);
  }

  writeFour(rink, us) {
    const throwing = !rink.match.endIsOver && rink.throwing === us && rink.phase !== 'rest' && rink.phase !== 'plan';
    put(this.fourTitle, us === 0 ? 'Our four' : `${rink.teams[us].name}`);
    this.curlers.forEach(({ row, name, job, bar, marks }, i) => {
      const c = rink.fours[us][i];
      const sweeps = throwing && rink.crew.sweepers.includes(c);
      const throws = throwing && rink.thrower === i;
      put(name, c.name);
      put(job, throws ? 'throws' : sweeps ? 'sweeps' : c.role.toLowerCase());
      row.classList.toggle('throws', throws);
      row.classList.toggle('sweeps', sweeps && rink.crew.effort > 0.1);
      bar.style.transform = `scaleX(${c.wind.toFixed(2)})`;
      bar.classList.toggle('spent', c.wind < 0.25);
      const mark = rink.book.percent(us, i);
      put(marks, mark === null ? '–' : `${mark}%`);
    });
  }
}

function pair() {
  const el = make('p', 'pair');
  const [name, value] = [make('span'), make('b')];
  el.append(name, value);
  return { el, name, value };
}

const lie = (n) => (n > 0 ? `we lie ${n}` : n < 0 ? `they lie ${-n}` : 'house empty');

/** How many of the other side's stones this throw has put off the sheet so far. */
const clearedBy = ({ match, stones, throwing }) => match.before.filter((was, i) => was.inPlay && was.team !== throwing && !stones[i].inPlay).length;

function boundFor(forecast) {
  if (!forecast) return '…';
  if (forecast.hit) return forecast.hit.stone.x < -1.83 ? 'a guard' : 'a stone';
  return forecast.inPlay ? ringWords(forecast) : 'the back boards';
}

function ringWords(stone) {
  const gap = distanceToTee(stone) - STONE_RADIUS;
  if (gap > 1.83) return stone.x < 0 ? 'out front' : 'the back';
  return gap <= 0.17 ? 'the button' : gap <= 0.61 ? 'the four-foot' : gap <= 1.22 ? 'the eight-foot' : 'the twelve-foot';
}

export function drawEmbers(el, count) {
  if (el.dataset.count === String(count)) return;
  el.dataset.count = count;
  el.replaceChildren(...Array.from({ length: MOST_EMBERS }, (_, i) => make('i', i < count ? 'ember' : 'ember out')));
}
