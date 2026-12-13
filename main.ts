// Duskline — One More Cast: entry packager.
// Copies game/ and screenshots/ from this repository into the output
// directory and writes dossier.json there with the kit's buildDossier.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps the dossier is built under: source text budget, screenshot count and
// size, and the game tree limits that share the output entry budget.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoRoot, name);
  const to = join(outputDir, name);
  rmSync(to, { recursive: true, force: true });
  cpSync(from, to, { recursive: true });
}

// Fail early with a plain message if the entry is incomplete, instead of
// letting the dossier builder report it in cap language.
function checkEntry(): void {
  if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
    throw new Error('game/index.html is missing — the game cannot be handed in');
  }
  const shots = readdirSync(join(repoRoot, 'screenshots'))
    .filter((name) => !name.startsWith('.'))
    .sort();
  if (shots.length < 3 || shots.length > 4) {
    throw new Error(`screenshots/ must hold 3 or 4 images, found ${shots.length}`);
  }
  for (const shot of shots) {
    const bytes = statSync(join(repoRoot, 'screenshots', shot)).size;
    if (bytes > caps.screenshots.max_bytes) {
      throw new Error(`screenshots/${shot} is ${bytes} bytes, over the ${caps.screenshots.max_bytes} cap`);
    }
  }
}

checkEntry();
mkdirSync(outputDir, { recursive: true });
copyTree('game');
copyTree('screenshots');
const dossier = buildDossier(outputDir, caps);
writeFileSync(join(outputDir, 'dossier.json'), dossier);
console.log(`dossier.json (${dossier.length} bytes) written to ${outputDir}`);
