import { useEffect, useMemo, useRef, useState } from "react";
import { cityCountryName, cityShortName } from "../data/content";
import { convertPath, suggestedPath, type TreeVariant } from "../data/figures";
import { DEFAULT_WALK_SHAPE, walkShape } from "./pages/walkShapes";
import { ConstraintNarrative } from "./pages/ConstraintNarrative";
import {
  BranchAnalysisPage,
  DEFAULT_BA_FULL,
  DEFAULT_BA_LAYOUT,
  type BaLayout,
} from "./pages/BranchAnalysisPage";
import { TreeSandboxPage } from "./pages/TreeSandboxPage";
import { OpenDiagnosis } from "./pages/OpenDiagnosis";
import { SectionVariantSwitch } from "./SectionVariantSwitch";
import { readCdVariant, writeCdVariant, type CdVariant } from "./constraintsVariants";

interface ConstraintsSectionProps {
  city: string;
  /** derived from the app-wide mode, for the sections that only need the shape */
  treeVariant: TreeVariant;
  showThemes: boolean;
  /** the descent picked on the diagnostic pathway (ids below the root) */
  branchPath: string[];
  onSelectBranch: (path: string[]) => void;
  /** the scrolly reports its own page from its sticky track */
  onPhaseInView: (pageId: string) => void;
}

/** City Constraints — this branch's section: the chart, the guided walk
 *  down the diagnostic pathway, and the branch analysis that follows. It is
 *  drawn into v-3's page (src/legacy) where its placeholder section was.
 *
 *  The section tells ONE walk (Sept 2026): the zoomed walk over the
 *  four-quadrant forked tree. The user-flow switch and the tellings it chose
 *  between — the initial draft, the guided walk, the shortened guided walk —
 *  came off with that decision; see git history.
 *
 *  Since Oct 2026 the WHOLE section is also the subject of a study, and
 *  since Dec 2026 that study follows the team's new framework: the tree as
 *  an overview, with a flag on each test that reads as a possible
 *  constraint and a way out to the module tool, told on the team's own
 *  script (constraintsVariants.ts, ?constraints=). That telling is the
 *  default; the walk is kept as the "Original Tree Framework". */
export function ConstraintsSection({
  city,
  treeVariant,
  showThemes,
  branchPath,
  onSelectBranch,
  onPhaseInView,
}: ConstraintsSectionProps) {
  const cityShort = cityShortName(city);
  const country = cityCountryName(city);

  /* The walk tells ONE tree — the four-quadrant forked structure — so the
     shape is settled rather than chosen. This still reads it through
     walkShape() because the branch-analysis section below has to mirror
     whatever the walk drew. */
  const walkVariant = walkShape(DEFAULT_WALK_SHAPE).variant;
  /* The analysis section mirrors the walk's tree, so the app's pick (held on
     the app-wide structure) converts into the walk's. The alias cannot
     recover a shock's SIGN, so a pick that merely mirrors the city's own
     suggestion reads AS the walk's sign-aware suggestion — otherwise the
     schematic would mark a quadrant branch no one chose. */
  const walkPath = useMemo(() => {
    /* "hasn't deviated" is read against the APP's own default for this city
       — projecting the walk's suggestion into the app space instead loses
       the leaf on the one-element quad path and never matches */
    const appSugg = suggestedPath(cityShort, treeVariant);
    return appSugg.join("/") === branchPath.join("/")
      ? suggestedPath(cityShort, walkVariant)
      : convertPath(branchPath, walkVariant);
  }, [cityShort, walkVariant, treeVariant, branchPath]);
  /* the analysis section's schematic floats over the viewport, and it must
     not be up while either neighbour is: the walk's pinned stage above —
     the tree itself, which the schematic would only duplicate while it is
     still on screen — or the sandbox below, which owns the same corner.
     The stage starts as "up": the walk reports its true state on mount. */
  const [sandboxUp, setSandboxUp] = useState(false);
  const [stageUp, setStageUp] = useState(true);
  /* the analysis section's layout study — which of its four layouts, and
     whether full width — is held here rather than in the section (Sept
     2026, the user's call) because the sandbox reads it too: an ending's
     analysis opened under the sandbox's tree is laid out the way the
     section above was set, so the two never read differently */
  const [layout, setLayout] = useState<BaLayout>(DEFAULT_BA_LAYOUT);
  const [full, setFull] = useState(DEFAULT_BA_FULL);

  /* the section study: which telling is up. A switch opens the new one at
     its top — the old one's scroll position means nothing in it */
  const [cdVariant, setCdVariant] = useState<CdVariant>(readCdVariant);
  const switched = useRef(false);
  useEffect(() => {
    if (!switched.current) return;
    switched.current = false;
    document
      .getElementById("page-constraints")
      ?.scrollIntoView({ behavior: "instant", block: "start" });
  }, [cdVariant]);
  /* the telling up, on the page's root, for what main's page around the
     section does with it: under Guided Tests the page ends at its last
     step (open-diagnosis.css) */
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.constraints = cdVariant;
    return () => {
      delete root.dataset.constraints;
    };
  }, [cdVariant]);
  const switchVariant = (v: CdVariant) => {
    switched.current = true;
    writeCdVariant(v);
    setCdVariant(v);
  };
  /* first in both tellings, so a switch keeps the pill mounted */
  const studySwitch = (
    <SectionVariantSwitch variant={cdVariant} onChange={switchVariant} />
  );

  if (cdVariant === "guided")
    return (
      <>
        {studySwitch}
        <OpenDiagnosis cityShort={cityShort} />
      </>
    );

  return (
    <>
      {studySwitch}
      <ConstraintNarrative
        cityShort={cityShort}
        country={country}
        selectedPath={branchPath}
        onSelectPath={onSelectBranch}
        onPhaseInView={onPhaseInView}
        onStageInView={setStageUp}
        variant={treeVariant}
      />

      {/* the analysis schematic mirrors the tree the walk just drew —
          including its shape, so a third branch up there is a third branch
          down here; picks made on it convert back into the app-wide
          structure */}
      <BranchAnalysisPage
        cityShort={cityShort}
        branchPath={walkPath}
        onSelectBranch={(p) => onSelectBranch(convertPath(p, treeVariant))}
        variant={walkVariant}
        showThemes={showThemes}
        floatSuppressed={stageUp || sandboxUp}
        layout={layout}
        full={full}
        onLayout={setLayout}
        onFull={setFull}
      />

      {/* the room off the flow: the whole tree again, live, after the guided
          read has finished with its one ending. It is deliberately AFTER the
          analysis and before the checkpoint — a reader who never opens it has
          missed nothing, and a reader who does has somewhere to put the
          "what about the others?" the guided read provokes. Nothing in it
          reaches the section above: an ending's analysis opens inside the
          sandbox, under its tree, so the page never sends the reader back
          up. */}
      <TreeSandboxPage
        cityShort={cityShort}
        onInView={setSandboxUp}
        layout={layout}
        full={full}
      />
    </>
  );
}
