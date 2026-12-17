import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import {
  diagTree,
  moduleUrl,
  type DiagTree,
  type Side,
  type Signal,
  type Tone,
  type TreeBranch,
  type TreeModule,
} from "../../data/diagTree";
import { TestChartView } from "./diagCharts";
import { NodeGlyph } from "./treeIcons";
import { NARROW_QUERY, useMediaQuery } from "./walkFit";

/* ---------- Guided Tests: the diagnostic tree as an overview (Dec 2026) ----------
   The team's revised framework, after part 4 of the reference tool: the
   tree is not walked to one ending any more. The reader is shown the whole
   of it (one first question, two branches, the modules on each, the tests
   under every module) with a flag on each test that reads as a possible
   constraint, and reads the modules themselves in a separate tool (the
   tree, its figures and the link: src/data/diagTree.ts; when a test is
   flagged: src/data/diagSignals.ts).

   It is told on the team's own script (2026-12-17), as a scrolly whose
   stage is the tree. The tree grows a layer at a time and the view closes
   in on the part being read; each test is a step, with its chart under the
   step's words and a flag set on its leaf. At the end the view opens to the
   whole tree, and every leaf opens its module. The tree is drawn in the
   original tree's hand (ConstraintNarrative): white cards on a side-coloured
   border, the question's card dashed, elbows for its lines; but all in
   one grey, so the flags alone carry colour (open-diagnosis.css).

   Two other tellings stood beside it until 2026-12-17 ("Unfolding Tree" and
   "Module Briefs", the user's call to remove them); they are last in
   19ccdd8. While this telling is on, the page ends at its last step: the
   sections of main's page after it are hidden (open-diagnosis.css).

   The copy is placeholder, bracketed. The tree's own words (its questions,
   the names of the tests, the form of each reading) are the reference's.
   The figures are Boston's (this repo's pulls, and the reference's page)
   and made up for the placeholder cities. */

/** bracketed placeholder copy, in the placeholder's voice */
const Ph = ({ children }: { children: string }) => <span className="ph">{children}</span>;

const Out = () => <span aria-hidden="true">↗</span>;

/** a test's reading, in the reference's own form: one line, or several
 *  readings in a line, each in the colour of the way it falls */
function Reading({ s }: { s: Signal }) {
  if (s.parts)
    return (
      <span className="od-sig-read">
        {s.parts.map((p, i) => (
          <Fragment key={i}>
            {i > 0 && (s.sep ?? " · ")}
            <span className={"is-" + p.tone}>{p.text}</span>
            {p.rest}
          </Fragment>
        ))}
      </span>
    );
  if (s.text) return <span className={"od-sig-read is-" + s.tone}>{s.text}</span>;
  return s.sub ? <span className="od-sig-read">{s.sub}</span> : null;
}

/* ---------- the steps ----------
   One step: how the constraint is found, over the tree's first layer. Then,
   for each branch: a step for the branch (its modules grow under it and the
   view closes in on them), and for each of its modules a step for the
   module (its tests grow under it) and one for every test, with the test's
   chart under the words and a green, gray or red flag set on its leaf.
   Last, the view opens to the whole tree and every leaf opens its module in
   the module tool.

   The tree is drawn once, in its own coordinates (`layoutTree`), and the
   stage looks at a part of it: the view is a translate and a scale on the
   whole drawing, eased, so a step pans and zooms rather than redraws. What
   a node shows (whether it has grown yet, its flag, its tally) follows from
   the step alone, so scrolling back up undoes it. */

type GKind = "intro" | "branch" | "module" | "test" | "end";
interface GStep {
  key: string;
  kind: GKind;
  branch?: TreeBranch;
  module?: TreeModule;
  test?: Signal;
  /** the test's place among its module's */
  i?: number;
  n?: number;
  /** the nodes the view closes in on; none for the whole tree */
  focus: string[];
  /** the node the step is about */
  hot: string | null;
}

