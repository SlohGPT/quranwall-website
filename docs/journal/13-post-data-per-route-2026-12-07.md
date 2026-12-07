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

## Later the same evening: a failed route chunk no longer blanks the page
Karol answered the open point above with "Yes, add it".

**What was found**
- The live host answers 404 (an HTML page) for a chunk from an earlier deploy. Checked on the live site right after this deploy: the post page chunk of the deploy before it returns 404, the current one returns 200. So the case is real: a reader whose tab stays open across a deploy, then clicks to a page whose code is not loaded yet.
- The entry chunk changes with almost every code deploy, and every route chunk imports it, so every route chunk gets a new name on those days. Post data chunks import nothing; a post's chunk only changes name when that post is edited.

**What was decided, and why**
- **Not the `vite:preloadError` event.** Stopping that event leaves React with an empty module and a new error. The fix wraps `React.lazy` instead: `lazyPage()` in `src/lib/chunk-fallback.ts`.
- **One rule for page code and post data.** When a chunk cannot be fetched:
  - after a route change, the browser loads the target URL as a full page. The prerendered page shows its content without any chunk, and a fresh page asks for the files of the current deploy;
  - if the document was itself loaded as that URL, nothing happens and its server HTML stays. That is the loop guard: a chunk that keeps failing can cause one full page load, never a second.
- The page a document was loaded as is read from the browser's navigation timing entry, which client-side route changes do not alter. A browser without it (Safari before 15) keeps what is on screen and does not reload.
- With no network at all, the full page load shows the browser's own offline page, as any link does.

**What was built**
Commit `a6092ed`, merged to main as `e5cfa9b` (`--no-ff`, author SlohGPT), pushed 2026-12-07 evening, outside the machine's windows.
- `src/lib/chunk-fallback.ts` (new): `failedChunkFallback()` and `lazyPage()`.
- `src/App.tsx`: the nine lazy routes use `lazyPage()`.
- `src/lib/posts.ts`: post data uses the same helper; its behaviour is the same as in the first commit.
- Sizes: the shared `index` chunk is 154.73 kB (45.06 kB gzip), 0.44 kB more; `BlogPost` is 60.62 kB (19.22 kB gzip).

**How it was verified**
- **Seven route cases in headless Chrome, requests failed on purpose:**
  - a route chunk fails once (network error), and answers 404 once (as after a deploy): one full page load, the target page shows and hydrates;
  - home to `/features`, and `/blog` into a post, with the page code answering 404 once: the same;
  - a target URL with a `#fragment`: reloads and keeps the fragment;
  - a route chunk that always fails: one full page load, server HTML shown, no second load;
  - a first load whose chunk always fails: server HTML kept, no error, no reload.
- The three post-data failure cases and the 16 hydration checks from earlier pass again.
- Built HTML: all 21 files equal to the live build of `06a5056`, inside `#root` and in the `<head>` once asset hashes are ignored.
- Gates, exit codes read from logs: typecheck, build (20 pages), `lint-facts` `--diff` and `--dist` (0 FAIL, 0 WARN), corpus export, `npm run gates` (0 FAIL, the same 4 WARN), `link-graph --dist`, `test:engines`, `ayah-data check --app`. All exit 0.
- After the push: Vercel status `success` on `e5cfa9b`; six live pages byte-equal to the local build; `link-graph --live` exits 0; `/blog`, `/features` and one post hydrate on the live site with no error.

**Still open:** nothing from this task. The "Still open" point above is closed by this section.

## For the sister sites
Asked for by the hub session the same evening, so each sister site can check after its languages work.
- **Which file:** the routes file with the `React.lazy` pages (here `src/App.tsx`). The fix is one new file, `src/lib/chunk-fallback.ts` (about 50 lines, needs only React).
- **The fault:** the host answers 404 for a chunk from an earlier deploy. A reader whose tab stayed open across a deploy clicks to a page whose code is not loaded yet, the import fails, no error boundary catches it, and the whole page goes blank.
- **How to see it:** serve the build with a static server (not `vite preview`), block one route chunk in headless Chrome, click a link to that route. A blank `#root` means the site has the fault.
- **The fix:** copy `chunk-fallback.ts` and change `lazy(` to `lazyPage(` in the routes file. After a route change a failed chunk then causes one full page load of the new URL; if that page's chunk fails too, the server HTML stays and nothing reloads again.
- **Keep in mind:** every new lazy route must use `lazyPage()`. The built HTML does not change, so the proof is the same as here: `#root` byte-equal before and after, gates exit 0, a live check after the deploy.
