// Sunpatch Garden — the hand-in program for the make.fun gardening bounty.
// Node 22, standard library only. It copies this repository's game/ and
// screenshots/ into /output (or MAKEFUN_OUTPUT_DIR outside the grader) and
// writes /output/dossier.json with buildDossier from vendor/makefun-game.ts,
// the kit's library, copied unchanged. Run it locally first:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Both runs must write the same bytes; the grader runs it twice and compares.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// The repository root is the folder holding this file.
const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: the dossier text is capped at 160 KiB,
// at most 4 screenshots of 256 KiB each, game/ at most 993 entries and
// 48 MiB, and no path under game/ longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntryTree() {
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  if (existsSync(join(repoRoot, 'screenshots'))) {
    cpSync(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
  }
}

function describeTree(): string {
  // A short, human-readable summary of what was handed in, printed on success.
  const gameDir = join(outputDir, 'game');
  let files = 0;
  let bytes = 0;
  const stack = [gameDir];
  while (stack.length > 0) {
    const dir = stack.pop()!;
    for (const name of readdirSync(dir)) {
      const path = join(dir, name);
      const st = statSync(path);
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) {
        files += 1;
        bytes += st.size;
      }
    }
  }
  return `game/: ${files} files, ${bytes.toLocaleString('en-US')} bytes`;
}

copyEntryTree();

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, caps));
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`main.ts: no dossier.json written — buildDossier refuses this entry: ${err.message}`);
    console.error('Fix the files it names, then run main.ts again.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}

if (process.exitCode !== 1) {
  console.log(`main.ts: wrote ${join(outputDir, 'dossier.json')} (${describeTree()})`);
}
