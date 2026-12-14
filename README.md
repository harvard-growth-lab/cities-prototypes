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

## Part 2 opening

Part two opens on main's teal band (`#seam`, built by main's script) with its title and text only:
the cards main draws there (part one's three sections, part two's two, each with a small chart)
are cut by a port patch (2026-12-08). A `?part2=` study of other openings ran on 2026-12-07 and
was removed.

## About and Glossary

**About** and **Glossary** in the masthead open two pages of this app's own (`#about`,
`#glossary`; `src/info/`). Neither brings styling of its own: each is a pattern another Growth
Lab tool uses, set in this site's type, colours and controls (`src/info/info.css` names the
rule each one borrows).

- **About** (after the Atlas's and Metroverse's About): a column of headings and placeholder
  copy with the list of sections beside it, following the scroll and the address
  (`#about/team`). Its copy is not written: every sentence is a bracketed placeholder naming
  what goes there (`src/info/aboutContent.ts`).
- **Glossary** (after this site's Module Explorer and the Atlas's per-term addresses): a list
  of terms to filter beside the one open term: its definition, a small section on why it
  matters to a city, a small graphic, how it is measured and its related terms. Every term has
  an address (`#glossary/complexity`), and every way into the glossary opens this page, a term
  card's "More in the glossary" included; main's own glossary window is never shown.

  The **twelve terms** (`src/info/glossaryContent.ts`, since 2026-12-10; 56 before) are
  six that have a tooltip in part one's text (a seventh, The split inside each block, was
  taken out later that day), three rows of the team's tooltip sheet
  (`Growth Lab Tooltip Text.csv`: RCA, Complexity Outlook Index and Feasibility), and three
  added by name that day: Admin area (the city proper, which the tool calls the admin),
  2-digit industries and 6-digit industries. The two industry levels carry one more line,
  **In This Tool**: which parts of the tool are drawn at that level (the city proper's jobs
  exist by 2-digit sector only; specialization, tradability and complexity are scored at
  6-digit, for the metro only).

  Their **words are this branch's** (since 2026-12-10; until then five entries were read out
  of main's glossary window and the rest copied word for word). Each term is written in three
  short parts, of a city or a metro in general, with nothing that names Boston:

  - the **definition**, a sentence or two, in the source's own words where they were already
    short (Tradability keeps main's key of its three tiers);
  - **Why It Matters to a City**, on the terms that are a concept (not on Closest peers,
    which is a note on method, or the two industry levels). Complexity's is main's own
    paragraph; the others are drafts to check with the team. The sheet's three terms are
    still defined for countries and products, as the Atlas has them, and this section is where
    each is tied to a city;
  - **How It's Measured** and **In the Data** (the dataset and its years), a line each, taken
    from main's entries, the notes at the head of main's data files (`src/legacy/*.js`) and
    the reference tool itself: its catalogue of indicators
    (`cities.taimur.sh/data/indicators.parquet`) and the method notes on its page. Feasibility
    has neither yet: the sheet gives no rule and the reference has no measure by that name, so
    both are placeholders.
  - under How It's Measured, on six terms, **Show the Formula**: a toggle, closed until
    asked for, over the equations (`src/info/formulas.ts`, `src/info/TermFormula.tsx`). RCA,
    Complexity (the two complexity indices) and the Complexity Outlook Index are the Atlas of
    Economic Complexity's glossary, equation for equation; Specialization and Peer metros are
    this tool's own ratio in symbols; Feasibility is the Atlas's Distance turned round, marked
    to confirm. They are MathML, drawn by the browser: no library.

  The sheet's definitions are kept word for word beside the rewritten ones (`sheet`, not
  shown); the three topics and the related terms are this branch's.

  The page's own marks follow part one's (since 2026-12-10): the term list is part one's list
  of statements (rows on hairlines, the chosen row on the deeper tint), and Why It Matters to a
  City is set off as part one sets off what kind of place the city is (between two rules, a
  pictogram and its heading in the teal). Nothing in the glossary is marked by a rule at its
  left, and no icon follows a name in the term list.

  Four terms also carry **Explore Further**, a link to the page of the Atlas of Economic
  Complexity (atlas.hks.harvard.edu) that draws the same idea for countries: RCA to the
  Product Space, Complexity to the rankings, the Complexity Outlook Index to a country
  profile's Strategic Approach (the United States'), Feasibility to the Feasibility chart.

  Every term carries one to three **small graphics** (`src/info/TermFigure.tsx`,
  `src/info/figures/`), switched from tabs in the graphic's frame. They are illustrations,
  each drawn from what is written in its own file: none reads data, names a city or carries a
  made-up figure (a drawing says "a larger share" or "$$", and bars and counts only show more
  or less). `src/info/figures/` lists them by term (`index.ts`), one file a topic
  (`places.tsx`, `industries.tsx`, `complexity.tsx`), with what they share (`kit.tsx`,
  `engines.tsx`, `letters.tsx`, `icons.tsx`, `iso.tsx`) and 25 small pictures (`sprites/`, plain files
  listed in `sprites.ts`).

  **Metro area and Admin area are drawn from one detailed scene** (`figures/region.tsx`, since
  2026-12-11): a region seen from above and to one side, as a model on a table. Its ground is
  vector on an isometric grid (nine counties as tiles, a river, roads, fields); on it stand
  sixteen pictures of building clusters (`sprites/region/`: a downtown of towers, the city's
  own neighbourhoods, six towns, a farther one, hamlets and woods), each rendered whole from
  that same angle. Commuting is what moves in it: workers are the glossary's flat figures,
  travelling the roads. In Metro area every place sends workers to the core, a strip over each
  place shows how many of its workers make the trip against how many work elsewhere, and the
  counties tied to the core are tinted and ringed by a line that steps along county lines; one
  place sends almost no one and its county is left out. Admin area looks closer at the city's
  own limits and at who crosses them each morning: people who live outside and come in, people
  who live inside and leave, people who live and work inside. The scroll explainer's stage
  uses the same scene, the line and the limits coming on step by step. The figures stand
  still under prefers-reduced-motion.

  **The Complexity term is drawn the same way** (since 2026-12-14): rendered models on a vector
  ground, seen from that same angle (`figures/iso.tsx`, eight more pictures in `sprites/iso/`).
  What It Takes is a large toaster on a stand with what building one takes round it, each with
  the few people who hold it; in Letters And Words the tiles have a thickness and sit on a
  tray; Few Places Can puts six places, from a downtown to a few homes, over its board.

  They were reviewed on 2026-12-10 for whether each example was too abstract to help, and the
  weakest redrawn. **Complexity, the Complexity Outlook Index and Feasibility share one
  picture**, taken from the Growth Lab's Complexity Ladder explainer
  (harvard-growth-lab.github.io/explainer-prototypes/complexity-ladder/): know-how as letter
  tiles and products as words, with that explainer's own nine words and fifteen letters
  (`letters.tsx`). Complexity is a rack to press letters into (a place can only make what it
  can spell), beside the explainer's toaster and the know-how one takes, and a table of which
  metros do which work; Feasibility is how many of a word's letters are already in hand; the
  outlook is how many long words are one letter away. RCA's containers are fewer and larger
  under plainer labels, the closest peers are the nearest buildings on a map in place of
  ranked bars, and the two industry levels show six everyday businesses under their real
  NAICS codes, boxed together by the first two, four or six digits (the three levels the
  tool draws). In Specialization, Tradability and RCA the graphic's own examples play by
  themselves, one after the next, until the reader picks one.

  The pictures are rendered objects and buildings, drawn the way the Growth Lab's Malawi and
  Complexity Ladder prototypes draw theirs, with no shadows; a person is a flat silhouette, and
  a flat pictogram stands in where a thing has no object. They are NVIDIA SimReady assets
  (CC BY 4.0, via codepawl/simready-glb, as simplified for the Complexity Ladder explainer),
  one container from the Malawi prototype (a Poly Haven prop, CC0) and buildings from Kenney's
  City Kits (kenney.nl, CC0). Under the glossary's browser, only the credit the SimReady assets' CC BY licence requires
  (the fuller line was removed on 2026-12-10).

  The graphics are a **study** (since 2026-12-09), in two parts since 2026-12-10
  (`src/info/figures/look.ts`):

  **Which graphic a card shows is chosen on the card**, in its head beside the term's name,
  from the kinds that term has. One choice holds from term to term and `?graphics=` remembers
  it; a term that lacks the kind chosen shows its illustration.

  - **Illustration**: the term's one to three illustrations, switched from tabs in the frame.
  - **Sketch** (`?graphics=sketch`): the same graphics hatched and drawn by hand, on paper.
  - **Pixel Art** (`?graphics=pixel-art`, since 2026-12-14): on every term, one drawing as a
    small, dense grid of pixels (`src/info/figures/pixel/`). A map is drawn from above and to
    one side, every edge a two-to-one stair: Metro area and Admin area as pixel maps with
    workers walking the roads, Peer metros as nine small islands in order of size, Closest
    peers as islands on water (the nearer, the more alike), Tradability as a metro inside its
    line with what its outside buyers pay coming in. The rest are seen from the front: the
    two industry levels as a street of six businesses over their codes, Specialization as two
    crowds of a hundred, RCA as two container ships, and the three complexity terms as the
    letters toy's tiles with the things they spell. Each says what the term's illustration
    says and reads out the same lines. It is an illustration like the others (no data, no
    city, no made-up figure) and **is painted in code**: a 288-pixel-wide grid a scene fills
    one pixel at a time (`px.ts`, `art.ts`), put on the page by `PixelStage.tsx` with the
    site's own type laid over it. No picture files, no script. A scene that moves stands
    still under prefers-reduced-motion.
  - **Pick A City** (`?graphics=pick-a-city`): on the six terms part one measures for a
    place and on Admin area, a graphic with a **city menu** that draws the idea with that city's own figures
    (`src/info/figures/city.tsx`); the city chosen holds from term to term. The menu is a small list of example metros: Boston, Houston,
    Detroit and Las Vegas. Their figures are a snapshot, `src/info/figures/cities.ts`, pulled
    from the reference tool's own files (cities.taimur.sh) by
    `scripts/build-glossary-cities.mjs`: the city inside its metro,
    the metro's most specialized industries, its jobs by tradability tier, its complexity rank.
  - **Data Chart** (`?graphics=data-charts`): on every term but the two industry levels, a **chart of real figures**
    (`src/info/figures/charts.tsx`): US metros by how much of each its largest city is; every
    US metro, and every US city, as a dot to point at, with the few most like it lit; one
    industry's specialization across the four example metros; the nation's jobs by
    tradability; industries from the least
    complex to the most; and, from the Atlas of Economic Complexity, a country's products by
    RCA, every country by complexity and outlook, and the products a country does not yet
    export by feasibility (three example countries: Germany, Vietnam, Chile). The figures are
    a snapshot, `src/info/figures/chartData.ts`, pulled from the reference tool's files and
    the Atlas's public API by `scripts/build-glossary-charts.mjs`; the two scatters of places
    read what main's page has loaded (`src/info/figures/data.ts`). Every chart carries a
    short title over it, and the words under it are kept to a line: what to take from the
    chart or what the pointer is on, then the source.
  - **Scroll Explainer** (`?graphics=scroll-explainers`): on seven terms (Metro area,
    Specialization, Tradability, RCA, Complexity, Complexity Outlook Index, Feasibility), the
    card is a **scrolly** (`src/info/TermStory.tsx`): three to five steps of a sentence or
    two. The first step is the term's definition and the last is why it matters to a city,
    both the card's own words; the steps between are in `src/info/figures/stories.tsx`. It has
    two shapes:
    - from 1200px up, a **stage pinned across the whole card**, nearly the window's height,
      holding one large scene (`src/info/figures/storiesWide.tsx`); each step's words are a
      card that scrolls up over the stage's left side, and the scene changes as a card comes
      to the middle. A scene is one picture that changes: its objects stay and move, grow or
      light up (the toaster shrinks into a floor of nine products spelled in letter tiles,
      which then line up on a shelf under the places that make each; commuters and payments
      run along their lines). While this kind is chosen the term list folds into its menu, so
      the card has the page's width, and the Glossary Layout pill does not apply to it;
    - under 1200px, the compact scrolly as first built: the steps scroll like the page under
      a small drawing that holds the top of the card, the illustrations' own parts driven by
      the step.
    Both keep the illustrations' rules (no data, no city, no made-up figure). The step on
    screen is read off the page's scroll; the dots under the scene are the same steps as
    buttons.

  **How the card's space is used is the dropdown's**: a dark pill at the bottom left of the
  glossary, "Glossary Layout", kept in the address as `?card=`. The card is one grid of three
  parts (text, graphic, facts) and a layout places them, by the stylesheet alone (`data-card`
  on the page's root; the block "The card's layouts" in `src/info/info.css`). From 1200px up:

  - **Graphic to Side** (the default): the graphic beside the text, taking over half the
    card and drawn larger (its words stay at 13px: only the drawing grows), and each term's
    wordless sign by its name in the term list (`src/info/figures/signs.tsx`).
  - **No Menu Logos + Narrow Graphics** (`?card=narrow`): the page as first built, a narrower
    panel beside the text and no signs in the list.
  - **Graphic First** (`?card=top`): the graphic across the top, the text in two columns
    under it (the signs stay in the list).

  Under 1200px every layout is one column (Graphic First leads with the graphic). Four more were tried and taken out or folded in the
  same day (Graphic Left, Compact, Text First; Wide Graphic became the default's own).

  Both scripts need the `duckdb` CLI. Where the city figures differ from part one: industries
  are NAICS 4-digit groups where part one's are 6-digit, and the complexity rank is that
  source's (Boston 7th of 387; part one says 8th of 382, from another build). Peers are main's
  own for Boston; for any other place they are the nearest on a few of the tool's measures, a
  simpler match marked to confirm on the page.

  What was tried and taken out is kept in local git refs, on no branch and not pushed:
  `refs/snapshots/glossary-graphics-eight-sets` (the eight sets of 2026-12-09),
  `refs/snapshots/glossary-56-terms` (every term, with Boston's graphics) and
  `refs/snapshots/glossary-21-terms-pick-a-city` (21 terms, eight cities, real Atlas figures on
  the illustrations, and the script that rendered the pictures).

Both were studies until 2026-12-08, each drawn several ways and switched from a pill (About:
Text Only; Glossary: List, Expandable, Grouped Index, and main's window). Side Navigation and
Term Browser became the pages and the others were removed; they are in commit `b079ba1`.

## The Decision Tree page (film assets)

**Decision Tree Videos** in the masthead (`#decision-tree`) is a page of this app's own: the tree the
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

Two breakpoints, shared by `src/legacy/port.css` (the shell), `src/components/figures.css`
(City Constraints) and the React section (`walkFit.tsx`, `useMediaQuery`): **920px**, below
which every scrolly stacks — the stage pinned on top, the captions scrolling under it, the
reading line in the band below the stage — and **640px**, below which everything is one
column with 16px gutters, the tabs use short names and the walk's stage is a camera (each
zoomed stop frames one card and its parent) rather than a map.

## Project structure

```
scripts/v3/port.mjs         regenerates src/legacy from a checkout of main's cities-v-5
scripts/build-glossary-cities.mjs, build-glossary-charts.mjs
                            the figures of the glossary's two data-drawn sets of graphics
scripts/build-driver-data.mjs, build-amenity-data.mjs, build-innovation-data.mjs
                            the figures in src/data the constraints section draws
public/legacy/              the logo and the all-metros page the Extras section frames (verbatim)
src/
  main.tsx                  entry point; imports the stylesheets in cascade order (v-3's
                            first). Each feature folder holds its own sheet.
  App.tsx                   mounts v-3's body, portals the two React pieces in, boots v-3;
                            hash routing (deep links, Back) layered over v-3's navigation
  data/content.ts           the cities the prototype carries (Boston, plus three placeholder cities in data/placeholderCities.ts); data/figures.ts, data/metros.ts the tree and its data
  legacy/                   main's page — generated files + the bridge to the React pieces
    README.md               what is generated, what the bridge does, what is not v-3's
    LegacyShell.tsx         mounts v-3's body; index.ts boots its scripts once
    bridge.ts               the seam: what v-3 tells React, what React drives
  info/                     the About and Glossary pages: aboutContent.ts and glossaryContent.ts
                            what they say, AboutPage.tsx and GlossaryPage.tsx the drawings,
                            InfoShell.tsx the frame (main's masthead), InfoPages.tsx the
                            routing's end of it; TermFigure.tsx and figures/ the glossary's
                            small graphics (figures/sprites/ their pictures, figures/cities.ts
                            and chartData.ts the figures two sets of them draw); info.css
  film/                     the Decision Tree page (film assets; README.md there is its guide):
                            tree.ts the two trees and their layout, beats.ts the film's cues and
                            timecodes, TreeStage.tsx the stage, usePlayback.ts the clock,
                            PlayerView.tsx the player, recorder.ts clip recording, ScrollView.tsx
                            the manual view, DecisionTreePage.tsx the page; film-tree.css
  components/
    ConstraintsSection.tsx  City Constraints: the zoomed walk + branch analysis
    VariantPill.tsx         the dark pill a study's versions are switched from
    ExplainersContent.tsx   the Explainers view: v-3's masthead, the gallery, one explainer
    pages/                  ConstraintNarrative, BranchAnalysisPage, the walk's layouts
    figures.css             the constraints section; open-diagnosis.css its variants pill
  explainers/               the Visual Explainers (diagnostic tree, read a city); explainers.css
                            the gallery
```

The Growth Lab logo and the landing image are v-3's own, copied by the port script.
