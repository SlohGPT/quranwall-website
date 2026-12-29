/**
 * The real number of first downloads of QuranWall: https://notewall.info/user-counts.json (field quranwall), in two forms.
 * - Believers ("4,529 believers" on the home page): the number itself, one less when it is even, so it is always odd and
 *   never above the truth (Karol, 2026-12-29). facts.downloadsExact is the last one known when it was committed.
 * - Floor ("4,500+", blog texts and facts): rounded down to the hundred; facts.downloadsFloor is the last one committed.
 * Run as a script (first step of the build) it asks once and keeps bigger numbers in node_modules/.cache, so no tracked
 * file changes. The numbers never go down, and a failed request changes nothing.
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

const believable = (n) => Number.isInteger(n) && n > 0 && n <= 10_000_000;

/** A downloads figure rounded down to the hundred, or 0 for anything that is not a believable one. */
export const floorOf = (n) => (believable(n) ? Math.floor(n / 100) * 100 : 0);

/** The biggest odd number that is not above the figure, or 0 for anything that is not a believable one. */
export const oddOf = (n) => (believable(n) ? n - (n % 2 === 0 ? 1 : 0) : 0);

export function userFloor() {
  const committed = Number(String(read(join(ROOT, 'src/data/facts.json')).downloadsFloor ?? '').replace(/\D/g, ''));
  return Math.max(committed, floorOf(read(CACHE).floor));
}

/** The number the home page shows, always odd: 4529 */
export function believers() {
  return Math.max(oddOf(read(join(ROOT, 'src/data/facts.json')).downloadsExact), oddOf(read(CACHE).exact));
}

/** "4,500+" */
export const userFloorText = () => `${userFloor().toLocaleString('en-US')}+`;

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const before = { floor: userFloor(), exact: believers() };
  try {
    const res = await fetch(SOURCE, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const n = (await res.json())?.quranwall?.downloads;
    const now = { floor: Math.max(before.floor, floorOf(n)), exact: Math.max(before.exact, oddOf(n)) };
    if (now.floor > before.floor || now.exact > before.exact) {
      mkdirSync(dirname(CACHE), { recursive: true });
      writeFileSync(CACHE, JSON.stringify(now) + '\n');
    }
  } catch (e) {
    console.warn(`user-count: ${SOURCE} not read (${e.message}), keeping the last known number`);
  }
  console.log(`user-count: ${believers().toLocaleString('en-US')} believers, floor ${userFloorText()}`);
}
