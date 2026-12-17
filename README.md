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

The section as first built walks one tree to one ending, and the ending decides which data
modules the analysis reads. In December 2026 the team took a new framework, after part 4
("Diagnosis") of the reference tool, <https://cities.taimur.sh/usa/place/boston-ma>: the reader
is no longer led down one path but given an **overview of the tree**, with a flag on each test
that reads as a possible constraint. The modules themselves are read in depth in a separate
tool, so this section only introduces each one.

The tree is the reference's: one first question (is growth constrained by labor demand or labor
supply?), two branches, and the modules on each: Shocks and Dynamism under Labor Demand,
Housing and Amenities under Labor Supply, each read from the tests the team's script names (the
reference's Input Intensity, kept under "Other Tests" there, is not among them). A test gives a
signal, not a verdict.

`?constraints=` swaps the whole section. A dark pill, **Constraints Diagnosis**, at the
bottom-left while the section is on screen, switches between them.

| `?constraints=` | what it tries |
| --- | --- |
| *(none)* | **Guided Tests**, the team's script of 2026-12-17 and the default since: a scrolly whose stage is the tree. Twenty steps for Boston: how the constraint is found (the tree's first layer); then for each branch a step that grows its modules and closes the view in on them, for each module a step that grows its tests, and for each test a step with its chart under the words and a green, gray or red flag set on its leaf; last, the view opens to the whole tree, each side's flags are counted, and every leaf opens its module. **The page ends there**: while it is on, main's close for the section, Levers for Change and its close are hidden, with every way to Levers (top bar, menu, pager, landing, journey panel) |
| `pathway` | **Original Tree Framework**: the section as first built, unchanged: the walk, the analysis, the sandbox, then Levers for Change. It was the default until 2026-12-17 |

- The tree, its figures and the link out are in `src/data/diagTree.ts`; the telling in
  `src/components/pages/OpenDiagnosis.tsx`; the charts in `src/components/pages/diagCharts.tsx`.
- **The tree is drawn in the original's hand** (the walk's `.nv-card` / `.nv-edge`): white cards
  on a thin border, the first question's card dashed, elbow lines at 1.7px, and the card being
  read at 2.2px. But the whole tree is one grey (`#8a867e`, the walk's question-card grey), not
  the walk's teal and rust for the two sides, which sat too near the flags' green and red: the
  flags alone carry colour. The view keeps the tree above the flag key at the
  stage's foot, so a short window does not run the lowest cards under it.
- **What follows the section is hidden by CSS**, keyed on `html[data-constraints="guided"]`
  (set by `ConstraintsSection.tsx`, rules in `open-diagnosis.css`). Main's section tracker read
  a hidden section's top as 0, "scrolled past", so a port patch makes it skip a section that is
  not drawn.
- **When a test is flagged** is the reference tool's own rule, ported into
  `src/data/diagSignals.ts` from `~/Desktop/cities-tool` (origin/main `1516384`, 2026-12-15:
  `DiagnosisHub.tsx`, `lib/demandSignals.ts`, `lib/amenityVerdicts.ts`). Red: the test reads as
  a possible constraint. Green: it does not. Gray: no clear signal, or no reading. For example,
  crime is worse or better than national on the mean of its yearly values, and a trend is named
  only when |t| > 2 and the fitted change is at least 15 points over six or more years; home
  values within a quarter of a point a year of what their starting level predicts are gray.
- **Figures**: for Boston, what this repo already holds wherever a test can be read from it (the
  metro's shift-share and home values by year in `driverData.ts`; crime, school achievement, air
  quality and job access in `amenityData.ts`), and the reference's page, read by hand on
  2026-12-16, for the rest. No new pull was made. City A, City B and City C are made up, one
  pattern each, and say so on the stage and on each chart.
- **The charts** under each test are small forms of what the module tool draws for it (bars, a
  waterfall, a rank, slopes, yearly lines), not the tool's own charts. Spatial Structure and
  Density has no signal and no chart yet.
- **The link out** (`MODULE_TOOL`) is a stand-in: the reference tool's own module pages,
  Boston's whichever city is picked, each test at its own page (`?view=…&focus=…`).
- The copy is bracketed placeholder, the guided telling's taken from the team's script; the
  tree's own words (its questions, the tests' names, the form of each reading) are the
  reference's.
- To confirm with the team: the guided telling as the default (one constant,
  `DEFAULT_CD_VARIANT`); its last step's header, "The Likely Constraint"; that the reference's
  own amenities test (the premium of home values over pay) is not one of the five tests the
  script lists, so it is not a step.
- Earlier tellings of the overview are in git history: "Test Bench" and "Module Explorer"
  (October 2026, last in commit `334f13d`), and "Unfolding Tree" and "Module Briefs"
  (2026-12-16, removed the next day; last in `19ccdd8`).

