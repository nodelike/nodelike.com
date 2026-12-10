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

A report's figure is drawn as a page, so that it shares the site's type and colour, and the report shows a print of it. `src/figures/quantcliff-qwen4-curve.astro` draws Fig. 1 of Report No. 1 from the numbers in `src/data/curve.ts`. The page is served only by `npm run dev`, at `/figures/quantcliff-qwen4-curve`. To reprint it, capture that page at 1200 x 675 and 2x, then save the PNG twice: as `src/assets/quantcliff-qwen4-curve.png` (the figure in the report) and as `public/images/quantcliff-qwen4-curve.png` (the report's social card).

The home social card, `public/images/og-nodelike.jpg`, is a capture of the observatory hero at 1200 x 630 with the navigation links hidden. It predates the instrument hero and is due a reprint once the emblem is chosen.

### The emblem

The header and footer carry a wordmark only. To add a mark, save it as `src/assets/emblem.svg` (one colour, `fill="currentColor"`, square `viewBox`). `src/components/Emblem.astro` picks it up and sets it beside the wordmark; nothing else needs to change.

## Add a research report

Drop a Markdown file into `src/content/reports/`. The frontmatter schema lives in `src/content.config.ts`: number, title, summary, model, tasks run, engines, hardware, a hero image under `src/assets/`, headline findings, and links. The report gets its own page at `/research/<file-name>`, a row on `/research`, an OpenGraph card, and a sitemap entry. Wide tables scroll inside their own frame and code blocks get a copy button without any extra markup.

Studies that are planned but not yet published are listed in `src/data/projects.ts`.

## Update the upstream ledger

The ledger syncs automatically from GitHub across the tracked inference repositories in `src/lib/upstream-sync.mjs`:

- Build time: `npm run build` runs `scripts/sync-upstream.mjs` to refresh `src/data/upstream-snapshot.json` (falling back to the committed snapshot if offline).
- Runtime on Vercel: `api/upstream.js` serves live counts and PR statuses with edge caching (`s-maxage=1800, stale-while-revalidate=86400`), and `/` plus `/upstream` update in place when live data differs.
- Optional overrides: add an entry to `src/data/upstream-notes.mjs` keyed by `"owner/repo#number"` to attach a curated `kind`, `title`, or `proof` line. New PRs without an entry still appear automatically.

## House rules

- No em or en dashes anywhere. `scripts/lint-dashes.mjs` fails the build if one appears in source or output.
- Every number on the site links back to a report, a dataset, or a pull request.
- One figure per band, drawn for it: an instrument, a desk, a terminal, a ledger. No stock art, no entrance animations, no invented numbers.

## Deploy

Built for Vercel static hosting: `build.format: "file"` plus `cleanUrls` in `vercel.json` serve `/research` without trailing slashes.
