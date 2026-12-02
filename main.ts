// Void Harvest — hand-in program for the make.fun arcade bounty.
// Node 22, standard library only. The game lives in game/ (plain static
// files: game/index.html plus its ES modules, no libraries, no network
// requests), and this program stages it for the judge: it copies game/ and
// screenshots/ into the hand-in directory (MAKEFUN_OUTPUT_DIR, or /output
// inside the grader) and writes dossier.json there with the vendored
// make.fun library — the summary the judge reads. The cover is the first
// screenshot by name.
//
// Run it locally first to check the hand-in builds:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// Where this file sits, and where the hand-in goes.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const handInDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty (see reference/gate.json): at most four
// screenshots of 256 KiB each, at most 993 files / 48 MiB under game/, no
// game path longer than 1000 bytes, and 160 KiB of dossier text.
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

stageGame();
writeDossier();
reportHandIn();

function stageGame(): void {
  mkdirSync(handInDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(handInDir, 'game'), { recursive: true });
  const shotsOut = join(handInDir, 'screenshots');
  mkdirSync(shotsOut, { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), shotsOut, { recursive: true });
  }
}

function writeDossier(): void {
  try {
    writeFileSync(
      join(handInDir, 'dossier.json'),
      buildDossier(handInDir, dossierCaps),
    );
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: buildDossier refused this entry: ${err.message}`);
      process.exitCode = 1;
      return;
    }
    throw err;
  }
}

// One line on stdout saying what the hand-in holds, so a local run shows
// the entry staged cleanly before it is submitted.
function reportHandIn(): void {
  console.log(`main.ts: staged game/ and screenshots/ -> ${handInDir}; dossier.json written`);
}