## Part 2 opening

Part two opens on main's teal band (`#seam`, built by main's script) with its title and text only:
the cards main draws there (part one's three sections, part two's two, each with a small chart)
are cut by a port patch (2026-12-08). A `?part2=` study of other openings ran on 2026-12-07 and
was removed. Its line is the team's intro text (a second port patch, 2026-12-17): "Now that
we’ve taken a look at who you and your metro are, we can move onto finding the most likely
constraints to growth here." Main's own line named Boston and its quadrant.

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
  of terms to filter beside the one open term: a small graphic, its definition and why it
  matters to a city (each under a heading with its pictogram), how it is measured and its
  related terms. Every term has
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

  - the **Definition**, a sentence or two, in the source's own words where they were already
    short (Tradability keeps main's key of its three tiers). The sheet's three terms were the
    Atlas's, about countries and products; since 2026-12-16 they are written for a city and
    its industries: RCA is a city's share of the country's jobs in an industry against its
    share of all the country's jobs (the number Specialization gives, read the other way
    round), and the outlook index and Feasibility are about a city's industries;
  - **Why It Matters to a City**, on the terms that are a concept (not on Closest peers,
    which is a note on method, or the two industry levels). Complexity's is main's own
    paragraph; the others are drafts to check with the team;
  - **How It's Measured** and **In the Data** (the dataset and its years), a line each, taken
    from main's entries, the notes at the head of main's data files (`src/legacy/*.js`) and
    the reference tool itself: its catalogue of indicators
    (`cities.taimur.sh/data/indicators.parquet`) and the method notes on its page. Feasibility
    has neither yet: the sheet gives no rule and the reference has no measure by that name, so
    both are placeholders.
  - under How It's Measured, on six terms, **Show the Formula**: a toggle, closed until
    asked for, over the equations (`src/info/formulas.ts`, `src/info/TermFormula.tsx`). RCA,
    Complexity (the two complexity indices) and the Complexity Outlook Index are the Atlas of
    Economic Complexity's glossary, equation for equation, written for metros and industries
    (metro m and industry i, jobs in place of exports); Specialization and Peer metros are
    this tool's own ratio in symbols; Feasibility is the Atlas's Distance turned round, marked
    to confirm. They are MathML, drawn by the browser: no library.

  The sheet's definitions are kept word for word beside the rewritten ones (`sheet`, not
  shown); the three topics and the related terms are this branch's.

  The page's own marks follow part one's (since 2026-12-10): the term list is part one's list
  of statements (rows on hairlines, the chosen row on the deeper tint), and the Definition and
  Why It Matters to a City are set off as part one sets off what kind of place the city is
  (between two rules, a pictogram and its heading in the teal). Nothing in the glossary is
  marked by a rule at its left, and no icon follows a name in the term list.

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
  `engines.tsx`, `letters.tsx`, `icons.tsx`, `iso.tsx`) and 24 small pictures (`sprites/`, plain files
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
  who live inside and leave, people who live and work inside. The figures stand still under
  prefers-reduced-motion.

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
  outlook is how many long words are one letter away. RCA counts a city's workers in an
  industry against its fair share of all the country's workers (since 2026-12-16; it counted a
  country's containers of world trade), the closest peers are the nearest buildings on a map in place of
  ranked bars, and the two industry levels show six everyday businesses under their real
  NAICS codes, boxed together by the first two, four or six digits (the three levels the
  tool draws). In Specialization, Tradability and RCA the graphic's own examples play by
  themselves, one after the next, until the reader picks one.

  The pictures are rendered objects and buildings, drawn the way the Growth Lab's Malawi and
  Complexity Ladder prototypes draw theirs, with no shadows; a person is a flat silhouette, and
  a flat pictogram stands in where a thing has no object. They are NVIDIA SimReady assets
  (CC BY 4.0, via codepawl/simready-glb, as simplified for the Complexity Ladder explainer)
  and buildings from Kenney's City Kits (kenney.nl, CC0). Under the glossary's browser, only the credit the SimReady assets' CC BY licence requires
  (the fuller line was removed on 2026-12-10).

  The graphics are a **study** (since 2026-12-09), in two parts since 2026-12-10
  (`src/info/figures/look.ts`):

  **Which graphic a card shows is chosen on the card**, in its head beside the term's name.
  Every term has all three kinds; one choice holds from term to term and `?graphics=`
  remembers it.

  - **Pixel Art** (the default since 2026-12-16): every term drawn as a grid of pixels, in two
    versions switched from the frame's tabs (the one picked holds from term to term, to
    compare them):
    - **Dense** (`src/info/figures/pixel/`): **a dense made-up city seen from above and to
      one side, with what the term says written over it.** The city is grown by rule from a
      few numbers (`city.ts`: a grid of streets where the ground is built-up, each block cut
      into lots and built on, towers at the centre thinning to houses and then farmland) and
      painted building by building on a grid 864 pixels wide, about one pixel of a dense
      screen each (`px.ts`); no real place, no data, no picture files, no script. What a
      drawing says is not painted: its lines, labels and marks are the site's own type and
      colours in an SVG over the grid (`note.tsx`, `PixelStage.tsx`). One region serves Metro
      area (its counties, the workers' ties, the line round them), Admin area (its city
      nearer, the limits along its streets, who crosses them) and Tradability (a firm and
      where its buyers are); Peer metros and Closest peers are small cities side by side; the
      two industry levels pick six businesses out of a district and stand a sign on each, its
      group's pictogram on its group's colour by the digits read (the key under the drawing
      lists the groups by sign); Specialization marks an industry's workplaces in a city and
      across the country; RCA marks a dozen of the country's workers twice over, in one
      industry and in all of them, and fills the ones in the city; and the three complexity
      terms set the letters toy in a district of nine works. Each says what the term's
      illustration says and reads out the same lines. Nothing see-through lies over a
      building: a limit is its line and a thing picked out is under a sign and inside a white
      rim. A line that lies on the ground (a metro's line, a city's limits, the edge of the
      table a small city stands on) runs behind the buildings in front of it: the stage draws
      the buildings again over such lines (`under` in `PixelStage.tsx`), so the city's limits
      are laid on streets where most of the line is still in sight. In Metro area and Admin
      area what stands outside the line is stepped back a little, in the painting itself
      (`back` in `city.ts`, `painted` in `land.ts`).
    - **Rough Draft** (`src/info/figures/pixel-draft/`): the first round, as committed in
      `334f13d`: chunkier pixels on a grid 288 wide, a handful of buildings a scene, bitmap
      letters and people. Kept as it was, so its RCA is still two container ships, a
      country's share of world trade.
  - **Illustration** (`?graphics=illustration`): the term's one to three illustrations,
    switched from tabs in the frame.
  - **Sketch** (`?graphics=sketch`): the same illustrations hatched and drawn by hand, on
    paper.

  Taken out on 2026-12-16: **Data Chart** (a chart of real figures on every term but the two
  industry levels) and **Scroll Explainer** (the card as a short scrolly on seven terms, a
  stage pinned across the card from 1200px up); both are in commit `334f13d`. **Pick A
  City** (a graphic with a menu of four example metros, Boston, Houston, Detroit and Las
  Vegas, on seven terms) is kept in the code but offered nowhere: `src/info/figures/city.tsx`
  (its head says how to bring it back), its snapshot `src/info/figures/cities.ts`, pulled from
  the reference tool's files (cities.taimur.sh) by `scripts/build-glossary-cities.mjs`, and
  `src/info/figures/data.ts`, which reads every US metro from main's page. Nothing imports
  them, so the build leaves them out. The script needs the `duckdb` CLI. Where its figures
  differ from part one: industries are NAICS 4-digit groups where part one's are 6-digit, and
  the complexity rank is that source's (Boston 7th of 387; part one says 8th of 382, from
  another build). Peers are main's own for Boston; for any other place they are the nearest
  on a few of the tool's measures, a simpler match marked to confirm on the page.

  **How the card's space is used is the dropdown's**: a dark pill at the bottom left of the
  glossary, "Glossary Layout", kept in the address as `?card=`. The card is one grid of three
  parts (text, graphic, facts) and a layout places them, by the stylesheet alone (`data-card`
  on the page's root; the block "The card's layouts" in `src/info/info.css`). From 1200px up:

  - **Graphic First** (the default since 2026-12-16): the graphic across the top, the
    Definition and Why It Matters to a City in two columns under it.
  - **Graphic to Side** (`?card=side`): the graphic beside the text, taking over half the
    card and drawn larger (its words stay at 13px: only the drawing grows).

  Each term's wordless sign stands by its name in the term list (`src/info/figures/signs.tsx`).
  Under 1200px every layout is one column (Graphic First leads with the graphic). Five more
  were tried and taken out: Graphic Left, Compact, Text First and Wide Graphic on 2026-12-10,
  and No Menu Logos + Narrow Graphics (the page as first built) on 2026-12-16.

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
scripts/build-glossary-cities.mjs
                            the figures of the glossary's Pick A City graphics (kept, not shown)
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
                            small graphics (figures/sprites/ their pictures, figures/pixel/ and
                            figures/pixel-draft/ the two pixel versions, figures/cities.ts the
                            figures of the Pick A City set, kept but not shown); info.css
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
