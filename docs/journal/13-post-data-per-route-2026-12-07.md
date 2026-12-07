# 13 — Post data per route: one chunk per post, 2026-12-07

Public repo: bands and direction words only, no raw numbers. The sizes below are file sizes of the site's own JavaScript.

## What was asked
A follow-up from journal 12, started by Karol on 2026-12-07 with "Do this task here: quranwall: load post data per route, not in the bundle".

The brief: every post's JSON is loaded eagerly by `src/lib/posts.ts`. Change it so a post's data loads only on that post's route. The prerender must still write full static HTML for every post, and hydration must not flash or mismatch. The blog index and the related-post blocks keep working from `src/data/blogPosts.json`. `AyatBlock.tsx` and `scripts/ayah-data.mjs` stay untouched. All post URLs, titles and structured data stay the same in the built HTML.

## What was found
- **A correction to journal 12 and to the task card.** They said every page downloads all posts. That was wrong. `src/lib/posts.ts` is imported only by the post page, so the posts sat in the `BlogPost` chunk. Only post pages paid for it; the home page, `/blog`, `/features` and the tool did not.
- Before the change a post page loaded `BlogPost` at 202.87 kB (58.76 kB gzip), with all 11 posts inside. Every new post made every post page heavier, and the whole-surah pages in the queue (p47, p50) are the heaviest posts yet.
- **Test trap.** `vite preview` answers `/blog/<slug>` with the home page HTML. React then reports hydration error #418 on every page, old build and new build alike. It is the test server, not the site. Hydration tests need a server that maps `/a/b` to `a/b/index.html`, as the host does.
- **Found on the way, not fixed (older than this change).** If a lazy route chunk cannot be fetched during a route change, the page goes blank. Seen on the old build with the `/blog` chunk blocked: the page was left empty. Nothing on the site listens for a failed chunk. It can happen to a reader whose tab stays open across a deploy.

## What was decided, and why
- **One chunk per post.** `import.meta.glob` without `eager` gives one small JavaScript file per post. A post page loads `BlogPost` plus its own post.
- **No flash on first load.** `scripts/prerender.mjs` adds one `modulepreload` line for the post's data chunk to the post's `<head>`, so the data arrives with the page code. `readPost()` suspends until the data is there, and React keeps the server HTML on screen while it waits.
- **No flash on a route change.** The router keeps the old page until the next post's data has loaded, then swaps.
- **The server renders in one pass.** `src/entry-server.tsx` loads the route's post before it renders. A missing post chunk in the Vite manifest stops the prerender with an error.
- **If a data chunk cannot be fetched** (no network, or a deploy replaced the file while the tab was open):
  - on a route change the browser does a full page load of the post's own URL, because the prerendered page holds the whole post;
  - on a first load the server HTML stays on screen as it is;
  - nothing retries in a loop and nothing goes blank.
  My first version got this wrong: it kept the old post on screen under the new URL and fetched again and again. The failure test caught it before the commit.
- **Not done on purpose:** the blank page for failed *route* chunks (above) is older and site-wide. It is listed under "Still open".
- **One small cost.** Going from a page that is not a post (say `/blog`) into a post now takes two requests in a row: the post page code, then the post's data. On a direct visit both load together.

## What was built
Commit `26f3b78`, merged to main as `06a5056` (`--no-ff`, author SlohGPT), pushed 2026-12-07 about 20:10 CET, outside the machine's windows.

- `src/lib/posts.ts`: lazy loaders, a small cache, `readPost(slug)` for rendering, `preloadPost(slug)` for the server. `allListings`, `getListing`, `getRelated`, `getPillarFeatured` and `allSlugs` are unchanged.
- `src/pages/BlogPost.tsx`: reads through `readPost()`. The listing check comes first, so an unknown slug never waits on a chunk.
- `src/entry-server.tsx`: `render()` loads the route's post first.
- `scripts/prerender.mjs`: the extra `modulepreload` line on post pages.

**Sizes, before and after** (client JavaScript, raw and gzip)

| File | Before | After |
|---|---|---|
| `BlogPost` chunk (post page code) | 202.87 kB (58.76 kB gzip), all posts inside | 60.88 kB (19.32 kB gzip), no posts inside |
| One post's data | inside `BlogPost` | 7.92 to 18.65 kB (3.22 to 6.07 kB gzip) |
| A post page in total, on top of the shared code | about 203 kB (59 kB gzip) | about 69 to 80 kB (23 to 25 kB gzip) |
| `index` (shared) | 154.28 kB (44.83 kB gzip) | 154.29 kB (44.83 kB gzip) |
| `vendor-react` (shared) | 176.03 kB (57.76 kB gzip) | unchanged |

So a post page downloads 123 to 134 kB less JavaScript (33 to 36 kB less over the wire), and a new post no longer adds weight to the other post pages.

## How it was verified
- **Built HTML, before against after, all 21 files** (20 pages and `404.html`): everything inside `<div id="root">` is byte-equal in 21 of 21. The `<head>` is equal in 21 of 21 once asset hashes are ignored, apart from the one added `modulepreload` line on each of the 11 posts. Titles, canonicals and structured data are the same.
- **Hydration in headless Chrome, all 11 posts:** the server's `<h1>` node is kept (no re-render), no moment without an `<h1>`, no console message, no exception, and each page fetches only its own post chunk. The same on a slow network, where the page code takes many seconds to arrive.
- **Route changes:** post to post fetches exactly one post chunk and the old page stays until the swap; back fetches nothing; an unknown slug shows the 404 view and fetches nothing; `/blog` to a post fetches the page code and one post chunk.
- **Failure cases** (requests failed on purpose): the chunk fails once on a route change: one full page load, then the post, hydrated. The chunk always fails on a route change: one full page load, server HTML shown, no loop. The chunk always fails on a first load: server HTML kept, no error, no reload.
- **Gates, each with its exit code read from a log:** `npm run typecheck`; `npm run build` (20 pages prerendered); `lint-facts` with `--diff` and `--dist` (0 FAIL, 0 WARN); `npm run corpus:export`; `npm run gates` (dedupe 0 FAIL; page checks 0 FAIL, the same 4 WARN as before on older posts); `link-graph --dist`; `npm run test:engines`; `node scripts/ayah-data.mjs check --app`. All exit 0.
- **After the push:** Vercel status `success` on `06a5056`. Three live post pages and four other live pages are byte-equal to the local build; the live post pages' `#root` is byte-equal to the build before the change; the live `BlogPost` chunk and data chunks return 200 at the sizes above; a typo URL returns 404; `link-graph --live` exits 0; two live post pages hydrate in headless Chrome with no error.
- No IndexNow ping: no page's content changed.

## Still open
- **Failed route chunks blank the page** (older than this change, every lazy route). A small handler for Vite's `vite:preloadError` event that does a full page load of the target URL would fix it for all routes. The test scripts from this session show how to prove it: block a chunk in headless Chrome, click a link, look at the page.
- Nothing else from this task. The three points for the hub in journal 12 "Still open" stand, minus the first one, which this entry closes.
