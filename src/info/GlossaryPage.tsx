import { useEffect, useRef, useState, type RefObject } from "react";
import { GROUPS, LEDE, PLACEHOLDER, TERMS, TIERS, WHY, byName, type Term } from "./glossaryContent";
import { Ph } from "./Ph";
import { FigureDefs, TermFigure } from "./TermFigure";
import { TermFormula } from "./TermFormula";
import { TermStory, hasStory } from "./TermStory";
import { VariantPill } from "../components/VariantPill";
import { KINDS, LAYOUTS, hasLogos, readKind, readLayout, writeKind, writeLayout, type Kind, type LayoutId } from "./figures/look";
import { Sign } from "./figures/signs";
import { CHART_FIGURES, CITY_FIGURES, PIXEL_FIGURES } from "./figures";
import { IconSvg } from "./figures/icons";

/* The Glossary as a page: a list of terms to filter, beside the one open
   term and the terms it relates to. A term's card is its definition and,
   for a concept, a small section on why it matters to a city, with its
   graphic beside them; then how it is measured, what it is read from and
   its related terms. The words are this branch's (./glossaryContent.ts
   says where each came from). A term has an address
   ("#glossary/complexity"), which is where a term card's "More in the
   glossary" lands. (Until 2026-12-08 a term also listed the sections it
   appears in and the Growth Lab tools it is seen in; the user's call:
   "remove the fields appears in and as seen in".)

   It was a study until 2026-12-08: List, Expandable and Grouped Index pages
   and a Window version (main's own dialog) were switched from a pill; Term
   Browser, the default since 2026-12-04, became the page (the user's
   call), and every Glossary link now opens it.

   Two things were added to the facts on 2026-12-10 (the user's calls): on
   six terms a "Show the Formula" toggle under How It's Measured, closed
   until asked for (./TermFormula.tsx, ./formulas.ts), and on the two
   industry levels an "In This Tool" line saying which parts of the tool
   are drawn at that level.

   A term's small graphic is a study of its own since 2026-12-09
   (./figures/look.ts), in two parts since 2026-12-10 (the user's call):
   which kind of graphic a card shows is chosen on the card, from the kinds
   that term has (an illustration, the same sketched, a city to pick, a
   chart of data, or the card as a short scrolly, ./TermStory.tsx); how the
   card's space is used (where the graphic sits, how much of the card it
   takes, where the facts go, signs in the term list) is the pill's at the
   bottom left, written on the page's root as data-card for the
   stylesheet. */

interface GlossaryPageProps {
  scroller: RefObject<HTMLDivElement | null>;
  /** the term the address asks for; n changes on every ask */
  target: { id: string | null; n: number };
  /** the term the address should name (null: the page's bare address) */
  onAnchor: (id: string | null) => void;
}

const SORTED = [...TERMS].sort(byName);
const termOf = (id: string | null) => TERMS.find((t) => t.id === id) ?? null;

/** A term's definition, set by main's own rules for an entry (.gl-entry); Tradability's carries the key of
 *  its three tiers, as main's entry does (.tier-gloss). */
