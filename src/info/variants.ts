/* The versions of the About page and the Glossary (Dec 2026) — a STUDY,
   like the Constraints Diagnosis one (src/components/constraintsVariants.ts):
   each page is drawn several ways, from a column of placeholder copy to a
   fuller layout, and a dark pill at the bottom left switches between them.
   ?about= and ?glossary= remember the choice, so a link or a reload opens on
   the same version.

   No version brings styling of its own. Each is a pattern another Growth Lab
   tool already uses (the note says which), set in this site's type, colours
   and controls. */

import type { VariantOption } from "../components/VariantPill";

/* (Tabs and Overview versions were tried and removed, Dec 2026: the
   user's call; an old ?about=tabs or ?about=overview link opens Text Only) */
export type AboutVariant = "text" | "side";

export const DEFAULT_ABOUT_VARIANT: AboutVariant = "text";

/* simplest first */
export const ABOUT_VARIANTS: VariantOption<AboutVariant>[] = [
  { id: "text", label: "Text Only", note: "one column of placeholder copy under its headings, as the Viz Hub's About" },
  { id: "side", label: "Side Navigation", note: "the Atlas and Metroverse pattern: a list of sections that follows the scroll" },
];

/** "window" is not a page: it is main's glossary as main has it, a dialog
 *  over whatever is on screen, kept in the list as the one to compare with */
export type GlossaryVariant = "list" | "expand" | "index" | "browser" | "window";

export const DEFAULT_GLOSSARY_VARIANT: GlossaryVariant = "list";

export const GLOSSARY_VARIANTS: VariantOption<GlossaryVariant>[] = [
  { id: "list", label: "List", note: "every term on one page, A to Z, as the window's entries" },
  { id: "expand", label: "Expandable", note: "the Atlas glossary's rows: a term opens its entry" },
  { id: "index", label: "Grouped Index", note: "an index by topic, then each entry with how it is measured" },
  { id: "browser", label: "Term Browser", note: "a list to filter beside the one open term, where it is used and what it relates to" },
  { id: "window", label: "Window", note: "as on main: a dialog over the page, five entries" },
];

export function readVariant<T extends string>(param: string, options: readonly VariantOption<T>[], fallback: T): T {
  const v = new URLSearchParams(window.location.search).get(param);
  return options.some((s) => s.id === v) ? (v as T) : fallback;
}

/** remember the version in the URL, keeping the hash (the default carries
 *  no param) */
export function writeVariant<T extends string>(param: string, v: T, fallback: T) {
  const url = new URL(window.location.href);
  if (v === fallback) url.searchParams.delete(param);
  else url.searchParams.set(param, v);
  history.replaceState(history.state, "", url.pathname + url.search + url.hash);
}
