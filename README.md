# nodelike.com

The Nodelike studio and research site. Static Astro, no client framework, one shader.

## Develop

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # astro check, astro build, then the dash lint
npm run preview  # serves dist/ on http://localhost:4321
```

## The look

Basalt and brass: a nocturne of volcanic stone and chalk, with one metal. The home page is built from instruments drawn for it, one to a band, and the reading pages are set like a printed monograph whose pictures are all of one place, an observatory sundial after the masonry instruments of Jaipur, because the studio's work is measurement.

- **Colour** lives at the top of `src/styles/global.css`. A section picks its ground with `data-tone`: `"basalt"` is the page, `"night"` is the black the instruments stand on, and `"stone"` is the cold grey of the bands that carry the report and the ledger. Each ground also has a lifted `--slab` and a sunk `--well`. Everything inside follows, and brass (`--acc`) is the only colour.
- **Type** is Newsreader (display and text), Geist (labels and navigation), and Geist Mono (code and numbers only). The Devanagari for अनुमान is a subset of Tiro Devanagari Sanskrit in `src/assets/fonts/`.
- **Code** is highlighted by `src/lib/shiki-basalt-brass.mjs`, a Shiki theme that reads the `--code-*` tokens from the same stylesheet.
- **The art** is a single ray-marched WebGL2 shader, `src/art/observatory.js`. It prints the five still plates in `src/assets/plates/`, and `src/art/hero.js` can run it live through `src/components/Hero.astro`, where the shadow creeps across the hour scales. The still is the first paint and the fallback: without WebGL2, on a slow GPU, or with reduced motion, it simply stays.

### The home page

`src/pages/index.astro` is a hero and five bands, and each band has one figure of its own in `src/components/home/`:

- `Gauge.astro`, the instrument in the hero, draws Report No. 1's six weight points as a section through stone and reads out any point on hover, tap, or arrow key. Its numbers are `src/data/curve.ts`.
- `Desk.astro` draws the Sikemux desk: a chief agent, three workers in their own worktrees, and the diff, terminal, and browser panes as tabs.
- `Terminal.astro` sets the three QuantCliff commands as terminal sessions. The sessions in `src/data/quantcliff.ts` are quoted from real runs of the published harness.
- `Ranges.astro` and `Contour.astro` are the drawings on the two tool cards, from `ademarkRanges` and `contourProfile` in `src/data/projects.ts`.

The proof strip under the hero and the ledger rows in band IV are filled from the upstream snapshot at build time and refreshed by `src/lib/upstream-client.ts` through the `data-upstream` hooks. `previewRows` in `src/data/upstream.ts` picks the rows for both, so the build and the browser agree. The observatory hero in `src/components/Hero.astro` is not mounted on any page at present.

### Reprinting the plates

```sh
npm run plates   # then open the address it prints in a WebGL2 browser
```

Camera, light, and size for each plate are spelled out in `scripts/plates.mjs`. The run overwrites the JPEGs in `src/assets/plates/` and is deterministic: unchanged recipes give identical files.

### Figures and cards

A report's figures are drawn on the page itself and are never embedded as images. Each one is a component in `src/components/charts/`, built from the numbers in `src/data/curve.ts`: the strokes are SVG, every label and numeral is text in the site's type, and one small script, `readout.ts`, serves the hover, focus, and tap readouts of all of them. Every reading is written into the HTML at build time, and the script only chooses which one shows.

`index.ts` in that folder is the list of figures. A report names its lead figure in frontmatter (`figure: "quantcliff-curve"`) and places any other with an empty marker on a line of its Markdown, `<figure data-figure="paired-churn"></figure>`, which `src/components/Prose.astro` replaces with the component at build time. The same list gives a lead figure its small drawing for the report's row on `/research`.

`src/figures/quantcliff-qwen4-curve.astro` is a fixed sheet of Fig. 1 for the places that cannot run the page, such as a repository README or a post. It is served only by `npm run dev`, at `/figures/quantcliff-qwen4-curve`. To reprint it, capture that page at 1200 x 675 and 2x and save the PNG as `src/assets/quantcliff-qwen4-curve.png`. No page of the site shows that file.

The social cards are drawn as pages too, one each in `src/figures/cards/`, on the layout `Card.astro`, which sets the emblem and wordmark at the head of every card. They are served only by `npm run dev`, under `/figures/cards/`:

| Page | Print | Shared by |
| --- | --- | --- |
| `nodelike` | `public/images/og-nodelike.jpg` | `/` and any page that names no card of its own |
| `report-01` | `public/images/og-report-01.jpg` | Report No. 1 (the overall curve, from `src/data/curve.ts`) |
| `report-02` | `public/images/og-report-02-v2.jpg` | Report No. 2 (a poster: title, one line, and three figures from `src/data/kernellab.ts`) |
| `report-03` | `public/images/og-report-03.jpg` | Report No. 3 (a poster: title, one line, and three figures from `src/data/sm120-moe-lora.ts`) |
| `research` | `public/images/og-research.jpg` | `/research` |
| `upstream` | `public/images/og-upstream.jpg` | `/upstream` (the engines, from the ledger snapshot, and no counts) |

To reprint them, capture each page at 1200 x 630 and 2x with the Astro dev toolbar hidden, save the captures in one folder under the page's name (`nodelike.png`, `report-01.png`, and so on), and run:

```sh
npm run cards -- path/to/captures
```

It brings each capture down to 1200 x 630 and saves the JPEG in `public/images/`. A new card needs its page, its name in the `cards` list of `astro.config.mjs`, and its name in `scripts/cards.mjs`. A report names its card in frontmatter (`ogImage`, `ogImageAlt`, `ogImageWidth`, `ogImageHeight`); a page passes `image` and `imageAlt` to the `Base` layout.

X, Slack, and the rest keep a card by its address and do not look again. After a reprint, raise `CARDS_PRINT` in `src/components/Head.astro`: it is the `?v=` on every `og:image` and `twitter:image`, and a new number makes them fetch the new print. The files keep their names. A card that is drawn again from nothing takes a new file name instead (`og-report-02-v2.jpg`), set beside its page in `scripts/cards.mjs` and in the report's `ogImage`, because some chat apps ignore the `?v=`.

A card that will mostly be met in a chat on a phone is drawn as a poster: pass `poster` to `Card.astro`. A chat preview is about 320px wide, a quarter of the card, with rounded corners. So a poster keeps everything 64px or more from every edge, sets no type below 25px, and carries a title, one line, and at most three figures. Check a print at 320px wide before shipping it.

A shared link can say something plainer than the page it leads to. A report may set `ogTitle` and `ogDescription` in frontmatter, and a page may pass `shareTitle` and `shareDescription` to the `Base` layout. They fill `og:title`, `og:description` and their `twitter:` twins only. The page's `<title>` and meta description stay its own.

### The emblem

The mark is 03 Neural Loop: one line folded into an N, its return passing under the diagonal. `src/assets/emblem.svg` holds it as a single outline in `currentColor`, with no mask and no `id`, so it can stand inline more than once on a page and takes the colour of the ground it is on. Its `viewBox` is cropped to the mark. `src/components/Emblem.astro` sets it beside the wordmark in the header and the footer and at the head of every social card.

## Add a research report

Drop a Markdown file into `src/content/reports/`. The frontmatter schema lives in `src/content.config.ts`: number, track, title, summary, model, tasks run, engines, hardware, a lead figure by its name in `src/components/charts/index.ts` (or a hero photograph under `src/assets/`), headline findings, and links. The report gets its own page at `/research/<file-name>`, a row on `/research`, an OpenGraph card, and a sitemap entry. Wide tables scroll inside their own frame and code blocks get a copy button without any extra markup.

Every report belongs to one of the lab's two tracks, named in frontmatter by its key in `src/data/tracks.ts`: `track: benchmarks` (Track 01, Local AI & Benchmarks) or `track: kernels` (Track 02, GPU Systems & Kernels). That file holds each track's number, name, and one line, and every page reads them from there: the overview and the filter on `/research` (which keeps the chosen track in the address, `/research?track=kernels`), the mark over a report's title, and the three lines under the wall text on the home page. A study listed as in preparation in `src/data/projects.ts` names its track the same way.

The second-level headings of a report (`## 4. ...`) are its sections. The page lists them under "In this report", marks them on the scale that follows the reader (in the margin from 84rem up, along the top edge while scrolling back up on anything narrower), and closes with the reports on either side of it. None of that needs markup in the Markdown.

