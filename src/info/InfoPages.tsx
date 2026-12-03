import { useEffect, useRef, useState } from "react";
import { VariantPill } from "../components/VariantPill";
import { AboutPage } from "./AboutPage";
import { GlossaryPage } from "./GlossaryPage";
import { InfoShell, type InfoPageId, type ToolSection } from "./InfoShell";
import { GLOSSARY_VARIANTS, type GlossaryVariant } from "./variants";

/* The app's two informational pages, About and the Glossary (the name is
   Metroverse's for its own), each drawn in several versions: variants.ts
   lists them, AboutPage.tsx and GlossaryPage.tsx draw them, and info.css
   dresses them in the site's own type, colours and controls.

   Like the Decision Tree page they lie over the tool, which stays mounted
   and hidden underneath, and App.tsx routes them: "#about",
   "#about/<section>", "#glossary", "#glossary/<term>". */

/** "about" → the About page; "about/team" → that section of it;
 *  "glossary/complexity" → that term */
export function parseInfo(slug: string): { page: InfoPageId; anchor: string | null } | null {
  const [head, ...rest] = slug.split("/");
  if (head !== "about" && head !== "glossary") return null;
  return { page: head, anchor: rest.join("/") || null };
}
export const infoSlug = (page: InfoPageId, anchor: string | null) => (anchor ? `${page}/${anchor}` : page);

interface InfoPagesProps {
  page: InfoPageId;
  /** the section or term the address asks for; n changes on every ask */
  target: { id: string | null; n: number };
  /** the section or term the address should name */
  onAnchor: (id: string | null) => void;
  /** the glossary's version is the app's to hold: it decides whether a
   *  Glossary link opens this page or main's window */
  glossaryVariant: GlossaryVariant;
  onGlossaryVariant: (v: GlossaryVariant) => void;
  sections: ToolSection[];
  onClose: () => void;
  onHome: () => void;
  onJourney: () => void;
  onGlossary: (opener: HTMLElement) => void;
}

export function InfoPages({
  page,
  target,
  onAnchor,
  glossaryVariant,
  onGlossaryVariant,
  sections,
  onClose,
  onHome,
  onJourney,
  onGlossary,
}: InfoPagesProps) {
  const scroller = useRef<HTMLDivElement>(null);
  /* the tool underneath is hidden, not removed (info.css) */
  useEffect(() => {
    document.documentElement.dataset.infopage = page;
    return () => {
      delete document.documentElement.dataset.infopage;
    };
  }, [page]);

  /* keyed by page: each page is a scroller of its own, so it starts from its
     top (or from the section or term its address names) */
  return (
    <InfoShell key={page} page={page} scroller={scroller} onClose={onClose} onHome={onHome} onJourney={onJourney} onGlossary={onGlossary}>
      {page === "about" ? (
        <AboutPage scroller={scroller} target={target} onAnchor={onAnchor} sections={sections} />
      ) : (
        glossaryVariant !== "window" && (
          <GlossaryPage
            scroller={scroller}
            target={target}
            onAnchor={onAnchor}
            variant={glossaryVariant}
            onVariant={onGlossaryVariant}
            sections={sections}
          />
        )
      )}
    </InfoShell>
  );
}

/** While the glossary's version is "Window" there is no page to carry the
 *  versions' pill, so it stands beside main's window whenever that is open:
 *  the way back to the page versions. */
export function GlossaryWindowPill({ variant, onChange }: { variant: GlossaryVariant; onChange: (v: GlossaryVariant) => void }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const ov = document.getElementById("glossaryOverlay");
    if (!ov) return;
    const read = () => setOpen(ov.classList.contains("open"));
    const watch = new MutationObserver(read);
    watch.observe(ov, { attributes: true, attributeFilter: ["class"] });
    read();
    return () => watch.disconnect();
  }, []);
  if (!open || variant !== "window") return null;
  return <VariantPill name="Glossary" options={GLOSSARY_VARIANTS} value={variant} onChange={onChange} className="ip-sv" />;
}
