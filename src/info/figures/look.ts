/* The glossary's graphics as a STUDY, in two parts since 2026-12-10 (the
   user's call: "since the variants all use the same layout, use a
   selection on each page instead of an overall dropdown. in the dropdown,
   add some variants on where the graphic is placed/how much space it takes
   up/other experiments with how the space inside the page's term area is
   used"; then "keep signs and card in the dropdown since it's overall, but
   rename to add logos to menu").

   1. WHICH GRAPHIC a term's card shows is chosen on the card itself, from
      the kinds that term has (KINDS). They were the sets of an overall
      dropdown until that day, each asked for in turn:
      - Illustration: the term's one or two illustrations (./index.ts).
        No city, no made-up figure, no data read.
      - Sketch: the same illustrations hatched and drawn by hand, on paper
        ("create several more sets of variations for these graphics,
        experimenting with the graphic's layout, styling, complexity",
        2026-12-09; of the eight sets tried, the user kept three).
      - Pixel Art: one drawing a term as a small, dense grid of pixels,
        a map drawn from above and to one side (./pixel; "for all terms
        in glossary, add a pixel art variant that uses high density,
        small pixel art (isometric if relevant i.e. depicting a map)",
        2026-12-14). Painted in code: no data, no picture files.
      - Pick A City: a graphic with a city menu, on the six terms the
        tool measures for a place and the admin area (./city.tsx; "limit
        to a small list of example cities").
      - Data Chart: a chart of real figures, on every term (./charts.tsx;
        "graphics that are less abstract and more data driven").
      - Scroll Explainer: the card as a short scrolly, on the seven harder
        terms (./stories.tsx, ../TermStory.tsx; "mini, scrolly-telling
        style explainers ... what a term is and why it matters for a
        city"). From 1200px up it is a stage pinned across the whole card
        with one large scene (./storiesWide.tsx; "feel comfortable with
        making significantly more immersive graphics for this version
        (can break from current layout)"): the layouts below do not apply
        to it, and the term list folds into its menu to give it the
        page's width.
      One choice holds from term to term and is kept in the address
      (?graphics=); a term that lacks the kind chosen shows its
      illustration, and its card offers only the kinds it has.

   2. HOW THE CARD'S SPACE IS USED is the dropdown's now (LAYOUTS): a dark
      pill at the bottom left of the glossary (VariantPill, in
      GlossaryPage.tsx), kept in the address as ?card=. Each layout is the
      stylesheet's alone (it is on the page's root as data-card): the card
      is one grid of three parts (text, graphic, facts) and a layout
      places them. Three are left, named and ordered by the user:
      - Graphic to Side, the one the page opens on: the graphic beside the
        text, taking over half the card and drawn larger, and each term's
        sign by its name in the list.
      - No Menu Logos + Narrow Graphics: the page as first built, a
        narrower panel and no signs.
      - Graphic First: the graphic across the top.
      Seven were tried. The user's calls, in order: "get rid of overall
      variants 4, 5, 6. make option 7 first + default + renumber things"
      (out went Graphic Left, Compact and Text First; the logos became the
      default), then "rename graphic beside to no menu logos + narrow
      graphics. rename #1 to graphic to side. then make #1 use wide by
      default, get rid of wide graphic option". Graphic First keeps the
      signs too: only the layout named for having none goes without (my
      reading of that last call).

   Local snapshots of what was tried and removed are under the git refs
   refs/snapshots/glossary-*. */

export type Kind = "idea" | "sketch" | "pixel" | "city" | "chart" | "story";

/** the kinds of graphic, in the order a card offers them; `param` is the kind's name in the address (they are
 *  the ids the sets had, so an old link still opens what it did) */
export const KINDS = [
  { id: "idea", label: "Illustration", param: "" },
  { id: "sketch", label: "Sketch", param: "sketch" },
  { id: "pixel", label: "Pixel Art", param: "pixel-art" },
  { id: "city", label: "Pick A City", param: "pick-a-city" },
  { id: "chart", label: "Data Chart", param: "data-charts" },
  { id: "story", label: "Scroll Explainer", param: "scroll-explainers" },
] as const satisfies readonly { id: Kind; label: string; param: string }[];

export const LAYOUTS = [
  { id: "side", label: "Graphic to Side", note: "the graphic beside the text, over half the card and drawn larger; each term’s sign by its name in the list" },
  { id: "narrow", label: "No Menu Logos + Narrow Graphics", note: "as first built: a narrower panel beside the text, and no signs in the list" },
  { id: "top", label: "Graphic First", note: "the graphic across the top, the text in two columns under it" },
] as const satisfies readonly { id: string; label: string; note: string }[];

/** the layouts whose term list carries each term's sign: every one but the one named for having none */
export const hasLogos = (id: LayoutId) => id !== "narrow";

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

/** "?graphics=sketch" is a kind; anything else is the illustration */
export const readKind = (): Kind => KINDS.find((k) => k.param && k.param === read(KIND_PARAM))?.id ?? "idea";
export const writeKind = (id: Kind) => write(KIND_PARAM, KINDS.find((k) => k.id === id)!.param);

/** "?card=narrow" is a layout; anything else is the first */
export const readLayout = (): LayoutId => LAYOUTS.find((l) => l.id === read(LAYOUT_PARAM))?.id ?? LAYOUTS[0].id;
export const writeLayout = (id: LayoutId) => write(LAYOUT_PARAM, id === LAYOUTS[0].id ? "" : id);
