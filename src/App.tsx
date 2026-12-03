import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DEFAULT_CITY, cityShortName } from "./data/content";
import {
  DEFAULT_TREE_MODE,
  modeThemes,
  modeVariant,
  suggestedPath,
} from "./data/figures";
import { explainerById } from "./explainers/registry";
import { LegacyShell } from "./legacy/LegacyShell";
import { initLegacy } from "./legacy";
import type { LegacyApi } from "./legacy/bridge";
import { ConstraintsSection } from "./components/ConstraintsSection";
import { ExplainersContent } from "./components/ExplainersContent";
import { DecisionTreePage } from "./film/DecisionTreePage";
import { stopIndex } from "./film/beats";
import type { TreeVariant } from "./film/tree";
import { GlossaryWindowPill, InfoPages, infoSlug, parseInfo } from "./info/InfoPages";
import type { InfoPageId, ToolSection } from "./info/InfoShell";
import {
  DEFAULT_GLOSSARY_VARIANT,
  GLOSSARY_VARIANTS,
  readVariant,
  writeVariant,
  type GlossaryVariant,
} from "./info/variants";

/* ---------- URL hash routing ----------
   v-3's page owns navigation (landing <-> tool, the section switch, the
   scroll spy). The hash mirrors what it shows ("#overview", "#tradableSection",
   …, "#explainers" for the gallery, or "#explainers/<id>" for one open
   explainer); no hash means the landing. Deep links open the tool directly
   at that section. One page is this app's own and lies over all of that:
   the film's Decision Tree ("#decision-tree", or "#decision-tree/<stop>"
   for one of its scroll stops; "#decision-tree/revised[/<stop>]" for the
   same on the tool's revised tree; src/film). Two more lie over it the same
   way, the informational pages (src/info): About ("#about", or
   "#about/<section>") and the Glossary ("#glossary", or "#glossary/<term>").
   Every view the reader can navigate to has to be in the
   hash — an open explainer held only in component state would be invisible
   to the Back button and unshareable. */

const EXPLAINERS_SLUG = "explainers";

const slugForPage = (id: string) => id.replace(/^page-/, "");
/** "overview" → page-overview; a rail step inside a section ("tradableSection",
 *  "check-overview") keeps its own id as its slug */
const pageForSlug = (slug: string, ids: ReadonlySet<string>) => {
  const prefixed = `page-${slug}`;
  if (ids.has(prefixed)) return prefixed;
  return ids.has(slug) ? slug : null;
};

/** "explainers" → the gallery; "explainers/diagnostic-pathway" → that
 *  explainer. An unknown id falls back to the gallery (and the hash effect
 *  then rewrites the bad slug away). */
const parseExplainers = (slug: string): { open: boolean; id: string | null } => {
  if (slug !== EXPLAINERS_SLUG && !slug.startsWith(`${EXPLAINERS_SLUG}/`)) {
    return { open: false, id: null };
  }
  const id = slug.slice(EXPLAINERS_SLUG.length + 1);
  return { open: true, id: explainerById(id)?.id ?? null };
};

const explainersSlug = (id: string | null) =>
  id ? `${EXPLAINERS_SLUG}/${id}` : EXPLAINERS_SLUG;

/** "decision-tree" → the film's Decision Tree page, on the tree the film
 *  notes describe; "decision-tree/<stop>" → one of its stops;
 *  "decision-tree/revised[/<stop>]" → the same on the tool's revised tree.
 *  An unknown stop is the page's top. */
const FILM_SLUG = "decision-tree";
const FILM_REVISED = "revised";
const parseFilm = (slug: string): { open: boolean; variant: TreeVariant; stop: string | null } => {
  if (slug !== FILM_SLUG && !slug.startsWith(`${FILM_SLUG}/`)) return { open: false, variant: "film", stop: null };
  const parts = slug.slice(FILM_SLUG.length + 1).split("/");
  const variant: TreeVariant = parts[0] === FILM_REVISED ? "revised" : "film";
  const stop = (variant === "revised" ? parts[1] : parts[0]) || null;
  return { open: true, variant, stop: stopIndex(variant, stop) > 0 ? stop : null };
};
const filmSlug = (variant: TreeVariant, stop: string | null) =>
  [FILM_SLUG, variant === "revised" ? FILM_REVISED : null, stop].filter(Boolean).join("/");

const readHash = () => decodeURIComponent(window.location.hash.slice(1));

/** the elements inside v-3's markup that React draws into */
interface Slots {
  constraints: HTMLElement;
  explainers: HTMLElement;
}