function EntryBody({ term }: { term: Term }) {
  return (
    <div className="gl-entry ip-entry">
      <p>{term.def}</p>
      {term.id === "tradability" && (
        <dl className="tier-gloss">
          {TIERS.map((t) => (
            <div key={t.name}>
              <i style={{ background: t.color }} />
              <dt>{t.name}</dt>
              <dd>{t.def}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function Head() {
  return (
    <>
      <h1 className="ip-h1">Glossary</h1>
      <p className="ip-lede">{LEDE}</p>
    </>
  );
}

/* ---------- the term browser ---------- */

/** the kinds of graphic a term has: every term has its illustrations */
const kindsOf = (t: Term) => KINDS.filter((k) => (k.id === "pixel" ? t.id in PIXEL_FIGURES : k.id === "city" ? t.id in CITY_FIGURES : k.id === "chart" ? t.id in CHART_FIGURES : k.id === "story" ? hasStory(t) : true));

function Browser({
  here,
  onPick,
  kind,
  onKind,
  layout,
  scroller,
}: {
  here: string | null;
  onPick: (id: string | null) => void;
  /** the kind of graphic chosen (it holds from term to term) and the layout of the card */
  kind: Kind;
  onKind: (k: Kind) => void;
  layout: LayoutId;
  scroller: RefObject<HTMLDivElement | null>;
}) {
  const [q, setQ] = useState("");
  const term = termOf(here) ?? SORTED[0];
  const at = SORTED.indexOf(term);
  const prev = SORTED[at - 1];
  const next = SORTED[at + 1];
  const needle = q.trim().toLowerCase();
  /* the sheet's alternate label finds a term too ("COI") */
  const shown = (t: Term) => !needle || [t.name, t.alt ?? ""].some((n) => n.toLowerCase().includes(needle));
  const any = TERMS.some(shown);
  const group = GROUPS.find((g) => g.id === term.group)!;
  /* what this card shows: the kind chosen where the term has it, else its illustration */
  const kinds = kindsOf(term);
  const showing: Kind = kinds.some((k) => k.id === kind) ? kind : "idea";
  const facts = (
    <dl className="ip-facts">
      <div>
        <dt>How It's Measured</dt>
        <dd>
          {term.measure ?? <Ph>{PLACEHOLDER.measure}</Ph>}
          {/* the equations, for the terms that have them: closed until asked for. Keyed: a term opens with its own closed */}
          <TermFormula key={term.id} id={term.id} />
        </dd>
      </div>
      <div>
        <dt>In the Data</dt>
        <dd>{term.data ?? <Ph>{PLACEHOLDER.data}</Ph>}</dd>
      </div>
      {/* the two industry levels: which parts of the tool are drawn at this level */}
      {term.tool && (
        <div>
          <dt>In This Tool</dt>
          <dd>{term.tool}</dd>
        </div>
      )}
      <div>
        <dt>Related Terms</dt>
        <dd className="ip-chips">
          {term.related.map((id) => {
            const r = termOf(id);
            return (
              r && (
                <button key={id} type="button" className="ip-chip" onClick={() => onPick(id)}>
                  {r.name}
                </button>
              )
            );
          })}
        </dd>
      </div>
      {/* the same idea for countries, in the Atlas of Economic Complexity */}
      {term.atlas && (
        <div>
          <dt>Explore Further</dt>
          <dd>
            <a href={term.atlas.href} target="_blank" rel="noopener">
              {term.atlas.label}, in the Atlas of Economic Complexity
            </a>
            <span>{term.atlas.note}</span>
          </dd>
        </div>
      )}
    </dl>
  );

  return (
    <>
      <div className="ip-col ip-col--full">
        <Head />
      </div>
      {/* while the scroll explainer is the kind chosen the card takes the page's width (the stylesheet folds the
          list into its menu), whether or not this term has one: the page does not jump from term to term */}
      <div className={"ip-browser" + (kind === "story" ? " ip-browser--story" : "")}>
        <aside className="ip-terms" aria-label="Terms">
          <div className="ip-find">
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Filter terms"
              aria-label="Filter terms"
            />
          </div>
          {/* under 900px the list is this one control */}
          <select className="dd ip-term-pick" aria-label="Term" value={term.id} onChange={(e) => onPick(e.target.value)}>
            {GROUPS.map((g) => (
              <optgroup key={g.id} label={g.name}>
                {TERMS.filter((t) => t.group === g.id).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <div className="ip-term-list">
            {GROUPS.map((g) => {
              const list = TERMS.filter((t) => t.group === g.id && shown(t));
              if (!list.length) return null;
              return (
                <div key={g.id}>
                  <p id={`glossary-list-${g.id}`}>{g.name}</p>
                  <ul aria-labelledby={`glossary-list-${g.id}`}>
                    {list.map((t) => (
                      <li key={t.id}>
                        <button
                          type="button"
                          className={t.id === term.id ? "is-on" : undefined}
                          aria-current={t.id === term.id ? "true" : undefined}
                          onClick={() => onPick(t.id)}
                        >
                          {hasLogos(layout) && <Sign id={t.id} size={22} />}
                          {t.name}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
            {!any && <p className="ip-none">No term by that name.</p>}
          </div>
        </aside>
        <article className="ip-term-card" aria-labelledby="glossary-term-h">
          <header className="ip-term-head">
            <div>
              <p className="ip-term-group">{group.name}</p>
              <h2 id="glossary-term-h">{term.name}</h2>
            </div>
            {/* which graphic this card shows, of the kinds the term has */}
            <div className="gf-seg ip-kind" role="group" aria-label="Graphic">
              <span aria-hidden="true">Graphic</span>
              {kinds.map((k) => (
                <button key={k.id} type="button" aria-pressed={k.id === showing} onClick={() => onKind(k.id)}>
                  {k.label}
                </button>
              ))}
            </div>
          </header>
          {showing === "story" ? (
            /* keyed: each term's explainer starts from its first step */
            <>
              <TermStory key={term.id} term={term} scroller={scroller} />
              {facts}
            </>
          ) : (
            /* one grid of three parts, which the layout places: the definition and why it matters, the term's
               graphic, and the facts */
            <div className="ip-term-body">
              <div className="ip-term-text">
                <EntryBody term={term} />
                {term.why && (
                  <section className="ip-why" aria-labelledby="glossary-why-h">
                    <h3 id="glossary-why-h">
                      <IconSvg name="skyline" size={22} />
                      {WHY}
                    </h3>
                    <p>{term.why}</p>
                  </section>
                )}
              </div>
              <TermFigure termId={term.id} kind={showing} />
              {facts}
            </div>
          )}
          <div className="ip-prevnext">
            {prev ? (
              <button type="button" className="ip-btn" onClick={() => onPick(prev.id)}>
                ← {prev.name}
              </button>
            ) : (
              <span />
            )}
            {next && (
              <button type="button" className="ip-btn" onClick={() => onPick(next.id)}>
                {next.name} →
              </button>
            )}
          </div>
        </article>
      </div>
      {/* the one credit a licence requires: the SimReady objects are CC BY 4.0 (the container and the buildings are
          CC0 and need none). The fuller line was removed on 2026-12-10 (the user's call), then this put back. */}
      <div className="ip-col ip-col--full">
        <p className="ip-credit">
          Objects in the graphics:{" "}
          <a href="https://huggingface.co/datasets/nvidia/simready-assets" target="_blank" rel="noopener">
            NVIDIA SimReady
          </a>{" "}
          (CC BY 4.0).
        </p>
      </div>
    </>
  );
}

/* ---------- the page ---------- */

export function GlossaryPage({ scroller, target, onAnchor }: GlossaryPageProps) {
  const [here, setHere] = useState<string | null>(termOf(target.id)?.id ?? null);
  const seen = useRef(target.n);
  if (seen.current !== target.n) {
    seen.current = target.n;
    setHere(termOf(target.id)?.id ?? null);
  }
  /* the address asked for a term: the browser shows it in place, from the
     page's top */
  const asked = useRef(-1);
  useEffect(() => {
    if (asked.current === target.n) return;
    const first = asked.current < 0;
    asked.current = target.n;
    if (!first) scroller.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [target, scroller]);

  const pick = (id: string | null) => {
    setHere(id);
    onAnchor(id);
  };

  /* the graphics study, kept in the address: the kind of graphic chosen on a card, and the card's layout */
  const [kind, setKindState] = useState<Kind>(readKind);
  const setKind = (next: Kind) => {
    setKindState(next);
    writeKind(next);
  };
  const [layout, setLayoutState] = useState<LayoutId>(readLayout);
  const setLayout = (next: LayoutId) => {
    setLayoutState(next);
    writeLayout(next);
  };

  return (
    <main className="ip-main ip-glossary ip-glossary--browser" data-fig-style={kind === "sketch" ? "sketch" : "panel"} data-fig-list={hasLogos(layout) ? "" : undefined} data-card={layout}>
      <FigureDefs />
      <Browser here={here} onPick={pick} kind={kind} onKind={setKind} layout={layout} scroller={scroller} />
      <VariantPill name="Glossary Layout" className="gs" options={LAYOUTS.map((l, i) => ({ id: l.id, label: `${i + 1}. ${l.label}`, note: l.note }))} value={layout} onChange={setLayout} />
    </main>
  );
}
