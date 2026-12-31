// Hands in Keen Ice: copies the game and its screenshots to the output folder and writes the summary the judge reads.
// Run it here with: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const home = import.meta.dirname;
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The bounty's own limits, from its reference/gate.json. */
const caps: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
for (const folder of ['game', 'screenshots']) {
  // A file dropped since the last run must not linger in the output.
  rmSync(join(out, folder), { recursive: true, force: true });
  cpSync(join(home, folder), join(out, folder), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Keen Ice is ready: dossier.json, ${dossier.length} bytes`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`Not ready to hand in: ${error.message}`);
  process.exitCode = 1;
}
