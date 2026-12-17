/* Section-level variants of Constraints Diagnosis: a STUDY, chosen with
   ?constraints=.

   The section as first built is the original tree framework: a walk down
   one tree to one ending, whose ending decides the modules the analysis
   reads. In Dec 2026 the team took a new framework, after part 4 of the
   reference tool (cities.taimur.sh/usa/place/boston-ma): the reader is not
   led down one path any more but given an overview of the tree, with a
   flag on each test that reads as a possible constraint; the modules
   themselves are read in a separate tool (src/data/diagTree.ts,
   src/components/pages/OpenDiagnosis.tsx).

     guided    the team's own script (2026-12-17), and the DEFAULT since it
               was written: a scrolly whose stage is the tree. It grows a
               layer at a time and the view closes in on the part being
               read; each test is a step, with its chart under the words
               and a flag set on its leaf; the view opens to the whole
               tree at the end, where every leaf opens its module. The
               page ends there: what main's page has after the section
               (its close, Levers for Change) is hidden while it is on
     pathway   the original tree framework, kept as it was: the walk, the
               analysis, the sandbox

   Making `guided` the default is my reading of the script, which runs from
   part two's opening card straight into its first step; the original was
   the default until then. One constant, below, to put it back.

   Earlier tellings of the overview went the same way: "Test Bench" and
   "Module Explorer" (Oct 2026, last in 334f13d), then "Unfolding Tree" and
   "Module Briefs" (2026-12-16, removed the next day on the user's call;
   last in 19ccdd8). A link that still names one opens the default.

   Unlike the site layout (a navigation, since v-3 reads it at boot), the
   section variant is plain React state; the URL only remembers it, so a
   link or a reload opens on the same variant. */

export type CdVariant = "pathway" | "guided";

export const DEFAULT_CD_VARIANT: CdVariant = "guided";

export const CD_VARIANTS: { id: CdVariant; label: string; note: string }[] = [
  { id: "guided", label: "Guided Tests", note: "the tree grows and zooms; each test sets a flag on it" },
  { id: "pathway", label: "Original Tree Framework", note: "the walk: the tree leads to one ending" },
];

const PARAM = "constraints";

export function readCdVariant(): CdVariant {
  const v = new URLSearchParams(window.location.search).get(PARAM);
  return CD_VARIANTS.some((s) => s.id === v) ? (v as CdVariant) : DEFAULT_CD_VARIANT;
}

/** remember the variant in the URL, keeping the hash (the default carries
 *  no param) */
export function writeCdVariant(v: CdVariant) {
  const url = new URL(window.location.href);
  if (v === DEFAULT_CD_VARIANT) url.searchParams.delete(PARAM);
  else url.searchParams.set(PARAM, v);
  history.replaceState(history.state, "", url.pathname + url.search + url.hash);
}
