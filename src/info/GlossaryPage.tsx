import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { VariantPill } from "../components/VariantPill";
import { ExpandRow } from "./Expandable";
import { GROUPS, LEDE, PLACEHOLDER, TERMS, byName, mainEntries, type MainEntry, type Term } from "./glossaryContent";
import type { ToolSection } from "./InfoShell";
import { Ph } from "./Ph";
import { GLOSSARY_VARIANTS, type GlossaryVariant } from "./variants";

/* The Glossary as a page, four ways (variants.ts; the fifth, "window", is
   main's dialog and is not drawn here), simplest first:

     list     every term on one page, A to Z, each set as main's window
              sets an entry
     expand   the Atlas glossary's (and Metroverse's FAQ's) rows: a term on
              a bar, opening its entry
     index    the production app's glossary page as it was drafted: an index
              by topic, then each topic's entries with how each is measured
              and what it is read from
     browser  a list to filter beside the one open term, with where the term
              is used in the tool and the terms it relates to

   A term has an address in all four ("#glossary/complexity"), which is
   where a term card's "More in the glossary" lands. */

type PageVariant = Exclude<GlossaryVariant, "window">;

interface GlossaryPageProps {
  scroller: RefObject<HTMLDivElement | null>;
  /** the term the address asks for; n changes on every ask */
  target: { id: string | null; n: number };
  /** the term the address should name (null: the page's bare address) */
  onAnchor: (id: string | null) => void;
  variant: PageVariant;
  /** another version; "window" leaves the page for main's dialog */
  onVariant: (v: GlossaryVariant) => void;
  /** the storyline's sections, from main's page */
  sections: ToolSection[];
}

const SORTED = [...TERMS].sort(byName);
const termOf = (id: string | null) => TERMS.find((t) => t.id === id) ?? null;
const domId = (id: string) => `glossary-${id}`;

type Main = Record<string, MainEntry>;
const nameOf = (t: Term, main: Main) => main[t.id]?.name || t.name;

/** A term's entry: main's own words where it has written them, set by
 *  main's own rules (.gl-entry), and the placeholder where it has not. */
function EntryBody({ term, main }: { term: Term; main: Main }) {
  const mine = main[term.id];
  return mine ? (
    <div className="gl-entry ip-entry" dangerouslySetInnerHTML={{ __html: mine.html }} />
  ) : (
    <div className="gl-entry ip-entry">
      <p>
        <Ph>{PLACEHOLDER.def(term.name)}</Ph>
      </p>
    </div>
  );
}

/** the sections of the tool whose text marks this term (a .term button,
 *  which is what opens its card there) */