const NID = {
  root: "root",
  branch: (side: Side) => `b:${side}`,
  module: (m: TreeModule) => `m:${m.id}`,
  test: (m: TreeModule, t: Signal) => `t:${m.id}:${t.id}`,
  sub: (m: TreeModule, t: Signal, c: Signal) => `s:${m.id}:${t.id}:${c.id}`,
};

function guidedSteps(tree: DiagTree): GStep[] {
  const steps: GStep[] = [
    {
      key: "intro",
      kind: "intro",
      focus: [NID.root, ...tree.branches.map((b) => NID.branch(b.side))],
      hot: null,
    },
  ];
  for (const b of tree.branches) {
    steps.push({
      key: NID.branch(b.side),
      kind: "branch",
      branch: b,
      focus: [NID.branch(b.side), ...b.modules.map(NID.module)],
      hot: b.modules[0] ? NID.module(b.modules[0]) : null,
    });
    for (const m of b.modules) {
      const leaves = m.signals.map((t) => NID.test(m, t));
      steps.push({
        key: NID.module(m),
        kind: "module",
        branch: b,
        module: m,
        focus: [NID.module(m), ...leaves],
        hot: NID.module(m),
      });
      /* a test's own parts grow at its step, and the view takes them in
         from then on */
      const subs: string[] = [];
      m.signals.forEach((t, i) => {
        subs.push(...(t.children ?? []).map((c) => NID.sub(m, t, c)));
        steps.push({
          key: NID.test(m, t),
          kind: "test",
          branch: b,
          module: m,
          test: t,
          i: i + 1,
          n: m.signals.length,
          focus: [NID.module(m), ...leaves, ...subs],
          hot: NID.test(m, t),
        });
      });
    }
  }
  steps.push({ key: "end", kind: "end", focus: [], hot: null });
  return steps;
}

/* ---------- the tree, in its own coordinates ---------- */

interface TNode {
  id: string;
  kind: "root" | "branch" | "module" | "test" | "sub";
  x: number;
  y: number;
  w: number;
  h: number;
  parent: string | null;
  /** the step it grows at */
  born: number;
  /** the step its flag, or its tally of flags, is set at */
  flagAt: number;
  title: string;
  sub?: string;
  icon?: string;
  tone?: Tone;
  /** how many of the tests under it are flagged */
  tally?: { bad: number; n: number };
  /** where it opens in the module tool */
  href?: string;
}

/** the first question over the two branches, each branch over its modules
 *  side by side, each module over its tests in a list, a test's own parts
 *  set in under it */