export default function App() {
  /* v-3's body is in the DOM from the first render; the slots exist once
     that commit has happened, and the portals below render into them */
  const [slots, setSlots] = useState<Slots | null>(null);
  useLayoutEffect(() => {
    const constraints = document.getElementById("constraints-slot");
    const explainers = document.getElementById("explainersView");
    if (constraints && explainers) setSlots({ constraints, explainers });
  }, []);

  const legacy = useRef<LegacyApi | null>(null);
  const initialRoute = useRef(
    (() => {
      const slug = readHash();
      const ex = parseExplainers(slug);
      return { slug, explainers: ex.open, explainerId: ex.id, film: parseFilm(slug), info: parseInfo(slug) };
    })(),
  ).current;

  /* what v-3 reports, mirrored for the hash */
  const [city, setCity] = useState(DEFAULT_CITY);
  const [landingHidden, setLandingHidden] = useState(false);
  const landingHiddenRef = useRef(false);
  landingHiddenRef.current = landingHidden;
  const [explainersOpen, setExplainersOpen] = useState(false);
  const [openExplainer, setOpenExplainer] = useState<string | null>(initialRoute.explainerId);
  const [currentPageId, setCurrentPageId] = useState<string | null>(null);
  /* the hash effects wait for v-3 to be booted */
  const [ready, setReady] = useState(false);
  /* the film's Decision Tree page: open or not, which tree it draws (the
     film notes' by default, the tool's revised one behind its checkbox),
     the stop the address last asked for (n counts the asks, so the same
     stop can be asked for twice), and the stop on its stage, which the
     address follows */
  const [filmOpen, setFilmOpen] = useState(initialRoute.film.open);
  const [filmVariant, setFilmVariant] = useState<TreeVariant>(initialRoute.film.variant);
  const [filmTarget, setFilmTarget] = useState({ id: initialRoute.film.stop, n: 0 });
  const [filmStop, setFilmStop] = useState<string | null>(initialRoute.film.stop);
  /* the tool stays mounted underneath, hidden (film-tree.css) */
  useEffect(() => {
    if (filmOpen) document.documentElement.dataset.film = "1";
    else delete document.documentElement.dataset.film;
  }, [filmOpen]);

  /* the informational pages (src/info): which one is open, the section or
     term the address last asked for, and the one the address names now.
     The glossary has a version that is not a page at all, main's own
     window; which version is chosen is held here, because it decides what
     a Glossary link does (the bridge's onGlossary, below). */
  const [glossaryVariant, setGlossaryVariantState] = useState<GlossaryVariant>(() =>
    readVariant("glossary", GLOSSARY_VARIANTS, DEFAULT_GLOSSARY_VARIANT),
  );
  const glossaryVariantRef = useRef(glossaryVariant);
  glossaryVariantRef.current = glossaryVariant;
  /* "#glossary" under the Window version is main's window, not a page */
  const pageFor = (route: ReturnType<typeof parseInfo>): InfoPageId | null =>
    !route || (route.page === "glossary" && glossaryVariantRef.current === "window") ? null : route.page;
  const [infoPage, setInfoPage] = useState<InfoPageId | null>(() => pageFor(initialRoute.info));
  const [infoTarget, setInfoTarget] = useState({ id: initialRoute.info?.anchor ?? null, n: 0 });
  const [infoAnchor, setInfoAnchor] = useState<string | null>(initialRoute.info?.anchor ?? null);
  /* bumped to have the address written again when nothing it reads changed
     (a "#glossary" that opened main's window instead of a page) */
  const [hashNonce, setHashNonce] = useState(0);

  /* The scroll spy rewrites the hash on every section that drifts past, so
     the hash effect REPLACES by default — pushing there would bury the real
     history under scroll noise. A deliberate navigation (opening or leaving
     the Explainers tab, opening an explainer, going back to the gallery)
     flags the next write as a push, so the Back button retraces those
     steps. */
  const historyMode = useRef<"push" | "replace">("replace");
  const pushNext = () => {
    historyMode.current = "push";
  };

  /* which structure the diagnostic pathway proposes. One mode rather than two
     coupled flags: themes only exist under the alt leaves, so the pair could
     never move freely anyway. No longer a choice (Sept 2026): the structure
     switch came off with the section's variant controls, so the mode is fixed
     at the default. It still lives here because the branch-analysis section
     has to follow the same shape. */
  const treeMode = DEFAULT_TREE_MODE;
  const treeVariant = modeVariant(treeMode);
  const showThemes = modeThemes(treeMode);
  /* the descent picked on the diagnostic pathway (ids below the root); defaults
     to the data-driven read and names/feeds the branch-analysis section */
  const [branchPath, setBranchPath] = useState<string[]>(() =>
    suggestedPath(cityShortName(DEFAULT_CITY), modeVariant(DEFAULT_TREE_MODE)),
  );
  /* switching cities re-derives the suggested read — a pick made for one
     city shouldn't leak into another's diagnostic */
  const treeVariantRef = useRef(treeVariant);
  treeVariantRef.current = treeVariant;
  useEffect(() => {
    setBranchPath(suggestedPath(cityShortName(city), treeVariantRef.current));
  }, [city]);

  /* boot v-3 once its markup and the React slots are in the DOM */
  useEffect(() => {
    if (!slots) return;
    const api = initLegacy({
      onCity: setCity,
      onPage: setCurrentPageId,
      onExplainers: (open) => {
        pushNext();
        setExplainersOpen(open);
        /* leaving the tab leaves whichever explainer was open inside it,
           which otherwise stays mounted and reappears the next time */
        if (!open) setOpenExplainer(null);
      },
      /* every way into the glossary asks here first: a page version takes
         it (as an address, so Back returns to where it was asked from);
         the Window version lets main open its own */
      onGlossary: (term) => {
        if (glossaryVariantRef.current === "window") return false;
        window.location.hash = term ? `glossary/${term}` : "glossary";
        return true;
      },
    });
    legacy.current = api;
    /* the landing's state is a class v-3 toggles; watch it rather than ask */
    const landing = document.getElementById("landing");
    const watch = landing
      ? new MutationObserver(() => setLandingHidden(landing.classList.contains("hidden")))
      : null;
    if (landing) watch!.observe(landing, { attributes: true, attributeFilter: ["class"] });
    /* a valid hash on load deep-links straight into the tool, skipping the
       landing's slide */
    const ids = new Set(api.sectionDefs.flatMap((s) => s.pages));
    const page = pageForSlug(initialRoute.slug, ids);
    if (page || initialRoute.explainers) {
      document.documentElement.dataset.v3Instant = "1";
      api.enterTool(page);
      if (initialRoute.explainers) api.toggleExplainers(true);
      setLandingHidden(true);
      window.setTimeout(() => {
        delete document.documentElement.dataset.v3Instant;
      }, 1000);
    }
    /* "#glossary" while the version is Window: main's window, over the landing */
    if (initialRoute.info?.page === "glossary" && glossaryVariantRef.current === "window") {
      api.openGlossary(initialRoute.info.anchor);
    }
    setReady(true);
    return () => watch?.disconnect();
  }, [slots, initialRoute]);

  /* keep the URL in step with the page. Writing history entries directly
     (rather than assigning location.hash) avoids re-triggering our own
     hashchange listener; replace vs push is set by historyMode, so scroll
     drift stays out of history while deliberate moves stay in it. */
  useEffect(() => {
    if (!ready) return;
    const slug = infoPage
      ? infoSlug(infoPage, infoAnchor)
      : filmOpen
      ? filmSlug(filmVariant, filmStop)
      : !landingHidden
        ? ""
        : explainersOpen
          ? explainersSlug(openExplainer)
          : currentPageId
            ? slugForPage(currentPageId)
            : "";
    const push = historyMode.current === "push";
    historyMode.current = "replace";
    if (slug === readHash()) return;
    const { pathname, search } = window.location;
    const url = slug ? `#${slug}` : pathname + search;
    if (push) history.pushState(null, "", url);
    else history.replaceState(null, "", url);
  }, [ready, landingHidden, explainersOpen, openExplainer, currentPageId, filmOpen, filmVariant, filmStop, infoPage, infoAnchor, hashNonce]);

  /* hand-edited URLs and browser back/forward navigate the page */
  useEffect(() => {
    if (!ready) return;
    const onHashChange = () => {
      const api = legacy.current;
      if (!api) return;
      const slug = readHash();
      /* the Decision Tree page lies over whatever the tool is showing; any
         other address closes it and is then routed as before */
      const film = parseFilm(slug);
      if (film.open) {
        setInfoPage(null);
        setFilmVariant(film.variant);
        setFilmStop(film.stop);
        setFilmTarget((t) => ({ id: film.stop, n: t.n + 1 }));
        setFilmOpen(true);
        return;
      }
      setFilmOpen(false);
      /* the informational pages lie over the tool the same way */
      const info = parseInfo(slug);
      if (info) {
        if (info.page === "glossary" && glossaryVariantRef.current === "window") {
          /* no page under this version: main's window, and the address
             goes back to what is on screen */
          setInfoPage(null);
          api.openGlossary(info.anchor);
          setHashNonce((n) => n + 1);
          return;
        }
        api.closeGlossary();
        setInfoPage(info.page);
        setInfoAnchor(info.anchor);
        setInfoTarget((t) => ({ id: info.anchor, n: t.n + 1 }));
        return;
      }
      setInfoPage(null);
      if (!slug) {
        api.backToLanding();
        return;
      }
      const ex = parseExplainers(slug);
      if (ex.open) {
        setOpenExplainer(ex.id);
        // a Forward/pasted jump straight into Explainers from the landing
        // still has to get the tool on screen first
        if (!landingHiddenRef.current) api.enterTool(null);
        api.toggleExplainers(true);
        return;
      }
      const ids = new Set(api.sectionDefs.flatMap((s) => s.pages));
      const id = pageForSlug(slug, ids);
      if (!id) return;
      if (landingHiddenRef.current) api.goTo(id);
      else api.enterTool(id);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [ready]);

  const markPage = useCallback((id: string) => legacy.current?.markPage(id), []);

  /* leaving the Decision Tree page is a deliberate move: the address goes
     back to what the tool underneath is showing, as a new history entry */
  const closeFilm = useCallback(() => {
    pushNext();
    setFilmOpen(false);
    setFilmStop(null);
  }, []);

  /* …and so is leaving an informational page */
  const closeInfo = useCallback(() => {
    pushNext();
    setInfoPage(null);
    setInfoAnchor(null);
  }, []);
  /* The glossary's version. Choosing Window from the page leaves the page
     for main's window, opened at the term the page was on; choosing a page
     version from beside the window closes it and opens the page. */
  const setGlossaryVariant = useCallback(
    (v: GlossaryVariant) => {
      const was = glossaryVariantRef.current;
      glossaryVariantRef.current = v;
      setGlossaryVariantState(v);
      writeVariant("glossary", v, DEFAULT_GLOSSARY_VARIANT);
      if (v === "window") {
        const term = infoAnchor;
        closeInfo();
        legacy.current?.openGlossary(term);
      } else if (was === "window") {
        legacy.current?.closeGlossary();
        window.location.hash = "glossary";
      }
    },
    [closeInfo, infoAnchor],
  );
  /* the storyline's sections as main lists them (Extras is outside it):
     what About links to and the Glossary says a term appears in */
  const toolSections: ToolSection[] = ready
    ? (legacy.current?.sectionDefs ?? [])
        .filter((s) => s.name !== "Extras")
        .map((s) => ({ name: s.name, slug: slugForPage(s.entry), pages: s.pages }))
    : [];

  return (
    <>
      <LegacyShell />

      {slots &&
        createPortal(
          <ConstraintsSection
            city={city}
            treeVariant={treeVariant}
            showThemes={showThemes}
            branchPath={branchPath}
            onSelectBranch={setBranchPath}
            onPhaseInView={markPage}
          />,
          slots.constraints,
        )}

      {slots &&
        createPortal(
          <ExplainersContent
            container={slots.explainers}
            openId={openExplainer}
            onOpen={(id) => {
              pushNext();
              setOpenExplainer(id);
            }}
            onClose={() => legacy.current?.toggleExplainers(false)}
            onHome={() => {
              legacy.current?.toggleExplainers(false);
              legacy.current?.backToLanding();
            }}
            onJourney={() => legacy.current?.openJourney()}
            onGlossary={(el) => legacy.current?.openGlossary(null, el)}
          />,
          slots.explainers,
        )}

      {ready && infoPage && (
        <InfoPages
          page={infoPage}
          target={infoTarget}
          onAnchor={setInfoAnchor}
          glossaryVariant={glossaryVariant}
          onGlossaryVariant={setGlossaryVariant}
          sections={toolSections}
          onClose={closeInfo}
          onHome={() => {
            closeInfo();
            legacy.current?.toggleExplainers(false);
            legacy.current?.backToLanding();
          }}
          onJourney={() => legacy.current?.openJourney()}
          onGlossary={(el) => legacy.current?.openGlossary(null, el)}
        />
      )}
      {ready && <GlossaryWindowPill variant={glossaryVariant} onChange={setGlossaryVariant} />}

      {filmOpen && (
        <DecisionTreePage
          variant={filmVariant}
          onVariant={setFilmVariant}
          target={filmTarget}
          onStop={setFilmStop}
          onClose={closeFilm}
        />
      )}
    </>
  );
}
