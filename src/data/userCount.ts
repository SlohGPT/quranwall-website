import facts from './facts.json';

// Today's number of first downloads, rounded down to the hundred. vite.config.ts puts it in at build time
// (scripts/user-count.mjs); it is never a request from the server or the browser.
declare const __DOWNLOADS_FLOOR__: number | undefined;

export const DOWNLOADS_FLOOR: number =
  typeof __DOWNLOADS_FLOOR__ === 'number' ? __DOWNLOADS_FLOOR__ : Number(facts.downloadsFloor.replace(/\D/g, ''));
