// EMBERMOON's hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ — plain files a desktop
// browser opens offline. This program delivers it: it copies game/ and
// screenshots/ from beside this file into the output directory and writes
// dossier.json there with buildDossier from the vendored make.fun library,
// exactly the bytes the grader will rebuild and compare. Outside the
// grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The caps below are the gate's own: at most 4 screenshots of 256 KiB,
// at most 993 entries and 48 MiB under game/, no game/ path over 1,000
// bytes, and the dossier's source text capped at 160 KiB.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`EMBERMOON handed in: dossier.json is ${dossier.length} bytes`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`EMBERMOON refused by the dossier caps: ${err.message}`);
    console.error('Run this program locally and fix the file it names before submitting.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
