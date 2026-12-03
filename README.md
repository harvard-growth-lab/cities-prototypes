# Cities Tool

A shared repository for housing prototypes related to the 2026–2027 Bloomberg Cities project.

This branch is `cities-v-5` from `main` (called v-3 below and in the file names, after the folder
the port first took; main has since copied it to v-1 and then v-5) — the static prototype: its landing, masthead, section
tabs and pager, journey window and dialogs, and every section but one — with **City Constraints**
built here in React: the pizza chart, the four-quadrant diagnostic tree told as a guided walk, and
the branch analysis. v-3's page runs as-is inside a Vite + React app (`src/legacy/`, generated
from `main` by `scripts/v3/port.mjs`; the README there says how and how to re-sync), and React
draws City Constraints and the Explainers content into slots in it.

## Running

```bash
npm install
npm run dev      # start the Vite dev server
npm run build    # tsc -b + vite build
node scripts/shots.mjs ./shots --widths 390,768,1440   # screenshot every view; flags sideways overflow
```

## Site layout

The site's layout is main's own. The five sections fall into two parts — **Who am I as a place
and metro?, What do my metro and I produce?, How am I doing?** profile the city; **Constraints Diagnosis, Levers for Change**
diagnose it and act — and main's default since 2026-10-05 is **Two scrolls**: each part one
scroll, a teal close ("What to take with you") under each section, a Next from part one's last
close into part two, which opens on a band introducing it. Main's `?layout=pages` (one section
per page) and `?layout=scroll` (everything in one scroll) still reach the other two. This branch
ran that study itself from 2026-09-21 (`?site=`, `src/site/`); main took it in whole, so the
branch's copy was retired on 2026-10-23.

## Constraints Diagnosis variants (a study)

The section as built walks one tree to one ending, and the ending decides which data modules
the analysis reads. `?constraints=` swaps the whole section for an open-ended take: several
**tests** (population vs wages, metro population growth, home value growth, local share of job
growth, and economic complexity as a placeholder) each point to modules; the modules most
tests point to are suggested, and any module can still be read. A dark pill, **Constraints
Diagnosis**, at the bottom-left while the section is on screen, switches between them.

| `?constraints=` | what it tries |
| --- | --- |
| *(none)* | **Diagnostic Pathway** — the section as it is: the walk, the analysis, the sandbox |
| `guided` | **Guided Tests** — a scrolly, one test a stop; the nine modules gather a pip per test, then rank; then the board and the reading list |
| `bench` | **Test Bench** — every test at once as cards, then the module board (suggested first, any can be added), then the reading list |
| `explorer` | **Module Explorer** — the tests as a strip of chips, the modules as a ranked list beside the one open module |

The tests and the ranking are in `src/data/diagTests.ts`. Where a test's pointer is a reading of
the tree rather than something the team has specified, its comment says so.

## About and Glossary (a study)

**About** and **Glossary** in the masthead open two pages of this app's own (`#about`,
`#glossary`; `src/info/`), each drawn several ways. A dark pill at the bottom left, **About** or
**Glossary**, switches between the versions, and `?about=` / `?glossary=` remember the choice.
The copy is not written: every sentence is a bracketed placeholder naming what goes there. The
exception is the glossary's five entries that main has written (Complexity, Tradability,
Specialization, Metro area, Peer metros), which the page reads out of main's own glossary
window, so the two cannot disagree.

No version brings styling of its own: each is a pattern another Growth Lab tool uses, set in
this site's type, colours and controls (`src/styles/info.css` names the rule each one borrows).

| `?about=` | what it tries | after |
| --- | --- | --- |
| *(none)* | **Text Only** — one column of headings and placeholder copy | the Viz Hub's About; the production app's stub |
| `side` | **Side Navigation** — the same column with the list of sections beside it, following the scroll and the address (`#about/team`) | the Atlas's and Metroverse's About |

| `?glossary=` | what it tries | after |
| --- | --- | --- |
| *(none)* | **List** — every term on one page, A to Z | main's glossary window, as a page |
| `expand` | **Expandable** — a term on a bar that opens its entry | the Atlas's glossary, Metroverse's FAQ |
| `index` | **Grouped Index** — an index by topic, then each entry with how it is measured and what it is read from | the production app's drafted glossary page |
| `browser` | **Term Browser** — a list to filter beside the one open term, with where the term appears in the tool (links) and its related terms | this site's Module Explorer; the Atlas's per-term addresses |
| `window` | **Window** — main's dialog as main has it, five entries; kept to compare with | main |

A term has an address in every page version (`#glossary/complexity`), and that is where a term
card's "More in the glossary" lands. Under **Window** every Glossary link opens main's dialog
instead, and the pill stands beside it while it is open. The sections and the copy's
placeholders are in `src/info/aboutContent.ts`; the terms and their topics in
`src/info/glossaryContent.ts`.

