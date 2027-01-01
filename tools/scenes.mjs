// The four moments worth a photograph. Each runs inside the page, on the game's own director.

export const SCENES = {
  '1-sweeping-past-the-guard': {
    args: {
      scores: [[0, 2, 0, 0, 1, 0, 1], [1, 0, 1, 0, 0, 3, 0]],
      hammers: [0, 0, 1, 0, 0, 1, 0],
      stones: [[1, -2.5, -0.5], [0, -3.1, 1.25], [0, 0.5, -0.3], [1, 1.02, 0.42], [1, 0.95, -1.1], [0, 0.75, 1.2], [1, -0.95, 1.3]],
      shot: { broom: { x: 0, y: -1.9 }, weight: 40, handle: 1 },
      stopAt: -2.1,
    },
    run: async ({ scores, hammers, stones, shot, stopAt }) => {
      const { director: d, controls, play } = keenIce;
      const { RIVALS } = await import('./rinks/all-rinks.js');
      play({ kind: 'friendly', rival: RIVALS[0], ends: 8, stones: 8, hammer: 'ours', seed: 5 });
      const { match } = d;
      Object.assign(match, { end: 8, hammer: 0, scores, hammerLog: [...hammers, 0], thrown: 15 });
      for (const [team, x, y] of stones) Object.assign(match.nextStone(), { team, x, y, angle: x * 7 + y * 3, inPlay: true });
      const step = (n = 1) => { for (let i = 0; i < n; i++) d.update(1 / 60, controls); };
      [[0, 0, 3], [0, 1, 4], [0, 2, 3], [0, 3, 4], [0, 0, 4], [0, 1, 2], [0, 2, 4], [0, 3, 3]].forEach(([team, curler, marks]) => d.book.record(team, curler, marks, { text: '', weight: 0 }, 1));
      d.plans = ['takeTwo', 'forceOne'];
      d.asking = null;
      d.hud.planCards.hide();
      d.enter('aim');
      d.shot = shot;
      d.preview = null;
      step(30);
      d.press();
      while (d.slide < 0.82) step();
      d.openHand();
      // The sweepers do what the skip calls for, as a player following the call board would.
      while (d.stone.x < stopAt && d.stone.moving) {
        const { effort, side } = d.advice;
        controls.holding = effort > 0;
        controls.keys = new Set(effort > 0 ? ['Space', ...(side < 0 ? ['KeyW'] : side > 0 ? ['KeyS'] : [])] : []);
        step();
      }
      d.paused = true;
      return [d.phase, d.stone.x, d.stone.y, d.bentLine.bent, d.bentLine.fate, d.speech?.words, d.speech?.age, d.advice];
    },
  },
  '2-the-plan-for-the-end': {
    args: { scores: [[2, 0, 1], [0, 1, 0]], hammers: [0, 1, 1] },
    run: async ({ scores, hammers }) => {
      const { director: d, controls, play } = keenIce;
      const { HERONRY } = await import('./rinks/heronry.js');
      play({ kind: 'friendly', rival: HERONRY, ends: 6, stones: 8, hammer: 'theirs', seed: 11 });
      Object.assign(d.match, { end: 4, hammer: 1, scores, hammerLog: hammers });
      d.match.hammerLog[3] = 1;
      d.braziers[0].embers = 2;
      d.enter('plan');
      for (let i = 0; i < 30; i++) d.update(1 / 60, controls);
      return [d.phase, d.plans];
    },
  },
  '3-double-take-out': {
    args: {
      scores: [[1, 0, 0], [0, 2, 1]],
      hammers: [0, 1, 0],
      stones: [[1, -3.0, 0.95], [0, -2.6, -0.95], [1, -0.35, -0.2], [0, 0.55, 0.95], [1, -0.15, 0.15], [0, 0.95, -0.9], [1, 1.45, 0.75]],
      afterHit: 10,
    },
    run: async ({ scores, hammers, stones, afterHit }) => {
      const { director: d, controls, play } = keenIce;
      const { PEATCUTTERS } = await import('./rinks/peatcutters.js');
      const { aimAtStone, playOut } = await import('./strategy/shot-solver.js');
      play({ kind: 'friendly', rival: PEATCUTTERS, ends: 8, stones: 8, hammer: 'ours', seed: 7 });
      const { match } = d;
      Object.assign(match, { end: 4, hammer: 0, scores, hammerLog: hammers, thrown: 13 });
      match.hammerLog[3] = 0;
      for (const [team, x, y] of stones) Object.assign(match.nextStone(), { team, x, y, angle: x * 7 + y * 3, inPlay: true });
      const step = (n = 1) => { for (let i = 0; i < n; i++) d.update(1 / 60, controls); };
      [[0, 0, 4], [0, 1, 3], [0, 2, 4], [0, 3, 3], [0, 0, 3], [0, 1, 4]].forEach(([team, curler, marks]) => d.book.record(team, curler, marks, { text: '', weight: 0 }, 1));
      d.plans = ['takeTwo', 'forceOne'];
      d.asking = null;
      d.hud.planCards.hide();
      d.enter('aim');
      // The player's eye for a double: try each handle, weight and overlap, keep the one that clears two and stays.
      let best = null;
      for (const handle of [1, -1]) for (let weight = 84; weight <= 96; weight += 3) for (let lean = -1.2; lean <= 1.2; lean += 0.1) {
        const shot = aimAtStone(match.stones[2], lean, weight, handle, d.ice);
        const { stones: after, thrown } = playOut(match.stones, shot, d.ice, { team: 0 });
        const cleared = after.filter((s) => s.team === 1 && !s.inPlay).length;
        const worth = cleared * 3 + (thrown.inPlay ? 2 - Math.hypot(thrown.x, thrown.y) : -1) - after.filter((s) => s.team === 0 && !s.inPlay).length * 3;
        if (!best || worth > best.worth) best = { worth, shot, cleared };
      }
      d.shot = best.shot;
      d.preview = null;
      step(30);
      d.press();
      while (d.slide < 0.82) step();
      d.openHand();
      while (d.stones.filter((s) => s.team === 1 && !s.inPlay).length < 2 && d.phase === 'travel') step();
      step(afterHit);
      d.paused = true;
      return [d.phase, best, d.stones.map((s) => [s.team, s.x.toFixed(2), s.y.toFixed(2), s.inPlay])];
    },
  },
  '4-the-card-of-the-night': {
    args: { seed: 32 },
    run: async ({ seed }) => {
      const { director: d, controls, notebook, play, screens } = keenIce;
      const { LAST_FERRY } = await import('./rinks/last-ferry.js');
      notebook.ladder.rung = 4;
      controls.keys.add('KeyF');
      play({ kind: 'ladder', rival: LAST_FERRY, ends: 6, stones: 8, hammer: 'theirs', seed });
      d.players = ['rival', 'rival'];
      d.enter('plan');
      const started = performance.now();
      while (!screens.isOpen && performance.now() - started < 170000) for (let i = 0; i < 200 && !screens.isOpen; i++) d.update(1 / 60, controls);
      return [d.phase, d.match.scores, d.planLog.map((end) => end.map((p) => p && [p.plan, p.kept]))];
    },
  },
};
