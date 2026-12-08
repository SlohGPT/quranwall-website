# QuranWall SEO Strategy — v1 (2026-11-16), v3 re-aim 2026-11-16 (numbered to match FaithWall's v3; QuranWall had no v2), v4 pace and quality gates 2026-12-06

**Who reads this:** the autonomous daily content agent, the merge gate, the weekly refresh task, and Karol. This file sets direction; `src/data/seo-priorities.json` sets the day-to-day work order. This repo is public — describe search performance qualitatively and never paste raw Search Console clicks, impressions, or CTR numbers into this file, commit messages, queue notes or post content. Positions described in words ("bottom of page 1", "mid page 1") are fine.

**What this version is:** the first strategy for quranwall.com, ported from the NoteWall and FaithWall SEO machines and re-aimed at a Quran-on-the-Lock-Screen app. It is built from the site inventory, the live App Store listing and live SERP, competitor and Google-autocomplete research done on 2026-11-16. **The Search Console baseline was set on 2026-11-23** (v3: access was granted on 2026-11-16; Google backfilled only from mid-November, so the first data is thin and sits inside the November 2026 core update rollout). Nothing in this file or the queue is ranked on clicks or impressions yet, and nothing here claims the site is gaining or losing traffic; later weekly refreshes compare against this baseline.

**What changed in v4 (2026-12-06):** Karol asked for one SEO and GEO machine for all six app sites. Two things change here. The pace: the cap of 2 new posts a week is retired, and the index governor sets how many new posts a run may write, from how much of our recent work Google has indexed (§5 Pace). The quality: every new post starts from a SERP brief, and a duplicate check and page checks run before every merge, as FAILs (§5 Quality gates). The same three engines run on all six sites, byte for byte: `scripts/index-governor.mjs`, `scripts/dedupe-check.mjs` and `scripts/page-checks.mjs`. FaithWall holds the canonical copies and their manual (`docs/seo-engines/README.md` in the faithwall-website repo); nobody edits them here. The plan is `docs/machine-v4.md` in the SEO hub repo (seo-command-center). Where an older line here says otherwise, v4 wins.

