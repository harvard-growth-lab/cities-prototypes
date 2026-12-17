/* The glossary's graphics as a STUDY, in two parts since 2026-12-10 (the
   user's call: "since the variants all use the same layout, use a
   selection on each page instead of an overall dropdown. in the dropdown,
   add some variants on where the graphic is placed/how much space it takes
   up/other experiments with how the space inside the page's term area is
   used").

   1. WHICH GRAPHIC a term's card shows is chosen on the card itself
      (KINDS). Two since 2026-12-17: Pixel Art and Illustration, in her
      order (2026-12-16: "remove variants other than pixel art,
      illustration, sketch (keep in order), but keep in background the
      content for pick a city in case we restore"; 2026-12-17: "get rid of
      sketch variant in glossary"):
      - Pixel Art, the one the page opens on: a term drawn as a fine grid
        of pixels (./pixel; "for all terms in glossary, add a pixel art
        variant that uses high density, small pixel art", 2026-12-14). Two
        versions, the frame's tabs (the user's call, 2026-12-16: "one
        should hold the version in the previous commit, and one should
        hold the current version that has become more isometric/dense"):
        Rough Draft, the first round as committed in 334f13d
        (./pixel-draft), and Denser Pixel Style (./pixel): a whole made-up
        city with notes over it for the terms about places, things drawn
        as themselves for the rest. Rough Draft is the tab a card opens on
        (the user's call, 2026-12-17, with the second tab's name). Painted
        in code: no data, no picture files.
      - Illustration: the term's one to three illustrations (./index.ts).
        No city, no made-up figure, no data read.
      Every term has both. One choice holds from term to term and is kept
      in the address (?graphics=).

      Taken out on 2026-12-16: Data Chart (a chart of real figures per
      term) and Scroll Explainer (the card as a short scrolly, with a
      pinned stage from 1200px up); both are in commit 334f13d. Sketch
      (the illustrations hatched and drawn by hand, on paper) went on
      2026-12-17; it is in commit 19ccdd8. Pick A
      City is kept in the code, not offered: ./city.tsx holds its graphics
      (CITY_FIGURES) and how to bring it back.

   2. HOW THE CARD'S SPACE IS USED is the dropdown's (LAYOUTS): a dark pill
      at the bottom left of the glossary (VariantPill, in GlossaryPage.tsx),
      kept in the address as ?card=. Each layout is the stylesheet's alone
      (it is on the page's root as data-card): the card is one grid of
      three parts (text, graphic, facts) and a layout places them. Two are
      left, with each term's sign by its name in the list in both:
      - Graphic to Side, the one the page opens on (the user's call,
        2026-12-17; Graphic First was the default for a day): the graphic
        beside the text, taking over half the card and drawn larger.
      - Graphic First: the graphic across the top, the text in two columns
        under it.
      Under 1200px both are one column with the graphic first (2026-12-17,
      the user's call), Definition and Why It Matters stacked under one
      rule between them.
      Seven were tried. Out went Graphic Left, Compact, Text First and Wide
      Graphic on 2026-12-10, and No Menu Logos + Narrow Graphics (the page
      as first built, a narrow panel and no signs) on 2026-12-16.

   Local snapshots of what was tried and removed are under the git refs
   refs/snapshots/glossary-*. */

export type Kind = "pixel" | "idea";

/** the kinds of graphic, in the order a card offers them; `param` is the kind's name in the address (the first
 *  carries none) */
export const KINDS = [
  { id: "pixel", label: "Pixel Art", param: "" },
  { id: "idea", label: "Illustration", param: "illustration" },
] as const satisfies readonly { id: Kind; label: string; param: string }[];

export const LAYOUTS = [
  { id: "side", label: "Graphic to Side", note: "the graphic beside the text, over half the card and drawn larger" },
  { id: "top", label: "Graphic First", note: "the graphic across the top, the text in two columns under it" },
] as const satisfies readonly { id: string; label: string; note: string }[];

export type LayoutId = (typeof LAYOUTS)[number]["id"];

const KIND_PARAM = "graphics";
const LAYOUT_PARAM = "card";

const read = (name: string) => new URLSearchParams(window.location.search).get(name);
/** keep a choice in the address, with the hash; the first choice carries no param */
function write(name: string, value: string) {
  const url = new URL(window.location.href);
  if (value) url.searchParams.set(name, value);
  else url.searchParams.delete(name);
  history.replaceState(history.state, "", url.pathname + url.search + url.hash);
}

/** "?graphics=illustration" is a kind; anything else (an old link to a kind taken out among them) is the first */
export const readKind = (): Kind => KINDS.find((k) => k.param && k.param === read(KIND_PARAM))?.id ?? KINDS[0].id;
export const writeKind = (id: Kind) => write(KIND_PARAM, KINDS.find((k) => k.id === id)!.param);

/** "?card=top" is a layout; anything else is the first */
export const readLayout = (): LayoutId => LAYOUTS.find((l) => l.id === read(LAYOUT_PARAM))?.id ?? LAYOUTS[0].id;
export const writeLayout = (id: LayoutId) => write(LAYOUT_PARAM, id === LAYOUTS[0].id ? "" : id);
