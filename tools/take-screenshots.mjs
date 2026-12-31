// Plays the real game in Chrome to four moments of a close sixth end and photographs each one.
// Needs Playwright and Chromium: node serve.ts & node tools/take-screenshots.mjs [folder] [only]
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const folder = process.argv[2] ?? 'screenshots';
const only = process.argv[3];

/** The board after eleven stones of the sixth end: Lamplighters 3, Kettle Row 4, hammer with the Lamplighters. */
const SIXTH_END = {
  scores: [[0, 2, 0, 1, 0], [1, 0, 1, 0, 2]],
  stones: [[1, -3.3, -0.12], [0, -2.95, 1.3], [1, 0.34, 0.34], [0, 0.72, -0.42], [1, 1.05, -1.0], [0, 0.55, 1.12], [1, -1.25, 0.95]],
};

const SHOTS = {
  '1-sweeping-into-the-house': { thrown: 13, shot: { broom: { x: 0, y: -1.72 }, weight: 53, handle: 1 }, letGoAt: 0.42, sweepFrom: -10.5, stopAt: -1.72 },
  '2-reading-the-shot': { thrown: 13, shot: { broom: { x: 0, y: -1.72 }, weight: 53, handle: 1 }, aimOnly: true },
  '3-take-out': { thrown: 15, take: 2, lean: 0.1, afterHit: 8 },
  '4-counting-the-end': { thrown: 15, take: 2, lean: 0.1, tally: true },
};

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [name, plan] of Object.entries(SHOTS)) {
  if (only && !name.startsWith(only)) continue;
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => console.error(name, e.message));
  await page.goto('http://localhost:8080/');
  await page.waitForFunction(() => globalThis.keenIce?.director.match);
  const said = await page.evaluate(async ({ plan, end }) => {
    const { director: d, controls, startMatch } = keenIce;
    const { RIVALS } = await import('./src/rinks.js');
    const { aimAtStone } = await import('./src/shot-solver.js');
    startMatch({ kind: 'friendly', rival: RIVALS[0], ends: 8, stones: 8, hammer: 'ours', seed: 5 });
    d.easeOff = true;
    const { match } = d;
    Object.assign(match, { end: 6, hammer: 0, scores: end.scores, thrown: plan.thrown });
    match.stones.length = 0;
    for (const [team, x, y] of end.stones) {
      const stone = match.nextStone();
      Object.assign(stone, { team, x, y, angle: x * 7 + y * 3, inPlay: true });
    }
    const step = (n = 1) => { for (let i = 0; i < n; i++) d.update(1 / 60, controls); };
    d.beginAim();
    d.shot = plan.take === undefined ? plan.shot : aimAtStone(match.stones[plan.take], plan.lean, 86, -1, d.ice);
    d.hud.showAim(d);
    step(30);
    if (plan.aimOnly) return 'aim';
    controls.press();
    while (d.slide < (plan.letGoAt ?? 0.82)) step();
    controls.letGo();
    if (plan.sweepFrom !== undefined) {
      // The sweepers do what the skip calls for, as a player following the call board would.
      while (d.stone.x < plan.stopAt && d.stone.moving) {
        const { effort, side } = d.advice;
        const call = effort > 0 && d.stone.x > plan.sweepFrom;
        controls.holding = call;
        controls.keys = new Set(call ? ['Space', ...(side < 0 ? ['KeyW'] : side > 0 ? ['KeyS'] : [])] : []);
        step();
      }
    }
    if (plan.afterHit) {
      while (!d.struck) step();
      step(plan.afterHit);
    }
    if (plan.tally) {
      while (d.phase !== 'tally') step();
      while (!d.tally.posted) step();
      step(130);
    }
    d.paused = !plan.tally;
    return [d.phase, d.stone.x, d.stone.y, d.verdict];
  }, { plan, end: SIXTH_END });
  await page.evaluate(() => { keenIce.director.sharpness = 1; dispatchEvent(new Event('resize')); });
  await page.waitForTimeout(plan.tally ? 0 : 350);
  await page.screenshot({ path: `${folder}/${name}.jpg`, type: 'jpeg', quality: 84 });
  console.log(name, JSON.stringify(said));
  await page.close();
}
await browser.close();
