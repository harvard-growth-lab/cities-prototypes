import { useEffect, useRef, useState, type RefObject } from "react";
import { ABOUT_SECTIONS, CONTACT, DATA, GROWTH_LAB, MORE, PILOT, RESEARCH, TEAM, WHAT_IS } from "./aboutContent";
import { MoreGrowthLab, type ToolSection } from "./InfoShell";
import { Paras, Ph } from "./Ph";

/* The About page: the Atlas's and Metroverse's About, a column of headings
   and placeholder copy (aboutContent.ts) with the list of sections held
   beside it, following the scroll and the address ("#about/team").

   It was a study until 2026-12-08: Tabs and Overview versions were tried
   and removed on 2026-12-03, and Text Only (the same column without the
   list) on 2026-12-08, when Side Navigation became the page (the user's
   call). */

interface AboutPageProps {
  scroller: RefObject<HTMLDivElement | null>;
  /** the section the address asks for ("#about/team"); n changes on every ask */
  target: { id: string | null; n: number };
  /** the section the address should name (null: the page's bare address) */
  onAnchor: (id: string | null) => void;
  /** the storyline's sections, from main's page */
  sections: ToolSection[];
}

const FIRST = ABOUT_SECTIONS[0].id;
const isSection = (id: string | null): id is string => ABOUT_SECTIONS.some((s) => s.id === id);
const domId = (id: string) => `about-${id}`;
const smooth = (): ScrollBehavior =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
/** on a narrow window the list of sections is a row that scrolls sideways:
 *  the one that is on stays in sight (the row moves, never the page) */
function keepInRow(id: string) {
  const fit = () => {
    const item = document.getElementById(id);
    const row = item?.closest<HTMLElement>(".ip-sidenav ul");
    if (!item || !row || row.scrollWidth <= row.clientWidth) return;
    const a = item.getBoundingClientRect();
    const b = row.getBoundingClientRect();
    if (a.left < b.left + 12 || a.right > b.right - 12) row.scrollLeft += a.left - b.left - 12;
  };
  fit();
  /* the row's widths change when the page's face arrives */
  void document.fonts?.ready.then(fit);
}

/* ---------- what each section holds ---------- */

/* the Atlas's ruled names, one list, no group subheadings (dropped
   2026-12-04, the user's call) */
function Team() {
  return (
    <div className="ip-team ip-members ip-members--ruled">
      {TEAM.members.map((m, i) => (
        <div key={i} className="ip-member">
          <p className="ip-member-head">
            <b>
              <Ph>{m.name}</Ph>
            </b>
            <span>
              <Ph>{m.title}</Ph>
            </span>
          </p>
          <p>
            <Ph>{m.bio}</Ph>
          </p>
        </div>
      ))}
    </div>
  );
}

/** the storyline's sections as the list of questions the tool answers */
function SectionLinks({ sections }: { sections: ToolSection[] }) {
  return (
    <>
      <p>{WHAT_IS.questionsLabel}</p>
      <ul className="ip-list">
        {sections.map((s) => (
          <li key={s.slug}>
            <a href={`#${s.slug}`}>{s.name}</a>
          </li>
        ))}
      </ul>
    </>
  );
}

function PilotPeople() {
  return (
    <ul className="ip-list ip-list--plain">
      {PILOT.people.map((p, i) => (
        <li key={i}>
          <Ph>{p}</Ph>
        </li>
      ))}
    </ul>
  );
}

