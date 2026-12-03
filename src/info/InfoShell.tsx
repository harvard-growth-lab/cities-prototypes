import { useEffect, type ReactNode, type RefObject } from "react";
import { JourneyIcon } from "../components/icons";

export type InfoPageId = "about" | "glossary";

/** one of the storyline's sections, as main's page lists it: what the About
 *  page links to and the Glossary says a term appears in */
export interface ToolSection {
  name: string;
  /** its address: "#overview" */
  slug: string;
  /** the ids of its pages and rail steps */
  pages: string[];
}

interface InfoShellProps {
  page: InfoPageId;
  /** the page is its own scroller, as the tool's .pages is */
  scroller: RefObject<HTMLDivElement | null>;
  /** back to what lies underneath: the tool, or the landing */
  onClose: () => void;
  /** the logo: back to the landing */
  onHome: () => void;
  onJourney: () => void;
  /** the masthead's Glossary link: main's own call, which the app routes to
   *  the glossary page or lets through to main's window */
  onGlossary: (opener: HTMLElement) => void;
  children: ReactNode;
}

/** The frame an informational page stands in (Metroverse's name for its
 *  About and FAQ): the tool's masthead, with the page it is on marked the
 *  way the tool marks City Diagnosis, and the page under it, scrolling as
 *  one — the masthead scrolls away, as in the tool. The page lies over the
 *  tool, which stays mounted and hidden underneath (info.css), like the
 *  Decision Tree page. */
export function InfoShell({ page, scroller, onClose, onHome, onJourney, onGlossary, children }: InfoShellProps) {
  useEffect(() => {
    scroller.current?.focus({ preventScroll: true });
  }, [scroller, page]);

  const current = (id: InfoPageId) => (page === id ? { className: "current-page", "aria-current": "page" as const } : {});
  return (
    <div ref={scroller} className="ip-page" tabIndex={-1} aria-label={page === "about" ? "About" : "Glossary"}>
      {/* main's masthead, class for class (the Explainers view carries a copy too) */}
      <div className="toolbar">
        <button className="logo-btn" onClick={onHome} title="Back to start">
          <img alt="Growth Lab" src="legacy/assets/gl_logo.png" />
        </button>
        <div className="spacer"></div>
        <nav className="toolbar-links">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              onClose();
            }}
          >
            City Diagnosis
          </a>
          <a href="#about" {...current("about")}>
            About
          </a>
          <a
            href="#glossary"
            {...current("glossary")}
            onClick={(e) => {
              e.preventDefault();
              onGlossary(e.currentTarget);
            }}
          >
            Glossary
          </a>
          <a href="#decision-tree">Decision Tree</a>
        </nav>
        <button className="btn-journey" onClick={onJourney}>
          <JourneyIcon />
          My Learning Journey
        </button>
      </div>
      {/* main drops the masthead's links under 900px; these pages are only
          reachable through them, so the way back and across is kept as a row */}
      <nav className="ip-crumbs" aria-label="Pages">
        <a
          href="#"
          onClick={(e) => {
            e.preventDefault();
            onClose();
          }}
        >
          ← City Diagnosis
        </a>
        <a href="#about" {...current("about")}>
          About
        </a>
        <a
          href="#glossary"
          {...current("glossary")}
          onClick={(e) => {
            e.preventDefault();
            onGlossary(e.currentTarget);
          }}
        >
          Glossary
        </a>
      </nav>
      {children}
    </div>
  );
}

/** the Atlas's closing block ("Explore more Growth Lab work"): two ways on,
 *  under a rule */
export function MoreGrowthLab({ title, items }: { title: string; items: { label: string; href: string; note: ReactNode }[] }) {
  return (
    <footer className="ip-more">
      <img className="ip-more-logo" alt="Growth Lab" src="legacy/assets/gl_logo.png" />
      <div className="ip-more-body">
        <h2>{title}</h2>
        <ul>
          {items.map((it) => (
            <li key={it.label}>
              <a href={it.href} target="_blank" rel="noopener">
                {it.label}
                <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </a>
              <span>{it.note}</span>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
