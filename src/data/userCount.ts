import facts from './facts.json';

// Today's number of first downloads, always odd and never above the real one. vite.config.ts puts it in at build time
// (scripts/user-count.mjs); it is never a request from the server or the browser.
declare const __BELIEVERS__: number | undefined;

export const BELIEVERS: number = typeof __BELIEVERS__ === 'number' ? __BELIEVERS__ : facts.downloadsExact;