function layoutTree(tree: DiagTree, steps: GStep[]) {
  const at = (key: string) => steps.findIndex((s) => s.key === key);
  const end = steps.length - 1;
  const COL = 184;
  const GAP = 14;
  const SPLIT = 36;
  const ROOT = { w: 400, h: 72 };
  const BRANCH = { w: 290, h: 74, y: 118 };
  const MODULE = { h: 56, y: 238 };
  const LEAF = { h: 40, y: 312, step: 48, in: 20, sub: 16 };
  const nodes: TNode[] = [];
  let x = 0;
  for (const b of tree.branches) {
    const x0 = x;
    let flagged = 0;
    let tests = 0;
    b.modules.forEach((m, mi) => {
      const bad = m.signals.filter((t) => t.tone === "bad").length;
      flagged += bad;
      tests += m.signals.length;
      nodes.push({
        id: NID.module(m),
        kind: "module",
        x,
        y: MODULE.y,
        w: COL,
        h: MODULE.h,
        parent: NID.branch(b.side),
        born: at(NID.branch(b.side)),
        flagAt: at(NID.test(m, m.signals[m.signals.length - 1])),
        title: m.title,
        icon: m.icon,
        tone: bad ? "bad" : "good",
        tally: { bad, n: m.signals.length },
        href: moduleUrl(m.view),
      });
      let row = 0;
      for (const t of m.signals) {
        const step = at(NID.test(m, t));
        nodes.push({
          id: NID.test(m, t),
          kind: "test",
          x: x + LEAF.in,
          y: LEAF.y + row++ * LEAF.step,
          w: COL - LEAF.in,
          h: LEAF.h,
          parent: NID.module(m),
          born: at(NID.module(m)),
          flagAt: step,
          title: t.title,
          tone: t.tone,
          href: moduleUrl(m.view, t.focus),
        });
        for (const c of t.children ?? [])
          nodes.push({
            id: NID.sub(m, t, c),
            kind: "sub",
            x: x + LEAF.in + LEAF.sub,
            y: LEAF.y + row++ * LEAF.step,
            w: COL - LEAF.in - LEAF.sub,
            h: LEAF.h,
            parent: NID.test(m, t),
            born: step,
            flagAt: step,
            title: c.title,
            tone: c.tone,
            href: moduleUrl(m.view, c.focus),
          });
      }
      x += COL + (mi < b.modules.length - 1 ? GAP : 0);
    });
    nodes.push({
      id: NID.branch(b.side),
      kind: "branch",
      x: (x0 + x) / 2 - BRANCH.w / 2,
      y: BRANCH.y,
      w: BRANCH.w,
      h: BRANCH.h,
      parent: NID.root,
      born: 0,
      flagAt: end,
      title: b.title,
      sub: b.sub,
      icon: b.icon,
      tone: flagged ? "bad" : "good",
      tally: { bad: flagged, n: tests },
    });
    x += SPLIT;
  }
  const W = x - SPLIT;
  nodes.push({
    id: NID.root,
    kind: "root",
    x: W / 2 - ROOT.w / 2,
    y: 0,
    w: ROOT.w,
    h: ROOT.h,
    parent: null,
    born: 0,
    flagAt: end,
    title: tree.root.question,
    href: moduleUrl(tree.root.view),
  });
  return { nodes, W, H: Math.max(...nodes.map((n) => n.y + n.h)) };
}

/** the line from a node to its parent, as the original tree draws it: a
 *  drop, a bus across, a drop. The tests in a list hang from a rail down
 *  the module's left. */
function edgeOf(n: TNode, p: TNode): string {
  if (n.kind === "test" || n.kind === "sub") {
    const x = p.x + 10;
    return `M${x} ${p.y + p.h}V${n.y + n.h / 2}H${n.x}`;
  }
  const px = p.x + p.w / 2;
  const mid = (p.y + p.h + n.y) / 2;
  return `M${px} ${p.y + p.h}V${mid}H${n.x + n.w / 2}V${n.y}`;
}

const FLAG_LABEL: Record<Tone, string> = {
  bad: "Flagged as a Possible Constraint",
  good: "Not Flagged",
  neutral: "No Clear Signal",
};

/** a test's flag: red where it reads as a possible constraint, green where
 *  it does not, gray where it gives no clear signal */
function Flag({ tone }: { tone: Tone }) {
  return (
    <svg className={"od-flag is-" + tone} viewBox="0 0 14 16" role="img" aria-label={FLAG_LABEL[tone]}>
      <path d="M3 1.4v13.2" />
      <path d="M3 2.2h8.4L9.2 5.3l2.2 3.1H3z" />
    </svg>
  );
}

/** how far the view may close in, the room it leaves round what it looks
 *  at, and the gap it keeps over the band of notes at the stage's foot */
const ZOOM_MAX = 1.45;
const VIEW_PAD = 30;
const FOOT_GAP = 12;