function usedIn(id: string, sections: ToolSection[]): ToolSection[] {
  const marks = [...document.querySelectorAll<HTMLElement>(`#tool .term[data-term="${id}"]`)];
  if (!marks.length) return [];
  return sections.filter((s) =>
    s.pages.some((pid) => {
      const page = document.getElementById(pid);
      const root = page && (page.closest<HTMLElement>(".ov-wrap, .sec-root") ?? page);
      return !!root && marks.some((m) => root.contains(m));
    }),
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

/* ---------- 1 · list ---------- */

function List({ main, here }: { main: Main; here: string | null }) {
  return (
    <div className="ip-col">
      <Head />
      <div className="ip-gl-list">
        {SORTED.map((t) => (
          <section
            key={t.id}
            id={domId(t.id)}
            className={"gl-entry" + (t.id === here ? " is-here" : "")}
            aria-labelledby={`${domId(t.id)}-h`}
          >
            <h3 id={`${domId(t.id)}-h`}>{nameOf(t, main)}</h3>
            <EntryBody term={t} main={main} />
          </section>
        ))}
      </div>
    </div>
  );
}

/* ---------- 2 · expandable ---------- */

function Expandable({
  main,
  here,
  asked,
  onPick,
}: {
  main: Main;
  here: string | null;
  asked: number;
  onPick: (id: string | null) => void;
}) {
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set(here ? [here] : []));
  /* the address asked for a term: its row opens */
  const seen = useRef(asked);
  if (seen.current !== asked) {
    seen.current = asked;
    if (here && !open.has(here)) setOpen(new Set(open).add(here));
  }
  const toggle = (id: string) => {
    const now = new Set(open);
    if (now.delete(id)) {
      if (id === here) onPick(null);
    } else {
      now.add(id);
      onPick(id);
    }
    setOpen(now);
  };
  const all = open.size === SORTED.length;
  return (
    <div className="ip-col ip-col--wide">
      <Head />
      <p className="ip-exp-tools">
        <button type="button" className="ip-textbtn" onClick={() => setOpen(all ? new Set() : new Set(SORTED.map((t) => t.id)))}>
          {all ? "Close all" : "Open all"}
        </button>
      </p>
      <dl className="ip-exp">
        {SORTED.map((t) => (
          <ExpandRow key={t.id} id={domId(t.id)} head={nameOf(t, main)} open={open.has(t.id)} here={t.id === here} onToggle={() => toggle(t.id)}>
            <EntryBody term={t} main={main} />
          </ExpandRow>
        ))}
      </dl>
    </div>
  );
}

/* ---------- 3 · grouped index ---------- */

function Index({ main, here }: { main: Main; here: string | null }) {
  return (
    <div className="ip-col ip-col--wide">
      <Head />
      {/* plain links: the address names the term, and Back returns to the index */}
      <nav className="ip-index" id="glossary-index" aria-labelledby="glossary-index-h">
        <h2 id="glossary-index-h">Index</h2>
        <div className="ip-index-grid">
          {GROUPS.map((g) => (
            <div key={g.id}>
              <p id={`glossary-index-${g.id}`}>{g.name}</p>
              <ul aria-labelledby={`glossary-index-${g.id}`}>
                {TERMS.filter((t) => t.group === g.id).map((t) => (
                  <li key={t.id}>
                    <a href={`#glossary/${t.id}`}>{nameOf(t, main)}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </nav>
      {GROUPS.map((g) => (
        <section key={g.id} className="ip-group" aria-labelledby={`glossary-group-${g.id}`}>
          <h2 id={`glossary-group-${g.id}`}>{g.name}</h2>
          {TERMS.filter((t) => t.group === g.id).map((t) => (
            <section
              key={t.id}
              id={domId(t.id)}
              className={"ip-term" + (t.id === here ? " is-here" : "")}
              aria-labelledby={`${domId(t.id)}-h`}
            >
              <h3 id={`${domId(t.id)}-h`}>{nameOf(t, main)}</h3>
              <EntryBody term={t} main={main} />
              {/* main's entries say how they are measured themselves */}
              {!main[t.id] && (
                <>
                  <h4>How It's Measured</h4>
                  <div className="gl-entry ip-entry">
                    <p>
                      <Ph>{PLACEHOLDER.measure}</Ph>
                    </p>
                  </div>
                </>
              )}
              <p className="ip-note">
                <b>In the data:</b> <Ph>{PLACEHOLDER.data}</Ph>
              </p>
            </section>
          ))}
          <p className="ip-note ip-backup">
            <a href="#glossary">Back to the index</a>
          </p>
        </section>
      ))}
    </div>
  );
}

/* ---------- 4 · term browser ---------- */

function Browser({
  main,
  here,
  sections,
  onPick,
}: {
  main: Main;
  here: string | null;
  sections: ToolSection[];
  onPick: (id: string | null) => void;
}) {
  const [q, setQ] = useState("");
  const term = termOf(here) ?? SORTED[0];
  const at = SORTED.indexOf(term);
  const prev = SORTED[at - 1];
  const next = SORTED[at + 1];
  const used = useMemo(() => usedIn(term.id, sections), [term.id, sections]);
  const needle = q.trim().toLowerCase();
  const shown = (t: Term) => !needle || nameOf(t, main).toLowerCase().includes(needle);
  const any = TERMS.some(shown);
  const group = GROUPS.find((g) => g.id === term.group)!;

  return (
    <>
      <div className="ip-col ip-col--full">
        <Head />
      </div>
      <div className="ip-browser">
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
                    {nameOf(t, main)}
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
                          {nameOf(t, main)}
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
          <p className="ip-term-group">{group.name}</p>
          <h2 id="glossary-term-h">{nameOf(term, main)}</h2>
          <EntryBody term={term} main={main} />
          <dl className="ip-facts">
            {!main[term.id] && (
              <div>
                <dt>How It's Measured</dt>
                <dd>
                  <Ph>{PLACEHOLDER.measure}</Ph>
                </dd>
              </div>
            )}
            <div>
              <dt>In the Data</dt>
              <dd>
                <Ph>{PLACEHOLDER.data}</Ph>
              </dd>
            </div>
            <div>
              <dt>Appears In</dt>
              <dd>
                {used.length ? (
                  used.map((s) => (
                    <a key={s.slug} href={`#${s.slug}`}>
                      {s.name}
                    </a>
                  ))
                ) : (
                  <Ph>{PLACEHOLDER.used}</Ph>
                )}
              </dd>
            </div>
            <div>
              <dt>Related Terms</dt>
              <dd className="ip-chips">
                {term.related.map((id) => {
                  const r = termOf(id);
                  return (
                    r && (
                      <button key={id} type="button" className="ip-chip" onClick={() => onPick(id)}>
                        {nameOf(r, main)}
                      </button>
                    )
                  );
                })}
              </dd>
            </div>
          </dl>
          <div className="ip-prevnext">
            {prev ? (
              <button type="button" className="ip-btn" onClick={() => onPick(prev.id)}>
                ← {nameOf(prev, main)}
              </button>
            ) : (
              <span />
            )}
            {next && (
              <button type="button" className="ip-btn" onClick={() => onPick(next.id)}>
                {nameOf(next, main)} →
              </button>
            )}
          </div>
        </article>
      </div>
    </>
  );
}

/* ---------- the page ---------- */

export function GlossaryPage({ scroller, target, onAnchor, variant, onVariant, sections }: GlossaryPageProps) {
  /* main's written entries, read once: its markup does not change */
  const main = useMemo(mainEntries, []);

  const [here, setHere] = useState<string | null>(termOf(target.id)?.id ?? null);
  const seen = useRef(target.n);
  if (seen.current !== target.n) {
    seen.current = target.n;
    setHere(termOf(target.id)?.id ?? null);
  }
  /* the address asked for a term: the scrolling versions go to it (the
     browser shows it in place), and a bare address is the page's top */
  const asked = useRef(-1);
  useEffect(() => {
    if (asked.current === target.n) return;
    const first = asked.current < 0;
    asked.current = target.n;
    const id = termOf(target.id)?.id;
    const el = id && variant !== "browser" ? document.getElementById(domId(id)) : null;
    if (el) el.scrollIntoView({ block: "start" });
    else if (!first) scroller.current?.scrollTo({ top: 0, behavior: "auto" });
  }, [target, variant, scroller]);

  const pick = (id: string | null) => {
    setHere(id);
    onAnchor(id);
  };

  return (
    <>
      <main className={`ip-main ip-glossary ip-glossary--${variant}`}>
        {variant === "list" && <List main={main} here={here} />}
        {variant === "expand" && <Expandable main={main} here={here} asked={target.n} onPick={pick} />}
        {variant === "index" && <Index main={main} here={here} />}
        {variant === "browser" && <Browser main={main} here={here} sections={sections} onPick={pick} />}
      </main>
      <VariantPill
        name="Glossary"
        options={GLOSSARY_VARIANTS}
        value={variant}
        onChange={(v) => {
          scroller.current?.scrollTo({ top: 0, behavior: "auto" });
          onVariant(v);
        }}
        className="ip-sv"
      />
    </>
  );
}