A report opens on its `summary`. If the summary is dense, give the report a `deck` (a sentence or two in plain words, set under the title in its place) and up to four `highlights` (a figure and a short label each, set as a strip under the deck: four across, two by two on a phone). Both are optional, and a report without them is laid out as before.

Studies that are planned but not yet published are listed in `src/data/projects.ts`.

## Update the upstream ledger

The ledger syncs automatically from GitHub across the tracked inference repositories in `src/lib/upstream-sync.mjs`:

- Build time: `npm run build` runs `scripts/sync-upstream.mjs` to refresh `src/data/upstream-snapshot.json` (falling back to the committed snapshot if offline).
- Runtime on Vercel: `api/upstream.js` serves live counts and PR statuses with edge caching (`s-maxage=1800, stale-while-revalidate=86400`), and `/` plus `/upstream` update in place when live data differs.
- Optional overrides: add an entry to `src/data/upstream-notes.mjs` keyed by `"owner/repo#number"` to attach a curated `kind`, `title`, or `proof` line. New PRs without an entry still appear automatically.

## Legal and identity

The organisation's registered name, contact address, and place live in `src/data/site.ts` (`legalName`, `email`, `place`). The footer's fine print, the `Organization` JSON-LD that `src/components/Head.astro` writes on every page, and the two plain pages all read them from there. The place stops at the city: no street address goes on the site.

`/privacy` and `/terms` are `src/pages/privacy.astro` and `src/pages/terms.astro`, on the layout `src/layouts/Legal.astro`, with one `Clause` per heading. When the text of a page changes, change its `effective` date with it. The privacy page describes what `src/lib/analytics.ts` and `src/components/Analytics.astro` really send, so a change to either needs a change there.

In these pages, keep a link or a `<code>` on the same line as the words either side of it: a line break next to a tag drops the space between them.

## House rules

- No em or en dashes anywhere. `scripts/lint-dashes.mjs` fails the build if one appears in source or output.
- Every number on the site links back to a report, a dataset, or a pull request.
- One figure per band, drawn for it: an instrument, a desk, a terminal, a ledger. No stock art, no entrance animations, no invented numbers.

## Deploy

Built for Vercel static hosting: `build.format: "file"` plus `cleanUrls` in `vercel.json` serve `/research` without trailing slashes.