function TreeStage({ tree, steps, active }: { tree: DiagTree; steps: GStep[]; active: number }) {
  const { nodes, W, H } = useMemo(() => layoutTree(tree, steps), [tree, steps]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const box = useRef<HTMLDivElement>(null);
  const key = useRef<HTMLUListElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  /* the stage's size, and the band its notes (the flag key, the hint) take
     at its foot: the view keeps the tree above that band, so a tall view
     (the whole tree on a short window) never runs its lowest cards under
     the key. A note that is not drawn (the hint on a phone) takes none. */
  const [size, setSize] = useState({ w: 0, h: 0, foot: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => {
      const h = e.contentRect.height;
      const notes: (HTMLElement | null)[] = [key.current, hint.current];
      const tops = notes
        .filter((n): n is HTMLElement => !!n && n.offsetParent !== null)
        .map((n) => n.offsetTop);
      setSize({ w: e.contentRect.width, h, foot: tops.length ? h - Math.min(...tops) : 0 });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const step = steps[active];
  const atEnd = step.kind === "end";
  /* the view: what the step looks at, fitted to the stage and centred */
  const seen = step.focus.length ? step.focus.map((id) => byId.get(id)!) : nodes;
  const x0 = Math.min(...seen.map((n) => n.x));
  const y0 = Math.min(...seen.map((n) => n.y));
  const x1 = Math.max(...seen.map((n) => n.x + n.w));
  const y1 = Math.max(...seen.map((n) => n.y + n.h));
  const padBottom = Math.max(VIEW_PAD, size.foot + FOOT_GAP);
  const roomH = size.h - VIEW_PAD - padBottom;
  const k = size.w
    ? Math.min((size.w - 2 * VIEW_PAD) / (x1 - x0), roomH / (y1 - y0), ZOOM_MAX)
    : 1;
  const tx = size.w / 2 - (k * (x0 + x1)) / 2;
  const ty = VIEW_PAD + roomH / 2 - (k * (y0 + y1)) / 2;
  const inView = new Set(step.focus);
  const dim = (id: string) => inView.size > 0 && !inView.has(id);
  const flagsUp = nodes.some((n) => (n.kind === "test" || n.kind === "sub") && active >= n.flagAt);

  return (
    <div className={"od-treestage" + (atEnd ? " is-end" : "")} ref={box}>
      <div
        className={"od-world" + (size.w ? " ready" : "")}
        style={{ width: W, height: H, transform: `translate(${tx}px, ${ty}px) scale(${k})` }}
      >
        <svg className="od-edges" width={W} height={H} aria-hidden="true">
          {nodes.map((n) =>
            n.parent ? (
              <path
                key={n.id}
                className={"od-edge" + (active >= n.born ? " on" : "") + (dim(n.id) ? " dim" : "")}
                d={edgeOf(n, byId.get(n.parent)!)}
                pathLength={1}
              />
            ) : null,
          )}
        </svg>
        {nodes.map((n) => {
          const on = active >= n.born;
          const flagged = active >= n.flagAt;
          const leaf = n.kind === "test" || n.kind === "sub";
          return (
            <a
              key={n.id}
              className={
                `od-n od-n--${n.kind}` +
                (on ? " on" : "") +
                (n.id === step.hot ? " hot" : "") +
                (dim(n.id) ? " dim" : "")
              }
              style={{ left: n.x, top: n.y, width: n.w, height: n.h }}
              href={atEnd ? n.href : undefined}
              target="_blank"
              rel="noreferrer"
              aria-hidden={on ? undefined : true}
              title={atEnd && n.href ? "Opens in the module tool" : undefined}
            >
              {/* the question's card is dashed, as the original's is: an
                  outline drawn to the card's size, so the dashes are the
                  original's own (a CSS dashed border cannot set them) */}
              {n.kind === "root" && (
                <svg className="od-n-box" width={n.w} height={n.h} aria-hidden="true">
                  <rect x={0.5} y={0.5} width={n.w - 1} height={n.h - 1} rx={6} />
                </svg>
              )}
              {n.icon && (
                <span className="od-n-ico" aria-hidden="true">
                  <NodeGlyph id={n.icon} />
                </span>
              )}
              <span className="od-n-txt">
                <b>{n.title}</b>
                {n.sub && <span>{n.sub}</span>}
              </span>
              {leaf && n.tone && (
                <span className={"od-n-flag" + (flagged ? " on" : "")}>
                  <Flag tone={n.tone} />
                </span>
              )}
              {n.tally && n.tone && (
                <span
                  className={"od-n-tally is-" + n.tone + (flagged ? " on" : "")}
                  title={`${n.tally.bad} of ${n.tally.n} tests flagged`}
                >
                  <Flag tone={n.tone} />
                  {n.tally.bad}/{n.tally.n}
                </span>
              )}
            </a>
          );
        })}
      </div>
      <ul ref={key} className={"od-flagkey" + (flagsUp ? " on" : "")} aria-hidden={!flagsUp}>
        {(["bad", "good", "neutral"] as Tone[]).map((t) => (
          <li key={t}>
            <Flag tone={t} />
            {t === "bad" ? "Possible Constraint" : t === "good" ? "No Evidence of One" : "No Clear Signal"}
          </li>
        ))}
      </ul>
      <p ref={hint} className={"od-stagehint" + (atEnd ? " on" : "")} aria-hidden={!atEnd}>
        Select a test or a module to open it in the module tool <Out />
      </p>
      {tree.placeholder && <span className="od-stagetag">Placeholder Data</span>}
    </div>
  );
}

/* ---------- the words ---------- */

const COUNT_WORD = ["no", "one", "two", "three", "four", "five", "six", "seven"];
const count = (n: number, noun: string) => `${COUNT_WORD[n] ?? n} ${noun}${n === 1 ? "" : "s"}`;
const listOf = (xs: string[]) =>
  xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

/** a test's result, under its chart: the flag, what it means, the reading */
function Result({ s, small }: { s: Signal; small?: boolean }) {
  return (
    <p className={"od-result-line" + (small ? " small" : "")}>
      <Flag tone={s.tone} />
      <span>
        <b className={"is-" + s.tone}>{small ? s.title : FLAG_LABEL[s.tone]}</b>
        <Reading s={s} />
      </span>
    </p>
  );
}

/** a step's words, on the team's script. The headers are the script's; the
 *  rest is placeholder copy in its brackets, with the city, the modules and
 *  the tests written in. */
function GuidedStep({ step, tree }: { step: GStep; tree: DiagTree }) {
  const city = tree.city;
  if (step.kind === "intro")
    return (
      <>
        <h2>How Do We Find Our Constraint?</h2>
        <p className="lede">
          <Ph>
            [placeholder: explain how we simplify to identifying either the labor demand or labor
            supply as the probable constraint to growth to focus on by going through a series of
            tests, though signals of constraint can be and often will be found on both sides.
            We’ll go through this series of tests, then assess the results at the end to figure
            out next steps]
          </Ph>
        </p>
      </>
    );
  if (step.kind === "branch") {
    const b = step.branch!;
    const first = b.modules[0];
    return (
      <>
        <h2 className="od-part">{b.title}</h2>
        <p className="lede">
          <Ph>
            {`[placeholder: to assess if ${b.title.toLowerCase()} is the likely constraint in ${city}, we look at ${count(b.modules.length, "concept")}: ${listOf(b.modules.map((m) => m.title.toLowerCase()))}. First, let’s focus on ${first.title.toLowerCase()}, which asks ${first.asks}]`}
          </Ph>
        </p>
      </>
    );
  }
  if (step.kind === "module") {
    const m = step.module!;
    const name = m.title.toLowerCase();
    /* the branch's step has already said what its first module asks */
    const led = step.branch!.modules[0] === m;
    return (
      <>
        <h2>{m.title}</h2>
        <p className="lede">
          <Ph>
            {`[placeholder: ${led ? "To" : `Next, ${name}, which asks ${m.asks}. To`} see if ${name} could be a constraint to growth, we run ${count(m.signals.length, "test")}. Explain tests here]`}
          </Ph>
        </p>
      </>
    );
  }
  if (step.kind === "test") {
    const m = step.module!;
    const t = step.test!;
    return (
      <>
        <h2>
          {m.title} Test {step.i}/{step.n}: {t.title}
        </h2>
        <p className="lede">
          <Ph>
            [placeholder: explain test and why or why not this is flagged as a possible constraint]
          </Ph>
        </p>
        {t.chart && <TestChartView chart={t.chart} />}
        <Result s={t} />
        {t.children?.map((c) => <Result key={c.id} s={c} small />)}
      </>
    );
  }
  return (
    <>
      <h2 className="od-part">The Likely Constraint</h2>
      <p className="lede">
        <Ph>
          {`[placeholder: summarize what the likely constraint to growth in ${city} is and why, from the tests flagged on each side]`}
        </Ph>
      </p>
      <ul className="od-sides">
        {tree.branches.map((b) => {
          const tests = b.modules.flatMap((m) => m.signals);
          const bad = tests.filter((t) => t.tone === "bad").length;
          return (
            <li key={b.side}>
              <NodeGlyph id={b.icon} />
              <b>{b.title}</b>
              <span>
                <Flag tone={bad ? "bad" : "good"} />
                {bad} of {tests.length} tests flagged
              </span>
            </li>
          );
        })}
      </ul>
    </>
  );
}

/* ---------- the section ---------- */

function Guided({ tree }: { tree: DiagTree }) {
  const steps = useMemo(() => guidedSteps(tree), [tree]);
  const n = steps.length;
  const [active, setActive] = useState(0);
  const blocks = useRef<(HTMLDivElement | null)[]>([]);
  const narrow = useMediaQuery(NARROW_QUERY);
  /* the step on: the last one whose top has passed the reading line, read
     off the scroll itself, so a jump (the End key, a link) lands on the
     right step too. The line is the scroller's middle on a wide screen;
     stacked, just under the pinned stage, where a step's title arrives
     (the steps are top-aligned there, see the 920px rules). The page ends
     at the last step, which comes to rest above the line: it is on from
     the moment its top passes it. */
  useEffect(() => {
    const els = blocks.current.filter(Boolean) as HTMLDivElement[];
    const sc = els[0]?.closest(".pages");
    if (!sc) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      /* not while the section is hidden (the other part of the site is
         shown): every top reads 0 then */
      if (!els[0].getClientRects().length) return;
      const r = sc.getBoundingClientRect();
      const line = r.top + r.height * (narrow ? 0.56 : 0.5);
      let on = 0;
      els.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) on = i;
      });
      setActive(on);
    };
    const later = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    sc.addEventListener("scroll", later, { passive: true });
    window.addEventListener("resize", later);
    /* …and when the section is shown again, which moves no scroll */
    const ro = new ResizeObserver(later);
    ro.observe(els[0]);
    read();
    return () => {
      sc.removeEventListener("scroll", later);
      window.removeEventListener("resize", later);
      ro.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [narrow, n]);

  /* the section's three anchors, for the tool's own navigation: its top,
     where the tests begin, where they are summed up */
  const firstBranch = steps.findIndex((s) => s.kind === "branch");
  return (
    <div className="od-scrolly" id="page-constraints">
      <div className="ct-steps od-steps">
        {steps.map((s, i) => (
          <div
            key={s.key}
            ref={(el) => {
              blocks.current[i] = el;
            }}
            id={
              i === firstBranch
                ? "page-constraints-diagnose"
                : s.kind === "end"
                  ? "page-branch-analysis"
                  : undefined
            }
            className={"ct-step od-step od-step--" + s.kind + (i === active ? " is-on" : "")}
            aria-current={i === active ? "step" : undefined}
          >
            <div className="ct-eyebrow">
              Constraints Diagnosis{" "}
              <b className="ct-count">
                {i + 1}/{n}
              </b>
            </div>
            <GuidedStep step={s} tree={tree} />
          </div>
        ))}
      </div>
      <div className="od-stagewrap">
        <TreeStage tree={tree} steps={steps} active={active} />
      </div>
    </div>
  );
}

export function OpenDiagnosis({ cityShort }: { cityShort: string }) {
  const tree = useMemo(() => diagTree(cityShort), [cityShort]);
  /* keyed by the city: a new city starts the guide again */
  return (
    <div className="od od-guided">
      <Guided key={cityShort} tree={tree} />
    </div>
  );
}