## The Decision Tree page (film assets)

**Decision Tree** in the masthead (`#decision-tree`) is a page of this app's own: the tree the
film draws in Videos 4, 5 and 6, built to be handed to whoever cuts the videos.
**`src/film/README.md` is its guide** (how to use it, how to record from it, where to change
what); `src/film/CLAUDE.md` carries the rules for an agent working on it.

- **A player by default.** Pick a video and press Play: each cue takes the stage at its
  clean-cut timecode (`src/film/beats.ts`; a `~` marks a moment the notes leave open, placed
  by the page). "Skip waits" cuts the long gaps between cues short; off, the clock runs in sync
  with the cut. ← / → step cue by cue, F is fullscreen, and every cue has an address
  (`#decision-tree/supply-housing`).
- **Recording.** "Record beat" / "Record video" capture the tab, cropped to the 16:9 stage, and
  save an MP4 (or WebM) named for the video, beat and timecodes, with a second of handle at each
  end (`src/film/recorder.ts`; Chrome or Edge). The background can be a key colour.
- **Manual scroll** (a checkbox) swaps the player for the scroll-driven view, where the
  reader's scrolling plays each move.
- **Two trees** (`src/film/tree.ts`). The default is the tree exactly as the film notes
  describe it (three nodes under demand, five under supply); **Revised tree** swaps in the
  tool's revised structure (the live tool's Diagnosis hub, read for Boston on 2026-11-30) and
  plays the same cues on it.
- **Cues** come from `filmnotes.xlsx`, first sheet: rows 89, 90, 98, 102, 105, 106 / 111 / 114 /
  116, 119, 124, 126. Each caption carries the row, its timecode, its transcript cue and its
  edit note word for word.

The page lies over the tool (which stays mounted, hidden) and is routed by `App.tsx`; its link
in main's two mastheads and folded menu is a port swap (`scripts/v3/port.mjs`).

## Small screens

Two breakpoints, shared by `src/legacy/port.css` (the shell), `src/styles/figures.css`
(City Constraints) and the React section (`walkFit.tsx`, `useMediaQuery`): **920px**, below
which every scrolly stacks — the stage pinned on top, the captions scrolling under it, the
reading line in the band below the stage — and **640px**, below which everything is one
column with 16px gutters, the tabs use short names and the walk's stage is a camera (each
zoomed stop frames one card and its parent) rather than a map. `scripts/shots.mjs` drives
the dev server through the local Chrome and reports any route whose content reaches past
the viewport.

## Project structure

```
scripts/v3/port.mjs         regenerates src/legacy from a checkout of main's cities-v-5
public/legacy/              the logo and the all-metros page the Extras section frames (verbatim)
src/
  main.tsx                  entry point; v-3's stylesheet first, then this branch's
  App.tsx                   mounts v-3's body, portals the two React pieces in, boots v-3;
                            hash routing (deep links, Back) layered over v-3's navigation
  data/content.ts           the cities the prototype carries (Boston, plus three placeholder cities in data/placeholderCities.ts); data/figures.ts, data/metros.ts the tree and its data
  legacy/                   main's page — generated files + the bridge to the React pieces
    README.md               what is generated, what the bridge does, what is not v-3's
    LegacyShell.tsx         mounts v-3's body; index.ts boots its scripts once
    bridge.ts               the seam: what v-3 tells React, what React drives
  styles/figures.css        the constraints section; styles/explainers.css the gallery
  info/                     the About and Glossary pages, each in several versions:
                            variants.ts the versions, aboutContent.ts and glossaryContent.ts
                            what they say, AboutPage.tsx and GlossaryPage.tsx the drawings,
                            InfoShell.tsx the frame (main's masthead), InfoPages.tsx the
                            routing's end of it; styles/info.css
  film/                     the Decision Tree page (film assets; README.md there is its guide):
                            tree.ts the two trees and their layout, beats.ts the film's cues and
                            timecodes, TreeStage.tsx the stage, usePlayback.ts the clock,
                            PlayerView.tsx the player, recorder.ts clip recording, ScrollView.tsx
                            the manual view, DecisionTreePage.tsx the page; styles/film-tree.css
  components/
    ConstraintsSection.tsx  City Constraints: the zoomed walk + branch analysis
    VariantPill.tsx         the dark pill a study's versions are switched from
    ExplainersContent.tsx   the Explainers view: v-3's masthead, the gallery, one explainer
    pages/                  ConstraintNarrative, BranchAnalysisPage, the walk's layouts
  explainers/               the Visual Explainers (diagnostic tree, read a city)
```

The Growth Lab logo and the landing image are v-3's own, copied by the port script.