**What changed in v3 (2026-11-16, same day, after the FaithWall cross-site review).** Where an older section below says otherwise, v3 wins.
- **Discovery is the real problem, not ranking.** On 2026-11-16 URL Inspection showed only the home page indexed; the rest of the sitemap was either "discovered, not indexed" or unknown to Google. Google read the sitemap without errors. The fixes go first, all on-site:
  - unknown URLs return a real 404 (a prerendered `404.html` with noindex; the catch-all rewrite that answered 200 is gone)
  - the prerender strips NUL bytes (React 18 can emit them when Arabic straddles a stream chunk)
  - the home page links /features and the three money posts in its body, not only in nav and footer
  - every new post gets day-one in-body links (§4 rule 8)
  - Request Indexing, once, from 2026-11-17, for /features and the three money posts (Karol's account). Read the outcome at day 14 (2026-12-01) and day 28 (2026-12-15) from the Monday `npm run gsc-inspect` run. Never repeat the request.
- **The listing wins, site-wide, now.** The 2026-11-16 manual pass rewrote every product-fact claim the live listing doesn't support. That covers the site, the posts, `llms.txt` and the blog skill (the skill's edits wait for Karol's OK in TODO-KAROL.md). It superseded queue items p1–p4, p6 and p7. Since 2026-11-20 the app code (`docs/app-knowledge/`) outranks the listing wherever they differ (one edition per ayah, per-ayah recitation, iOS 16 for the wallpaper).
  - Structured data: Organization and WebSite stay site-wide.
  - A single MobileApplication node sits on Home only, with "iOS 15.0 or later" and an offer of price 0 (no offer description: the site states no pricing).
  - There is no aggregateRating, on purpose: Google bars ratings copied from another site, and the cost is Software App rich-result eligibility. Don't add one.
  - Social proof (p5) keeps its 2026-11-23 grace window.
- **Outreach is RETIRED.** Karol, relayed by the FaithWall session: "we will not get other websites to link us". That retires:
  - Play 5 and §8
  - the `outreach-prep` and `citation-audit` item types (p13–p15 are closed)
  - the reviewer offer code
  - the §8 monitoring pass

  When no queue item is eligible, the daily run does nothing. The brand query stays as measurement only.
- **New posts only through the demand test** in §5. A new post needs evidence of demand, no page of ours already ranking for it, product fit, and an information-gain line written before drafting.
- **Ramadan readiness, on-site (p17).** Refresh the money posts and the home page for Ramadan intent, and have them indexed by mid-January 2027. Ramadan 2027 is expected to begin around 8 February 2027; it depends on the moon sighting, so check the date in January.
- **Languages: English only for now; Turkish has a trigger, not a date (2026-11-16).** Turkey is QuranWall's largest install market. Queue item p18 ("Turkish go/no-go", gated, checked weekly by the refresh from 2026-12-15) goes only when all three hold: (a) at least 8 of the 16 sitemap URLs are indexed; (b) Karol has a Turkish reviewer who knows Islamic terminology; (c) Karol has picked the quote policy (Diyanet permission for its translation, or reference-only pages). The pilot is three pages (`/tr`, `/tr/kilit-ekranina-ayet-nasil-eklenir`, `/tr/ayet-widget-iphone`), run in a manual session with the reviewer; the `qw-web-tr` token is added then, hreflang links only true equivalents, and the read-out comes 8 weeks after indexing. Ramadan 2027 (expected from about 8 February) is a bonus, with no seasonal Turkish URLs. Other languages: Arabic no (revisit from 2027-04); Indonesian after Turkish shows a result; Malay and Urdu blocked until the listing has those locales; French no. **Money test before any translated post (2026-11-16, from the ASO revenue audit):** a translated post pays only if its clicks beat the English post's by more than the per-customer value ratio times the translation-effort ratio. On the audit's numbers, a Turkish post must out-click a US-audience English post several times over, and an Arabic one by even more. Turkey converts about as well as the US; its lower value comes from local App Store prices. The listing has no Portuguese, Malay or Urdu locale, so a post in those languages would land on an English listing; adding a locale is an App Store change, planned from the ASO repo on Karol's OK. The figures stay out of this public repo; see the ASO repo, `docs/journal/04` and `docs/journal/04-audit-record/07-country-value-for-web-languages.md`.
- **Judge the site on Campaigns and Web Referrer, not App Store search ranks.** QuranWall's US App Store search ranks all stepped down on 2026-10-08 with no edit on our side (FaithWall moved the same day). That is an App Store effect, not a site effect.


---

## 1. Positioning & Moat

QuranWall is an iPhone app by Karol Billik (App Store id 6781802080; the live listing is titled "Quran Widget: QuranWall", subtitle "Muslim Dua, Ayat & Daily Islam") that places an ayah from the Quran on the Lock Screen wallpaper and in a Home Screen widget, with the ayah in Uthmani Arabic or a translation (11 editions, 10 languages; resolved 2026-11-20 from the app code: one edition per ayah, never Arabic beside a translation, and the site follows the app), customisable backgrounds, fonts and colours (or your own photo), all 114 surahs searchable, no ads, no account, and Quran text that works offline. (Pricing: never stated anywhere on the site, llms.txt included; legal pages only.) It is not a prayer-times app, a tafsir app or a memorisation tool. Audio (resolved 2026-11-20 from the app code): the app has read-along recitation per ayah (Mishary Alafasy, word highlight, speed and repeat, first play needs internet), not a full-surah player, so the site may state it plainly and never says QuranWall has no audio. The site's search moat is the intersection {Quran, ayah, verse, dua, dhikr} × {lock screen, wallpaper, widget} × {iPhone}.

Why we can win, structurally:

- **Query-product fit.** For "quran verse on iphone lock screen" and the widget phrasings, QuranWall is the literal answer, not an adjacent one.
- **Thin editorial competition.** On 2026-11-16 the results for the lock-screen and widget phrasings ("quran lock screen widget", "quran verse lock screen iphone", "daily ayah wallpaper iphone") were almost entirely App Store listings and their aggregator mirrors; no editorial how-to or roundup page ranked for them. The independent Muslim-app roundups that exist (Ayah, Quran.com, Tarteel, Muslim Pro, Athan) cover reading, memorising and prayer times and never mention a Lock Screen verse app. An honest developer's page with real setup detail can win on trust.
- **A real author.** Karol's Person schema, the About page and the AuthorBio are load-bearing; nothing publishes under a house name.
- **AI answers are a brand channel first.** Self-contained, quotable passages near the top of every page are an asset; third-party validation (§8) is what wins the recommendation.

Structural ceilings and honest constraints:

1. **App Store listings occupy the money queries**, and the category is crowded: a dozen-plus Quran widget apps (for example Quran Widgets: Verses & Duas with roughly six thousand ratings, Wird, nur, Ayat, Quran Quotes Widget, Quran Focus) against a listing with two ratings. Target: the top editorial result, not the top listing. Never claim QuranWall is the only app that does this (§5, §7).
2. **The site is new and unmeasured.** The 8 existing posts date from June and July 2026; whether Google has indexed or ranked them is unknown until Search Console access exists. Indexing speed, not content, may be the first bottleneck.
3. **Free intent mismatch.** Queries such as "quran wallpaper for iphone free" are answered honestly (name that many wallpaper apps are free; say nothing about QuranWall's own pricing, the App Store shows it), and those pages are judged on clicks to the money pages, not on installs from the "free" query.
4. **Religious-accuracy exposure.** A wrong ayah, a misquoted translation or an unsourced hadith does more damage on this site than a thin page does. The accuracy rules in §7 are hard gates, not style advice.
5. **Legacy claims debt.** The 8 existing posts, the site components and the old skill text carry claims that the live listing contradicts or cannot back (free, a monthly plan, "the only app", invented-looking social proof, a mislabelled phone-checks statistic, two verse blocks that are not word-for-word). That debt is cleaned up before anything is built on it (§9, queue p1–p7).

Strategy in one sentence: **fix what the site states wrongly, turn the install-intent pages we already have into the best editorial answer for Quran-on-the-Lock-Screen queries, build one honest comparison layer instead of per-competitor pages, and start the off-site layer the site has never had.**

## 2. Content Pillars, Ranked by Strategic Value

Cluster slugs (used by `seo-keywords.json`, `src/types/blog.ts` and the blog skill) are unchanged. No topic-hub pillar pages are routed yet (`pillars.json` and `comparisons.json` are empty); this version does not add them. Revisit when a cluster holds four or more posts worth linking from one page.

1. **daily-quran-lock-screen — the moat and the install-intent core.** Hosts /blog/quran-verse-iphone-lock-screen (the product itself), /blog/quran-focus-mode-iphone, the home page and /features. Demand evidence (autocomplete, 2026-11-16): "quran lock screen widget", "quran verse widget iphone", "daily quran verse widget iphone", "quran verse lock screen app", plus a separate wallpaper family ("quran wallpaper iphone", "quran verse wallpaper iphone"). Status: defend and deepen (queue p8, p11), one new wallpaper-intent post only after the correctness and depth items (p16).
2. **muslim-app-comparisons — the money layer.** /blog/best-islamic-lock-screen-app-iphone, /blog/best-muslim-app-for-iphone-2026. The format (QuranWall first, with disclosure) is house rule, but today these pages compare QuranWall only with apps that do other jobs. Next: a same-job comparison with real Quran widget apps read from live listings (p6, p9, p12). No per-competitor pages (§7, §9).
3. **dua-and-dhikr-iphone — adjacent demand, product fit absent for the widget.** /blog/best-dhikr-app-for-iphone and /blog/how-to-set-dhikr-reminders-iphone. "dhikr widget iphone" has named demand, but the app has no dhikr, tasbih or counter widget (confirmed absent in the app code 2026-11-20), so no dhikr-widget page, ever, unless the app ships one. Status: refresh and internal links, not volume.
4. **muslim-productivity-iphone — soft-sell trust content.** /blog/muslim-morning-routine-iphone. Low sales temperature; it carries the most sensitive wording (a Prophetic-practice claim with no source, queue p1).
5. **quran-study-tools-ios — mostly a product mismatch.** /blog/quran-reading-plan-app-iphone. QuranWall has no tafsir, tajweed, hifz or learning tools (read-along recitation per ayah exists, but it is not a study tool, so audio-recitation-app keywords are bank keywords with a caveat, not a study-tools page), so bank keywords in that family are `blocked` with a reason and are not written.

**Evidence the install-first ranking rests on (public App Store side, 2026-11-16):** the App Store results for "quran lock screen" and "quran widget" are dominated by widget apps with thousands of ratings, which shows the demand is real and contested; the brand query "quranwall" returns QuranWall's own listing first. No Apple Ads or Search Console evidence exists yet.

## 3. The Strategic Plays

### Play 1 — Own the "Quran on the Lock Screen" install intent
/blog/quran-verse-iphone-lock-screen is the page that is the product. Depth-pass it toward the widget phrasings (p8), with an answer-first passage, a widget-versus-wallpaper explanation sourced to Apple's iPhone User Guide, listing-backed facts about what QuranWall shows, and an honest "other apps do this too" paragraph. The widget phrasings share 9 of about 19 top results with the lock-screen phrasing in the 2026-11-16 spot-check, so they belong on this page, not on new URLs.

### Play 2 — The comparison layer, built honestly
One roundup (/blog/best-islamic-lock-screen-app-iphone, p9) owns the "best / alternatives" intent so there are never per-competitor pages; the broader /blog/best-muslim-app-for-iphone-2026 (p12) is kept factually current. Every competitor fact is read from the live US listing the same day. QuranWall ranks first with a bias-disclosure line near the Quick Answer. The false "only app" superlatives come out first (p6).

### Play 3 — Correctness before ranking
Queue p1–p7 fix what the site gets wrong: verse accuracy and translation naming (p1), the phone-checks statistic (p2), "free" and plan claims on the site and in the posts (p3, p4), unverifiable social proof (p5), the false uniqueness claim (p6) and the structured data (p7). These outrank every ranking item; a page that is wrong should not be promoted.

### Play 4 — Answer-first passages for AI answers and snippets
The home page and /features get one quotable, listing-backed positioning passage each (p11). This is the cheap way to be citable for "quran widget iphone" while the off-site layer is built.

### Play 5 — Brand and off-site layer (§8) (RETIRED 2026-11-16, v3)
The brand query "quranwall" is the KPI; every placement and review feeds it. The agent researches and drafts; Karol sends.

## 4. Internal Linking Doctrine

**Money pages, in order:** 1. / (home) · 2. /blog/quran-verse-iphone-lock-screen · 3. /blog/best-islamic-lock-screen-app-iphone · 4. /blog/best-muslim-app-for-iphone-2026 · 5. /features · 6. /blog/best-dhikr-app-for-iphone

**Rules (all idempotent — "ensure exactly one", add only if absent):**
1. Every post keeps the blog-skill baseline: 2–3 in-body links to other posts, relative paths starting with `/`, no `/{cluster}` or `/compare` URLs (not routed).
2. Lock-screen how-to posts link /blog/quran-verse-iphone-lock-screen once in the first half; comparison posts link the how-to they depend on once. Rotate at least four anchor texts; no single anchor above 40% of a page's incoming internal links.
3. Cap: at most 5 in-body links per post (the App Store CTA is separate). At cap, replace the weakest generic link; never go below 2.
4. Money pages are never dead ends: every post ends with the CTA block and links onward; the home page links the money posts (p10).
5. Pillar and money-page links go in the first half of the body for how-to posts. Never inside a Quick Answer, the first paragraph or the CTA block.
6. One canonical URL per query. No redirects exist yet; if one is added, never link the redirected slug.
8. **(v3) Day-one links.** Every new post gets in-body contextual links from at least two already-indexed pages in the same commit, within the rule 3 cap. On a site Google barely crawls, a post nobody links to stays unknown.
7. Baseline on 2026-11-16 (in-body inbound links between posts): best-dhikr-app-for-iphone, best-muslim-app-for-iphone-2026 and quran-reading-plan-app-iphone have none; best-islamic-lock-screen-app-iphone has one; the home page links no post. p10 fixes that.

## 5. Content Standards

- **Depth doctrine: consolidate and deepen before creating.** Before any new URL, ask whether an existing page should own the intent. The site has 8 posts; the queue deepens and corrects them before adding URLs.
- **Cadence: the daily run produces work, not necessarily a URL.** New posts come at the pace the index governor allows (§5 Pace below; the cap of 2 a week is retired, v4 2026-12-06; Karol's manual posts count, because the governor counts every post on the site) and only when the queue holds nothing ranked higher. Most days go to correctness fixes, depth-passes, refreshes, internal links and off-site drafts.
- **(v3, 2026-11-16) The demand test replaces the cadence rule above for new posts.** A new post ships only if all four of these hold, and the item records each one qualitatively:
  - **(a) Evidence of demand.** Our own Search Console data, Google autocomplete or a recurring forum question (Reddit counts) shows people search the phrase. Autocomplete proves demand, never volume: it is fetched only through `npm run kw -- expand`, capped at 15 a day for the site. Never write or invent a search volume.
  - **(b) No page of ours already ranks for it.** Check blogPosts.json, the root pages and the refresh's data; extend the ranking page instead.
  - **(c) Product fit.** The topic ends naturally at an ayah on the Lock Screen or Home Screen widget, which QuranWall makes.
  - **(d) Information gain, named before drafting.** One line that names what the post adds that the current top results lack, and where it comes from. If no line can be written, drop the topic and note why.
  - Day-one links (§4 rule 8) go in the same commit.
  - **(v4, 2026-12-06) The SERP brief comes first.** Every new post starts from a short brief saved as `src/data/briefs/<slug>.json` (blog skill Step 2b), in the one format all six sites use since wave 2 (FaithWall's): the keys `query`, `page_types`, `must_answer`, `sub_questions` (3-5), `gap` (point d), `app_fact` and `written`, plus optional `sources` (at most 5). The page checks reject any other key, so the outline template id, the SERP-overlap count and other notes go in the queue item's EXECUTED line. Read the top results with WebSearch and WebFetch, take the questions from the cluster record and People Also Ask, and never script Google or chat apps; no word counts and no copied text. The title holds the query's main words, at least two H2s answer the sub-questions, the Quick Answer is at most 60 words, and the outline template differs from the last three posts. The weekly refresh keeps at least 8 eligible pending items with depth-pass, refresh, ctr-fix and internal-link items, never by pulling a new-post not_before forward.
- **Pace: the index governor (v4, 2026-12-06; replaces the cap of 2 a week).** `scripts/index-governor.mjs` checks how many of the posts published 4 to 28 days ago Google has indexed (URL Inspection), and picks a tier:
  - **young:** the site's first post is under 6 weeks old, or there is no Search Console access. At most 1 a day and 4 in any 7 days. The site leaves this tier after two weekly reads in a row at 70% or more.
  - **hold:** under 50% indexed. No new posts: do depth, refresh or internal-link work, and list the unindexed URLs for Request Indexing.
  - **slow:** 50-69% indexed, or fewer than 3 posts in the window. At most 1 a day and 3 in any 7 days.
  - **normal:** 70% or more. 1 a day.
  - **fast:** 85% or more, posts for 90+ days, and 70% or more of the posts 28-56 days old have impressions. 2 a day.
  - **brake:** set by the weekly refresh when impressions per indexed page fell two weeks in a row after a confirmed Google core or spam update. No new posts until a person clears it.
  - Every daily run calls the governor first. The queue order still decides the work; the governor only caps new posts. A new-post item that comes up is written only while the allowed number is above 0, and in the fast tier a second eligible new-post item may follow in the same run. When the number is 0, the run passes over new-post items (it does not close them) and takes the next eligible item of another type. The governor counts every post on the live site, so Karol's manual posts use up the same allowance.
  - The weekly refresh supplies new-post items up to the tier's 7-day cap, each passing the demand test above, and ranks them by §6 and §9 (depth and correctness first). The staggered not_before dates of the queued posts stay as the supply plan; the governor, not a date, sets the pace.
  - The rate and the counts stay in the private folder (`~/.claude/quranwall-gsc/governor.json`). They never go into this repo, a commit, a TODO line or post text. The governor prints only the tier and the allowed number.
- **Quality gates (v4, 2026-12-06).**
  - **The duplicate check, `scripts/dedupe-check.mjs`:** FAIL on the same topic as a post on this site, a copied passage from any of our sites, or the same heading outline as one of the last 20 posts here or the last 50 across our sites. Its thresholds are calibrated so that no existing pair fails.
  - **The page checks, `scripts/page-checks.mjs`:** robots that allow snippets and large image previews; honest dates (`dateModified` moves only when the text changed); the Quick Answer first, at most 60 words; Article with a Person author plus BreadcrumbList; alt text, and an og:image at least 1200 px wide; the brief's format and coverage (a new post without a brief FAILs).
  - Both run in the daily run before it pushes (`npm run gates` on `dist`) and in the merge gate as FAILs. They judge only new and changed posts: an older post never fails for what it already had. Varied outlines: the blog skill keeps several outline templates and picks one the last posts did not use.
  - After each deploy, the merge gate exports the live posts to `~/.claude/seo-corpus/quranwall.jsonl` (`npm run corpus:export`, outside the repo). The sister sites' duplicate checks read that file, and ours read theirs.
  - The engines change only in a manual session, as a new FaithWall version copied here byte for byte (sha256 checked). The merge gate rejects a branch that changes them or adds a `src/data/dedupe-allow.json` (QuranWall has none). Never run `--calibrate` here: only FaithWall calibrates, and the limits are shared.
  - **Autocomplete is proof of demand, never a volume.** Every autocomplete lookup goes through the keyword engine (`npm run kw -- expand`), which holds the one allowance: at most 15 requests per site per day (11 US, 2 Turkey, 2 Indonesia), 1.5 seconds apart, stopping at the first error or block, each result dated by its original fetch. Never call suggestqueries any other way. Never write or invent a search volume. Turkish and Indonesian results are market signals for the p18 go or no-go, never content.
  - **Keyword engine and cluster map (2026-11-16).** Demand research runs through `scripts/keyword-research.mjs`, the same script on all three sites, with settings in `src/data/kw-config.json` and the how-to plus clustering rubric in `keyword-research/README.md` (at the repo root, because `docs/` is Karol's journal and the machine never writes there). It runs locally only, never in the cloud run and never in the daily autopilot. Search Console stays the best evidence. Bing impressions (once Karol creates a key) are evidence, never a volume. A volume appears only as a band from Keyword Planner or DataForSEO with source and date; neither is set up, and a paid source needs Karol's OK. `src/data/keyword-clusters.json` is the public cluster map: one page per cluster, one decision per cluster, qualitative evidence only. No tool page and no mood page until Karol names a licence-clear translation and a meanings reviewer (TODO-KAROL.md). One exception, made in a manual session on Karol's delegation (2026-12-03, docs/journal/08): /random-quran-verse shows verbatim text only (Tanzil Uthmani Arabic, CC BY 3.0, and Pickthall's 1930 English, public domain) and claims no meanings; it is generated and checked by `scripts/quran-data.mjs`. The machine still adds no other tool page and no mood page. New queue items carry `cluster_id`, and the weekly refresh runs `npm run kw -- check --staged` before it commits.
- **Formats that win, in order:** dated ranked-list roundups with a comparison table; how-to posts for the Lock Screen; trust-building explainers (low sales temperature).
- **Decision-page furniture** on every comparison/roundup: dated title, bolded Quick Answer naming QuranWall in sentence one, comparison table, visible FAQ block, visible updated date, bias-disclosure line ("QuranWall is our app, so it is ranked first; this is the honest case").
- **Length:** the blog skill's 800–1,100 words for new posts; depth-passes may exceed it (depth = more real sub-questions answered, never padding).
- **Effort signals (mandatory):** every new or refreshed page carries at least two things a scraper cannot fake: a first-party fact read from the live App Store listing (languages, surah count, offline, no ads, minimum iOS), a verbatim Apple Support or iPhone User Guide citation with attribution and the Settings path, an original screenshot that already exists in the repo, or a named-author judgment call by Karol Billik with stated reasoning. Test: "would this be expensive for someone else to fake?"
- **Device-less runs (mandatory, outranks the two-signal minimum).** The autopilot has no iPhone. It must **never** write a first-person testing, timing or device-behaviour claim ("we tested", "I timed", "setup takes 60 seconds"). If a page needs device evidence it uses what it can honestly source and writes the needed device check as a dated line in `TODO-KAROL.md`. An unverifiable first-person claim is a hard merge-gate FAIL.
- **Freshness:** money pages get a materially true visible update monthly; roundups quarterly; dated titles roll forward each January. Version names (iOS 26) only where Apple documentation confirms the feature.
- **AEO (passage-level):** one quotable self-contained positioning sentence in the first two paragraphs; every H2 opens with a direct answer in the first 40–60 words; name entities (iPhone, Lock Screen, widget, ayah, surah) explicitly; question-phrased H2/H3s where natural.
- **Comparisons:** QuranWall ranks first where it competes (house rule, with disclosure). Competitors are framed by what they actually do; never claim QuranWall is the only app, the first, or "the only one built for the lock screen" (see §7). Name competitors only from the verified list in the blog skill plus apps read from a live listing that day.
- **Product facts (mandatory; since 2026-11-20 the source of truth is the app code as summarised in `docs/app-knowledge/`, then the live App Store listing, then `.claude/skills/quranwall-blog/SKILL.md`; where they disagree the app code wins):**
  - **What the app does (app-code-backed):** puts an ayah on the Lock Screen wallpaper and Home Screen widget (and a Lock Screen widget); resolved 2026-11-20 from the app code (the App Store listing still says a new ayah each day, a pinned favourite and Arabic beside a translation; the app wins, and the listing text is an ASO item for Karol): one edition per ayah (Uthmani Arabic or a translation, 11 editions in 10 languages, never both), no pin or favourites, a wallpaper that changes only when the user picks an ayah in the app, a widget that can auto-rotate (daily, every 8 hours or hourly) only when the user turns that on, an optional romanized line, and read-along recitation per ayah (Mishary Alafasy, word highlight, speed, repeat; first play of each ayah needs internet); write what the app does; custom background, font and colours, or your own photo; all 114 surahs, searchable by surah, ayah or keyword; no ads; no account or sign-in; the Quran text works offline (never a bare "works offline": recitation, purchases and support need internet); iPhone only (installs on iOS 15.0 or later; the wallpaper and Lock Screen widgets need iOS 16, so say both).
  - **What it does not do:** no tafsir, tajweed, hifz or memorisation tools, prayer times, qibla, AI features, journaling, Android or web app. Never write or imply otherwise. Audio is not on this list: the app has per-ayah read-along recitation ("Listen in Arabic"; resolved 2026-11-20), so never write that QuranWall has no audio; it is not a full-surah player, so never claim one.
  - **Confirmed absent in the app code, 2026-11-20 (never claim):** install through iOS Focus modes, themed verse packs (Anxiety, Patience, Gratitude, Mercy), personal duas or a dua library (the Write tab only lets a user type their own text), a dhikr or tasbih widget or counter, the "60-second setup" as a fact, pin or favourites. **Confirmed present:** no account or sign-in, no ads, no tracking prompt. Still never "no tracking", "no analytics" or "no data collected" (anonymous analytics and RevenueCat are in the app). What sits behind the subscription stays off the site. Evidence: `docs/app-knowledge/` (`site-claims.md`, `seven-answers.md`).
  - **Pricing language: none on the website at all** (Karol 2026-11-16: "we don't need to mention the pricing on the website, at all in my opinion. Like, let people download the app and then they will see and they will convert themselves."). Pages, posts, FAQ answers and the machine files never mention the subscription, paywall, trial or price (legal pages only), and never say that using QuranWall is free. "Free to download" / "Download for free" / "Free download" are allowed only at download points (App Store button, install card, hero and final CTA line), never in prose (Karol 2026-11-17). `public/pricing.md` is gone. Structured data keeps offers price 0. Never call the subscription "Premium" and never name its plans. The blog skill's "≈ $1.99/mo or $8.99/yr" line is superseded. Statements that *other* apps are free are fine when still true on their live listing.
  - **Privacy language:** claim only what the listing's privacy label and the app code support: no ads, no ad SDK, no account or sign-in, no tracking prompt, no cross-app tracking. The label lists purchase history and identifiers as collected and not linked to you, and the app uses anonymous product analytics and RevenueCat; never write "no data collected", "no analytics", "no tracking" or "verse selections stay on your device" (lint-facts enforces it). "We do not sell your data" is Karol's call (TODO-KAROL.md).
- **Honesty:** only apps verified to exist; competitor facts only when read from the live listing the same day; one real cited statistic per post with a named source and the correct year (the phone-checks figure is 186 per Reviews.org's 2026 report; the older 144 was its 2023 survey).
- **Anti-template variety (mandatory):** never reuse a cited statistic from the last 5 posts; vary Quick Answer structure, H2 phrasing, QuranWall mention placement and section-type mix between consecutive posts. Banned title openers: "Unlock", "Crush", "Conquer", "Master", "Smash", "The Ultimate Guide".
- **Schema:** FAQ rich results were retired by Google in May 2026, so FAQPage and HowTo markup buys nothing for new pages. Existing markup (home page FAQPage and HowTo) stays as long as its text is true. Posts emit Article (Karol as Person author) plus BreadcrumbList via `src/pages/BlogPost.tsx`; do not add FAQPage to new posts. **Visible FAQ content blocks remain mandatory** on comparison/roundup posts and are written as heading plus paragraphs. Structured data carries the plain canonical App Store URL, not a campaign-tagged one. Never add `aggregateRating` or `Review` markup while the listing has two ratings.

## 6. Execution Contracts & Queue Lifecycle

The daily agent works `src/data/seo-priorities.json` top-to-bottom. Contract:

1. **Pick** the first `"status": "pending"` item whose `not_before` (if present) is not in the future; skip-but-don't-close items still inside their window. Pass over (do not close) `new-post` items while the index governor allows no new post (§5 Pace, v4 2026-12-06). If none is eligible, do nothing and report (v3: the §8 monitoring pass and the fallback post from `seo-keywords.json` are retired; a new post comes only from a queued `new-post` item).
2. **Execute by type:**
   - `new-post` — full blog-skill flow (`.claude/skills/quranwall-blog/SKILL.md`) + §5 effort signals. The keyword is added to / marked in `seo-keywords.json` in the same commit; the SERP-overlap check (§7) comes first.
   - `refresh` — edit exactly the files named in notes. Bump visible updated date and `dateModified` (post JSON and `blogPosts.json`). No slug changes.
   - `depth-pass` — expand the named page toward the §5 standard: listed sub-queries, effort signals, passage-level AEO, updated tables and a visible FAQ. Word-cap exempt. Bump dates.
   - `ctr-fix` — title/meta/H1 per notes. Only on pages with large, legible, page-level demand in Search Console data; none exists yet, so none is queued.
   - `internal-links` — idempotent link edits per §4.
   - (RETIRED 2026-11-16, v3) `outreach-prep` — research and draft per §8 into `outreach/`, append a one-line pointer to TODO-KAROL.md. **The agent never sends anything, never creates accounts, never posts to communities.** Drafts are honest, specific, and disclose QuranWall is our app.
   - (RETIRED 2026-11-16, v3) `citation-audit` — web-research pass for the item's query set: who ranks/gets cited, where QuranWall is absent, what changed. Output: `outreach/targets.json` + summary in close-out notes. Qualitative only.
3. **Verify:** JSON parses; `npm run typecheck` introduces no new errors vs main; `npm run build` succeeds (it regenerates `public/sitemap.xml`: if only `lastmod` dates changed for untouched pages, restore it with `git checkout -- public/sitemap.xml`); internal links resolve; no placeholder text; no 2024/2025 dates; grep for "free", "subscription", "trial" and `$` prices (none allowed for QuranWall in posts or pages except a standalone download line; `npm run lint-facts` enforces the `pricing-mention` rule); every verse block checked against quran.com; every App Store link goes through `src/lib/app-store.ts` (code) or carries the exact `qw-web-blog` URL (post JSON).
4. **Close out in the same commit:** `"status": "done"`, `"completed": "YYYY-MM-DD"`, a one-line `EXECUTED: ...` note (deviations included). Edit the queue programmatically: `JSON.stringify(obj, null, 2) + '\n'`.
5. **Commit and push to a `claude/*` branch** (never main): `seo: {item id} — {short description}` (or `blog: {title}`). IndexNow submission happens after the merge gate confirms deploy: `npm run indexnow -- <url> ...`.
6. **Images (2026-11-18):** every new post gets a generated cover (the post's ayah on an iPhone Lock Screen) through `.claude/skills/quranwall-covers/SKILL.md`; no stock photos, no paid generators. A run without Chrome writes the cover entry, uses `/og-image.png` for now and adds a TODO line for the next local run. The template draws the in-body pictures itself at a set ratio (`src/lib/visualRhythm.ts`).
7. **Flag channel:** anything needing a human (device checks, product-fact confirmation, offer codes, sending outreach, account creation, data exports) → TODO-KAROL.md. Never silently skipped, never guessed.
8. **Weekly refresh (local task, has Search Console access once granted):** `npm run gsc-dump -- <out.json>` (property `sc-domain:quranwall.com`, override with `GSC_PROPERTY`); verify done-item effects (position/CTR directions only in the repo); re-rank pending; track the brand query "quranwall"; track referral pickups from §8 placements; append new data-backed items; update this file only when strategy-level facts change. Dumps and the baseline marker live only on Karol's machine (`~/.claude/quranwall-gsc/`). **Until access is granted the dump returns 403; that is expected: report "baseline pending" and run the research pass only.** Effect windows count from Google's recrawl, not the ship date: check each page's last crawl with the URL Inspection API before reading an effect. IndexNow reaches Bing only; Google discovery runs on the sitemap, internal links and Karol's Request Indexing.

## 7. What NOT To Do

- **Never create a second page targeting a query an existing page targets or ranks top-10 for.** Check `blogPosts.json`, `seo-keywords.json` (`blocked`, `used_by`, `reason`) before every post. **SERP-overlap spot-check for every new keyword:** search the new keyword and the existing page's keyword (web search, same day); count shared top-10 URLs (App Store listings and their aggregator mirrors count). **7+ shared → extend the existing page; 4–6 → a separate post is fine; 0–3 → separate post.** Record the count and date in the queue item or the keyword's `reason`.
- **Blocked keywords** carry `"blocked": true` in `seo-keywords.json` and are never picked, by the agent or by the manual skill. A published post's keyword is `blocked` with `used_by` = its slug; true landmines carry a `reason`.
- **Never target or describe a feature the app lacks** (full-surah audio, tafsir, tajweed, hifz or memorisation, prayer times, qibla, AI, journaling, Android, web). When in doubt, quote the App Store listing.
- **No subscription or price wording on the website** (Karol 2026-11-16, widened 2026-11-17): never mention the subscription, paywall, trial or price on any page, post, FAQ answer, CTA, install card or machine file (legal pages only). "Free to download" only at download points, never in prose; never say that using QuranWall is free. `npm run lint-facts` enforces it.
- **Never claim QuranWall is the only, first or best-in-class app for the Lock Screen.** Other Quran widget apps exist and are named from live listings.
- **Religious-accuracy rules (hard merge-gate FAIL if broken):**
  - Quran quotes are word-for-word from a named translation (default Sahih International / Saheeh International), carry surah:ayah, and have the translation named in the reference text (the `verse` block prints only `reference`, so write `Quran 13:28 (Sahih International)`). Check each quote against quran.com the day it is written; do not quote from memory. A partial quote says it is partial.
  - **No hadith** unless the post names the collection, the hadith number and the grading, each verified on sunnah.com or equivalent the same day. A paraphrase of a Prophetic statement counts as a hadith.
  - **No religious rulings** (halal/haram, permissible, obligatory, reward or sin claims). The site is a tool, not a fatwa source; where a reader needs a ruling, say to ask a qualified scholar, and name none.
  - **No invented scholars, quotes, chains or "studies".** Name a real scholar only with a verifiable source.
  - **Respectful tone:** reverent toward the Quran, Allah and the Prophet ﷺ; no jokes, no sales language next to a verse, no use of ayat as marketing hooks; do not claim religious authority.
- **No per-competitor page farm.** One roundup plus the broader best-apps post; competitor brand queries ("muslim pro alternatives", "tarteel alternatives") are handled inside the roundup (§9) and are `blocked` in the bank.
- **No new URL for App-Store-phrase navigational queries.**
- **Do not paste raw Search Console metrics anywhere in this public repo.** Never commit `gsc-data*.json` (it is gitignored).
- **No general-directory submissions** — only the §8 vetted list.
- **No new tool pages (wallpaper makers, generators) without named demand evidence** in the queue item.
- **The agent never sends outreach, never creates accounts, never posts on communities, never submits forms requiring identity.**
- **No llms.txt investment beyond keeping its facts correct** — major AI crawlers largely ignore it; robots.txt access is the lever. `public/llms.txt` states no price or subscription and must match the listing. Keep `robots.txt` welcoming and verify after any infra change.
- **Never print, copy or commit `.env.local`.**
- **Never use an App Store link that bypasses `src/lib/app-store.ts`** in code, or the exact `qw-web-blog` URL in post JSON. Leave `apps.apple.com/account/subscriptions` (Apple's own page) alone.

## 8. Off-Site & Brand Layer (RETIRED 2026-11-16, v3)

**Retired:** Karol has ruled out outreach ("we will not get other websites to link us"). This section is kept as history only. Nothing here is executed, queued or monitored.

**Division of labor is absolute: the agent researches, drafts and monitors. Karol sends, signs up, posts and photographs.** Every draft lands in `outreach/` with a TODO-KAROL.md pointer.

**Why this order:** mentions on pages that AI engines and Google already trust for our queries are worth more than generic links; `citation-audit` (p13) finds those pages, `outreach-prep` (p14, p15) converts them into drafts. The 2026-11-16 seed (`outreach/targets.json`) shows how thin the field is: the independent roundups of Quran and Muslim apps found cover reading, memorising and prayer-time apps and none mentions a Lock Screen verse app (or QuranWall); many other "best Quran apps" pages are written by app vendors ranking their own products and are not pitch targets.

**Tier 1 — independent roundups of Quran, Islamic and Muslim iPhone apps:** the verified seed list. Angle: honest solo-developer story (a Quran verse on your Lock Screen, Arabic with a named translation, no pricing wording, and a subscription offer code so the reviewer can test fully). Never ask for a ranking, never accept or offer a paid placement.

**Tier 2 — iOS tips sites and newsletters** that cover Lock Screen customisation and widgets (the same angle with the widget and wallpaper detail), and app-showcase outlets for independent developers.

**Tier 3 — seasonal windows (items carry `not_before`):** Ramadan roundups (pitch in December and January for Ramadan 2027, expected around 8 February 2027, date to be confirmed), Dhul Hijjah/Eid and Muharram only if a roundup is actually published for them.

**Tier 4 — directories that survived (citation surfaces, nofollow is fine):** AlternativeTo and SaaSHub, listing under Quran/Islamic app categories; needs Karol's account. Product Hunt and communities (r/islam-adjacent subreddits, Muslim tech groups) are Karol-only plays under his own name after reading each community's self-promotion rules live; the agent does neither.

**Standing brand plays:** grow one-word "quranwall" branded demand (the KPI; autocomplete and the store title "Quran Widget: QuranWall" make the brand query ambiguous, so pair the name with "Quran lock screen app" in off-site copy); App Store review velocity (the listing has two ratings: an in-app review prompt after a moment of value is an app-side task, flagged to Karol); an App Store Connect offer code for reviewers.

**Owned audience:** the site captures no email and runs no analytics. Whether to add either is Karol's call; the trade-off is measurement.

## 9. Scaled-Content Risk Posture

We run an autonomous daily agent while Google enforces against scaled content. The policy test is *pattern and purpose*, not authorship. The penalized profile is rapid-scale template content: at-scale comparison pages, "best X" listicles, self-promotional roundups, per-competitor alternative pages. Defenses, all mandatory:

1. **Clean the existing set first:** the 8 posts were written in June–July with the blog skill and carry the template tells and claims p1–p7 remove (unnamed translations, a mislabelled statistic repeated in five posts, "the only app", "free"). Correctness items outrank all new work.
2. **Volume discipline.** **Karol publishes a manual daily post through the quranwall-blog skill.** That is the dominant source of new URLs, so the machine does not add volume on top: it coordinates through the `blocked` flags in `src/data/seo-keywords.json` (the skill skips blocked keywords and sets `blocked` + `used_by` when it publishes; the machine does the same) and **prefers depth-passes, refreshes and internal links over new URLs.** New-post queue items rank last and are capped by the index governor (§5 Pace, v4 2026-12-06; the cap of 2 a week is retired), which counts Karol's posts and the machine's alike.
3. **Effort signals on every page** (§5).
4. **Real author identity everywhere:** Karol's Person schema, AuthorBio and About page stay load-bearing; nothing publishes under a house name.
5. **Consolidation over proliferation;** one roundup, no per-competitor pages, no near-duplicate keyword posts (the 7+ overlap rule).
6. **Honesty rules (§5, §7) are risk rules:** verified-real apps, live-listing facts, disclosure, accurate Quran quotes.
7. **Monitoring:** once Search Console access exists, the weekly refresh watches for step-change visibility drops coinciding with confirmed Google updates and flags them to Karol immediately rather than publishing into a penalty.

## 10. Install-First Plan

**The goal is App Store installs, not clicks.** Where this section conflicts with older sections, this one wins.

**Where we stand (qualitative):**
- **Baseline set 2026-11-23** (the first weekly refresh with data; Google backfilled only from mid-November). The data is still very thin: a trickle of impressions, mostly on the home page and on the same-job roundup `/blog/best-islamic-lock-screen-app-iphone` (mid page 1); the product post shows only deep positions. **2026-11-30:** the first query rows appeared (a handful of long, conversational queries, all on the roundup, among them an English-translation request and an app-blocker-with-Quran query), the reading-plan and Focus posts show page-1 positions, and the November 2026 core update finished; a December 2026 core update is pre-announced. Still too thin to rank on numbers; the 2026-11-30 refresh queued depth passes from it (p27-p30). **Discovery improved:** most sitemap URLs are now indexed, `/features` and the three money posts included; one secondary post (`/blog/how-to-set-dhikr-reminders-iphone`) is crawled but not indexed (queue p25, still so on 2026-11-30, one day after its depth pass), and two legal pages are not indexed yet. **2026-12-07:** impressions keep growing week on week from a small base; the roundup still leads (slightly up, mid page 1), and `/features`, the best-dhikr and best-Muslim posts show their first impressions. The transliteration post is now indexed; the dhikr-reminders post is still crawled but not indexed (queue p41) and the new wallpaper post is crawled, not yet indexed (p42). Search Console’s generative AI report (AI Overviews and AI Mode), read by hand for the first time, shows the home page and the roundup as the pages AI answers surface and send clicks to, up week on week: AI surfaces are already a real share of the site’s visibility, which backs the answer-first doctrine.
- **Public evidence (2026-11-16):** quranwall.com did not appear in any of the lock-screen, widget, wallpaper, "best Quran app" or brand searches run during research; those results were App Store listings, aggregator mirrors and a few independent roundups (still true in the 2026-11-23 research pass: the lock-screen, widget and dhikr searches are App Store listings with no editorial answer, and quranwall.com did not appear in any of them). The App Store brand query "quranwall" returns the QuranWall listing first. The listing has two ratings.
- **The site states several things the live listing contradicts or cannot back** (free wording and a monthly plan, "the only app", social-proof numbers, the 144 statistic, two verse blocks): queue p1–p7.
- **No Apple Ads or App Store Connect data is wired in;** the weekly refresh cannot read App Store Connect.

**Measurement.** Every App Store link carries `?pt=<provider token>&ct=qw-web-<pagetype>&mt=8` (`src/lib/app-store.ts`; page types: home, nav, footer, blog, pillar, compare, about, features, plus llms for `public/llms.txt`). The provider token (128303795) is the same for NoteWall, FaithWall and QuranWall: the three listings share one developer account (App Store artist id 1854170675). Downloads per campaign appear in **App Store Connect → Analytics → Sources → Campaigns** (look for the `qw-web-*` names). Granularity is page type, not post; a later refinement to per-post `ct` (for example `qw-web-blog-<slug truncated>`, 40 characters or fewer) is possible if blog-level attribution proves worth the churn. The weekly refresh cannot read App Store Connect; Karol, or a manual session with the App Store Connect connector, reviews campaigns monthly (TODO-KAROL.md) and re-ranks the queue: pages that produce installs get refresh and authority effort; pages that produce clicks but no installs get conversion work or nothing. Outreach drafts use `ct=qw-web-outreach` so placements show up separately.

### Install-intent pages (the weekly refresh reads this list)

Primary — the pages whose job is the install; read their search position, click-through and App Store campaign direction every week:
- `/` — home, brand and category ("quran widget iphone", "quranwall")
- `/features`
- `/blog/quran-verse-iphone-lock-screen` — the product query and its widget phrasings
- `/blog/best-islamic-lock-screen-app-iphone` — the same-job comparison
- `/blog/best-muslim-app-for-iphone-2026` — the broad best-apps page
- `/blog/best-dhikr-app-for-iphone` — adjacent best-of page
- `/blog/islamic-widgets-iphone` — the "islamic widgets iphone" phrasings: a map of widget jobs and sizes (p34, 2026-12-08)

Secondary — trust and setup content that feeds the primary pages; read for indexing state and internal-link effect, not for installs:
- `/blog/how-to-set-dhikr-reminders-iphone`
- `/blog/quran-focus-mode-iphone`
- `/blog/muslim-morning-routine-iphone`
- `/blog/quran-reading-plan-app-iphone`
- `/blog/quran-transliteration-iphone-lock-screen` (p19, 2026-11-30)
- `/blog/quran-wallpaper-iphone` (p16, 2026-12-05)
- `/blog/ayatul-kursi` (p44, 2026-12-07; the first verse page, text from `src/data/appAyahs.json`)

New pages join this list in the same commit that ships them.

**Priorities, in order:**
1. **Correctness** (p1 verse accuracy and hadith sourcing, p2 the statistic, p3 and p4 free/plan claims, p5 social proof, p6 the uniqueness claim, p7 structured data).
2. **Convert the install-intent pages** (p8 the product page, p11 home and /features, p9 and p12 the comparison pages), then **internal links** to the pages Google may not see (p10).
3. ~~Off-site~~ RETIRED (v3). In its place: **discovery** (the v3 fixes at the top: real 404, NUL fix, home in-body links, one Request Indexing), then **Ramadan readiness on-site** (p17).
4. **New posts last** (p16, p19), only with named-demand evidence and the §7 overlap check.
5. **AI answers.** ChatGPT search leans on Bing's index: keep IndexNow pings on every published change (`npm run indexnow -- <urls>`), keep `robots.txt` open to AI bots, keep quotable facts near the top of money pages. Bing Webmaster Tools status is unconfirmed (TODO-KAROL.md).

**Additional don'ts:** never reintroduce "free" or price claims; never rank on raw numbers in the public repo; handle a competitor's brand query inside the roundup, not with a new page.
