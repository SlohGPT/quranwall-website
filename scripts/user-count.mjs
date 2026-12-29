/**
 * The real number of first downloads of QuranWall: https://notewall.info/user-counts.json (field quranwall), rounded
 * down to the hundred. facts.downloadsFloor is the last number known when it was committed. Run as a script (first
 * step of the build) it asks once and keeps a bigger number in node_modules/.cache, so no tracked file changes.
 * The number never goes down, and a failed request changes nothing. Same mechanism as faithwall.app.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = join(ROOT, 'node_modules/.cache/quranwall-user-count.json');
const SOURCE = 'https://notewall.info/user-counts.json';

const read = (path) => {
  try {
    return JSON.parse(readFileSync(path, 'utf8'));
  } catch {
    return {};
  }
};

/** A downloads figure rounded down to the hundred, or 0 for anything that is not a believable one. */
export const floorOf = (n) => (Number.isInteger(n) && n > 0 && n <= 10_000_000 ? Math.floor(n / 100) * 100 : 0);

export function userFloor() {
  const committed = Number(String(read(join(ROOT, 'src/data/facts.json')).downloadsFloor ?? '').replace(/\D/g, ''));
  return Math.max(committed, floorOf(read(CACHE).floor));
}

/** "4,500+" */
export const userFloorText = () => `${userFloor().toLocaleString('en-US')}+`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const before = userFloor();
  try {
    const res = await fetch(SOURCE, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const floor = floorOf((await res.json())?.quranwall?.downloads);
    if (floor > before) {
      mkdirSync(dirname(CACHE), { recursive: true });
      writeFileSync(CACHE, JSON.stringify({ floor }) + '\n');
    }
  } catch (e) {
    console.warn(`user-count: ${SOURCE} not read (${e.message}), keeping the last known number`);
  }
  console.log(`user-count: ${userFloorText()}`);
}
