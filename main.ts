// Gear & Bloom entrypoint (Node 22, standard library only).
//
// The game itself is the static site in game/ — plain HTML, CSS and ES
// modules that a desktop browser opens offline. This program's only job is
// the hand-in: mirror game/ and screenshots/ into the output directory and
// write dossier.json with the vendored make.fun library, so the judge reads
// exactly the files that were played and photographed.
//
// Locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Preview:  node serve.ts   (then open http://localhost:8080)

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the scorer's: four screenshots of at most 256 KiB each, a
// bounded game tree, and a dossier text budget that keeps the source
// outline readable instead of dumping every byte.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function mirror(folder: string): void {
  const from = join(repoRoot, folder);
  if (!existsSync(from)) throw new Error(`missing ${folder}/ beside main.ts`);
  mkdirSync(join(outputDir, folder), { recursive: true });
  cpSync(from, join(outputDir, folder), { recursive: true });
}

mkdirSync(outputDir, { recursive: true });
mirror('game');
mirror('screenshots');

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  console.log(`gear-and-bloom: dossier.json written (${dossier.length} bytes)`);
} catch (err) {
  // The grader keeps this program's output to itself, so a refusal here is
  // the one chance to read why. Print it whole and fail loudly.
  console.error(`gear-and-bloom: dossier refused: ${err instanceof Error ? err.message : String(err)}`);
  process.exitCode = 1;
}
