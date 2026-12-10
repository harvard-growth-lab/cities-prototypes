import { useEffect, useRef } from "react";
import { AboutPage } from "./AboutPage";
import { GlossaryPage } from "./GlossaryPage";
import { InfoShell, type InfoPageId, type ToolSection } from "./InfoShell";

/* The app's two informational pages, About and the Glossary (the name is
   Metroverse's for its own): AboutPage.tsx and GlossaryPage.tsx draw them,
   and info.css dresses them in the site's own type, colours and controls.
   (Each was drawn several ways, switched from a pill, until 2026-12-08.)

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
        <GlossaryPage scroller={scroller} target={target} onAnchor={onAnchor} />
      )}
    </InfoShell>
  );
}
