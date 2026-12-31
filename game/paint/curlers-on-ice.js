// Puts the curlers where they belong: the skip at the broom, the thrower in the slide, two at the stone, one watching.

import { SHEET } from '../rules/sheet-lines.js';
import { lineToBroom } from '../physics/stone-release.js';
import { drawOnlooker, drawSkip, drawSweeper, drawThrower } from './curlers-from-above.js';
import { paintLabel } from './label.js';
import { clamp, mix, smooth } from '../helpers/easing.js';

/** Where the side that is not throwing keeps its skip. */
export const WATCHING_FROM = { x: 2.02, y: -1.62 };

export class CurlersOnIce {
  constructor() {
    this.spot = null;
  }

  paint(g, rink) {
    const { phase, shot, stone, time, clock, camera } = rink;
    if (phase === 'plan' || phase === 'tally' || phase === 'over') return;
    const at = (x, y, turn, draw) => {
      g.save();
      g.translate(camera.screenX(x), camera.screenY(y));
      g.scale(camera.scale, camera.scale);
      g.rotate(turn);
      draw();
      g.restore();
    };
    const team = phase === 'rest' ? rink.teams[rink.verdict.team] : rink.team;
    const other = rink.teams[rink.teams.indexOf(team) === 0 ? 1 : 0];
    if (!rink.demo) at(WATCHING_FROM.x, WATCHING_FROM.y, Math.PI, () => drawOnlooker(g, other.kit, rink.speech ? 0.5 : 0, Math.sin(time * 1.1)));
    if (phase === 'aim') at(shot.broom.x, shot.broom.y, 0, () => drawSkip(g, team.kit, Math.sin(time * 2)));
    if (phase === 'slide') at(stone.x - 0.62, stone.y, lineToBroom(shot.broom), () => drawThrower(g, team.kit, rink.slide));
    if (phase === 'travel' && clock < 2.2) {
      at(mix(SHEET.releaseLine - 0.62, SHEET.releaseLine + 0.3, smooth(0, 2.2, clock)), stone.y, 0, () => drawThrower(g, team.kit, 1));
    }
    if (phase !== 'aim') this.paintSweepers(g, rink, team, at, phase === 'rest' ? 1 - smooth(0, 0.8, clock) : 1);
  }

  paintSweepers(g, rink, team, at, presence) {
    const { crew, stone, time, phase, camera } = rink;
    const clear = rink.struck || !stone.inPlay || stone.x > 1.3 || phase === 'rest' ? 1 : 0;
    crew.standOff += (clear - crew.standOff) * 0.14;
    if (presence <= 0.02) return;
    if (!clear) this.spot = { x: stone.x, y: stone.y };
    const spot = this.spot ?? stone;
    const busy = crew.effort > 0.1;
    const stride = Math.sin(time * (busy ? 7 : 5) * Math.min(1.4, Math.hypot(stone.vx, stone.vy) + 0.2));
    const lift = busy ? 0 : 0.16;
    g.globalAlpha = presence;
    const place = (dx, dy, pull) => {
      const y = mix(clamp(spot.y + dy, -SHEET.halfWidth - 0.1, SHEET.halfWidth + 0.1), Math.sign(dy) * (SHEET.halfWidth - 0.12), crew.standOff);
      const x = spot.x + dx - crew.standOff * 0.9;
      const atStone = [spot.x + 0.31 - x + lift, spot.y + crew.side * 0.12 * (busy ? 1 : 0) - y + Math.sign(dy) * lift];
      const head = [mix(atStone[0], 0.5, crew.standOff), mix(atStone[1], Math.sign(dy) * -0.22, crew.standOff)];
      at(x, y, 0, () => drawSweeper(g, team.kit, { stride, pull: busy ? pull : 0, reach: head }));
      return [x, y];
    };
    const spots = [place(0.02, -0.74, crew.pull), place(0.42, 0.76, -crew.pull)];
    if (phase === 'travel' && !clear && !rink.demo) {
      spots.forEach(([x, y], i) => crew.sweepers[i] && paintLabel(g, camera.screenX(x + 0.06), camera.screenY(y + (i ? 0.4 : -0.4)), crew.sweepers[i].name, { size: camera.scale * 0.135 }));
    }
    g.globalAlpha = 1;
  }
}
