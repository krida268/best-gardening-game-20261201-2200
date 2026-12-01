// Glasshouse Almanac — hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into the output directory
// (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes dossier.json
// with the vendored make.fun library. Both runs must write identical bytes,
// so nothing here depends on clocks, randomness, or directory order.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Fail early with a readable message when a required input folder is absent,
// instead of letting the copy throw a bare ENOENT.
function requireDirectory(path: string, label: string): void {
  let ok = false;
  try {
    ok = lstatSync(path).isDirectory();
  } catch {
    ok = false;
  }
  if (!ok) {
    console.error('main.ts: missing ' + label + ' directory at ' + path);
    process.exitCode = 1;
    throw new Error('missing directory: ' + label);
  }
}

requireDirectory(join(here, 'game'), 'game');
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('main.ts: dossier.json written to ' + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

// Summarize the common refusal causes (screenshot count/size, missing
// index.html) so a local run tells the maker exactly what to fix, even
// though buildDossier itself stops at the first problem it meets.
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const reasons: string[] = [];
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    const maxShots = caps.screenshots?.max ?? 4;
    const maxBytes = caps.screenshots?.max_bytes ?? 262144;
    if (shots.length === 0) reasons.push('screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) reasons.push('screenshots/ has ' + shots.length + ' files (max ' + maxShots + '): ' + shots.join(', '));
    for (const name of shots) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > maxBytes) reasons.push('screenshots/' + name + ' is ' + bytes + ' bytes (max ' + maxBytes + ')');
    }
  } else {
    reasons.push('screenshots/ is missing (it holds 3 or 4 PNG or JPEG screenshots)');
  }
  if (!existsSync(join(dir, 'game', 'index.html'))) {
    reasons.push('game/index.html is missing (the page a browser opens)');
  }
  if (reasons.length === 0) return 'main.ts: no dossier.json written: ' + err.message;
  return [
    'main.ts: no dossier.json written: buildDossier refuses this entry (' + reasons.length + ' reason' + (reasons.length === 1 ? '' : 's') + '):',
    ...reasons.map((line) => '  dossier cap: ' + line),
    '(buildDossier stopped at the first it met: ' + err.message + ')',
  ].join('\n');
}