function Sources() {
  return (
    <>
      {/* main's glossary table, its columns read as words */}
      <div className="ip-tbl-wrap">
        <table className="gl-tbl ip-tbl">
          <thead>
            <tr>
              {DATA.columns.map((c) => (
                <th key={c} scope="col">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {DATA.sources.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) =>
                  j === 0 ? (
                    <th key={j} scope="row">
                      <Ph>{cell}</Ph>
                    </th>
                  ) : (
                    <td key={j}>
                      <Ph>{cell}</Ph>
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="ip-note">
        <Ph>{DATA.close}</Ph>
      </p>
      <p className="ip-note">
        {DATA.glossary} <a href="#glossary">Glossary</a>.
      </p>
    </>
  );
}

function Cites() {
  return (
    <>
      {RESEARCH.cites.map((c, i) => (
        <cite key={i} className="ip-cite">
          <Ph>{c}</Ph>
        </cite>
      ))}
    </>
  );
}

function LabLinks() {
  return (
    <p className="ip-links">
      {GROWTH_LAB.links.map((l) => (
        <a key={l.href} href={l.href} target="_blank" rel="noopener">
          {l.label}
        </a>
      ))}
    </p>
  );
}

function Email() {
  return (
    <p>
      <Ph>{CONTACT.email}</Ph>
    </p>
  );
}

/** a section's whole body */
function Body({ id, sections }: { id: string; sections: ToolSection[] }) {
  switch (id) {
    case "what-is":
      return (
        <>
          <Paras items={WHAT_IS.lead} />
          <SectionLinks sections={sections} />
          <Paras items={WHAT_IS.close} />
        </>
      );
    case "team":
      return (
        <>
          <Paras items={TEAM.lead} />
          <Team />
        </>
      );
    case "pilot-cities":
      return (
        <>
          <Paras items={PILOT.lead} />
          <PilotPeople />
        </>
      );
    case "data":
      return (
        <>
          <Paras items={DATA.lead} />
          <Sources />
        </>
      );
    case "research":
      return (
        <>
          <Paras items={RESEARCH.lead} />
          <Cites />
        </>
      );
    case "growth-lab":
      return (
        <>
          <Paras items={GROWTH_LAB.lead} />
          <LabLinks />
        </>
      );
    default:
      return (
        <>
          <Paras items={CONTACT.lead} />
          <Email />
        </>
      );
  }
}

/* ---------- the side navigation ---------- */

function SideNav({
  scroller,
  sections,
  onAnchor,
}: {
  scroller: RefObject<HTMLDivElement | null>;
  sections: ToolSection[];
  onAnchor: (id: string | null) => void;
}) {
  const [active, setActive] = useState(FIRST);
  const at = useRef(FIRST);
  /* a click sets the section itself; the spy stands down while the page
     travels there, or the list would flicker through what it passes */
  const travelling = useRef(0);
  const say = useRef(onAnchor);
  say.current = onAnchor;
  const mark = (id: string) => {
    if (at.current === id) return;
    at.current = id;
    setActive(id);
    say.current(id === FIRST ? null : id);
  };

  useEffect(() => {
    const page = scroller.current;
    if (!page) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      if (performance.now() < travelling.current) return;
      const top = page.getBoundingClientRect().top;
      /* the section whose heading has passed the reading line, a fifth of
         the way down (the Atlas's spy watches the same band); at the foot
         of the page the last one, which may never reach it */
      const line = top + page.clientHeight * 0.2;
      let now = FIRST;
      for (const s of ABOUT_SECTIONS) {
        const el = document.getElementById(domId(s.id));
        if (el && el.getBoundingClientRect().top <= line) now = s.id;
      }
      if (page.scrollTop + page.clientHeight >= page.scrollHeight - 2) now = ABOUT_SECTIONS[ABOUT_SECTIONS.length - 1].id;
      mark(now);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    page.addEventListener("scroll", onScroll, { passive: true });
    read();
    return () => {
      page.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [scroller]);

  useEffect(() => {
    keepInRow(`about-nav-${active}`);
  }, [active]);

  const go = (id: string) => {
    travelling.current = performance.now() + 700;
    mark(id);
    document.getElementById(domId(id))?.scrollIntoView({ behavior: smooth(), block: "start" });
  };

  return (
    <>
      <div className="ip-side">
        <div className="ip-col">
          <h1 className="ip-h1">About</h1>
          {ABOUT_SECTIONS.map((s) => (
            <section key={s.id} id={domId(s.id)} className="ip-sec">
              <h2>{s.title}</h2>
              <Body id={s.id} sections={sections} />
            </section>
          ))}
        </div>
        <nav className="ip-sidenav" aria-label="On this page">
          <ul>
            {ABOUT_SECTIONS.map((s) => (
              <li key={s.id}>
                <a
                  id={`about-nav-${s.id}`}
                  href={`#about/${s.id}`}
                  className={s.id === active ? "is-on" : undefined}
                  aria-current={s.id === active ? "location" : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    go(s.id);
                  }}
                >
                  {s.title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <MoreGrowthLab title={MORE.title} items={MORE.items.map((it) => ({ ...it, note: <Ph>{it.note}</Ph> }))} />
    </>
  );
}

/* ---------- the page ---------- */

export function AboutPage({ scroller, target, onAnchor, sections }: AboutPageProps) {
  /* the address asked for a section: the page goes to it */
  const asked = useRef(-1);
  useEffect(() => {
    if (asked.current === target.n) return;
    asked.current = target.n;
    if (!isSection(target.id)) return;
    document.getElementById(domId(target.id))?.scrollIntoView({ block: "start" });
  }, [target]);

  return (
    <main className="ip-main ip-about ip-about--side">
      <SideNav scroller={scroller} sections={sections} onAnchor={onAnchor} />
    </main>
  );
}
