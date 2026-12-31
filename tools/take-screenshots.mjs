// Plays the real game in Chrome to four moments of one evening and photographs each: a draw swept past a guard,
// the plan for an end, a double take-out, and the card of the night. The boards are laid out; everything after the
// hand opens is the game's own physics, sweeping and marking.
// Needs Playwright and Chromium: node serve.ts & node tools/take-screenshots.mjs [folder] [only]
import { createRequire } from 'node:module';
import { SCENES } from './scenes.mjs';

const { chromium } = createRequire(import.meta.url)('playwright');
const [, , folder = 'screenshots', only] = process.argv;
const MOST_BYTES = 256 * 1024;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(Object.entries(SCENES).filter(([name]) => !only || name.startsWith(only)).map(photograph));
await browser.close();

async function photograph([name, { run, args }]) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => console.error(name, e.message));
  await page.goto('http://localhost:8080/');
  await page.waitForFunction(() => globalThis.keenIce?.director.match);
  const said = await page.evaluate(run, args);
  await page.evaluate(() => {
    keenIce.director.picture.sharpness = 1;
    dispatchEvent(new Event('resize'));
  });
  await page.waitForTimeout(500);
  let quality = 90;
  let bytes;
  do bytes = await page.screenshot({ path: `${folder}/${name}.jpg`, type: 'jpeg', quality });
  while (bytes.length > MOST_BYTES && (quality -= 4) > 50);
  console.log(name, quality, bytes.length, JSON.stringify(said));
  await page.close();
}
