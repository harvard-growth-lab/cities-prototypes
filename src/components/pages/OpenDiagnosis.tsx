import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  SIDE_ICON,
  SIDE_TITLE,
  diagTree,
  guideModules,
  moduleUrl,
  suggest,
  type DiagTree,
  type ModuleId,
  type Side,
  type Signal,
  type Tone,
  type TreeBranch,
  type TreeModule,
  type Verdict,
} from "../../data/diagTree";
import type { OpenVariant } from "../constraintsVariants";
import { Meter, PlaneChart, TestChartView } from "./diagCharts";
import { titleCase } from "./titleCase";
import { NodeGlyph } from "./treeIcons";
import { NARROW_QUERY, useMediaQuery } from "./walkFit";

/* ---------- the diagnostic tree as an overview (Dec 2026) — a STUDY ----------
   The team's revised framework, after part 4 of the reference tool: the
   tree is not walked to one ending any more. The reader is shown the whole
   of it (one first question, two branches, the modules on each, the tests
   under every module) with a flag on each test that reads as a possible
   constraint, and reads the modules themselves in a separate tool. So each
   module gets a light introduction here, and a link out (the tree, its
   figures and the link: src/data/diagTree.ts; when a test is flagged:
   src/data/diagSignals.ts).

   Three tellings, swapped in for the whole section by the section study's
   pill. Each GUIDES the reader through the tree and its modules, then shows
   the whole tree, as the reference does:

     guided   a scrolly on the team's own script (2026-12-17): the tree is
              the stage. It grows a layer at a time and the view closes in
              on the part being read; each test is a step, with its chart
              under the step's words and a flag set on its leaf. At the
              end the view opens to the whole tree, and every leaf opens
              its module.
     unfold   the whole tree is the page from the start, closed. It opens
              a question at a time, in place, and what has been read folds
              to its summary: the guide ends as the whole tree.
     briefs   a brief on each module, the ones the tests flag first, read
              one at a time beside the list. Then the whole tree.

   The copy is placeholder, bracketed. The tree's own words (its questions,
   the names of the tests, the form of each reading) are the reference's.
   The figures are Boston's (this repo's pulls, and the reference's page)
   and made up for the placeholder cities. */

type StopId = "root" | ModuleId;
type NodeState = "todo" | "now" | "done";

const ROOT_TITLE = "The First Question";

const scrollToId = (id: string) =>
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

/** bracketed placeholder copy, in the placeholder's voice */
const Ph = ({ children }: { children: string }) => <span className="ph">{children}</span>;

const Out = () => <span aria-hidden="true">↗</span>;

/* ---------- the small parts ---------- */

/** whether the tests suggest the module */
function Chip({ m }: { m: TreeModule }) {
  return (
    <span className={"od-chip" + (m.flagged ? " look" : "")}>
      {m.other ? "Other Test" : m.flagged ? "Worth a Look" : "Not Flagged"}
    </span>
  );
}

function Verdicts({ verdicts }: { verdicts: Verdict[] }) {
  if (!verdicts.length) return null;
  return (
    <ul className="od-verdicts">
      {verdicts.map((v) => (
        <li key={v.text} className={"is-" + v.tone}>
          {v.text}
        </li>
      ))}
    </ul>
  );
}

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

/** the tests a module is read from: a name, its reading and the reading's
 *  figures as a mark. The name over its reading, the mark beside them, by
 *  default; `wide` lays the three out as a table's columns, where there is
 *  the width for it. */
function Signals({
  signals,
  label,
  wide,
}: {
  signals: Signal[];
  label?: string;
  wide?: boolean;
}) {
  const row = (s: Signal) => (
    <li key={s.id} className="od-sig">
      <div className="od-sig-row">
        <span className="od-sig-txt">
          <b>{s.title}</b>
          <Reading s={s} />
        </span>
        {s.meter && <Meter meter={s.meter} tone={s.tone} />}
      </div>
      {s.children && <ul className="od-sig-kids">{s.children.map(row)}</ul>}
    </li>
  );
  return (
    <div className={"od-signals" + (wide ? " od-signals--wide" : "")}>
      {label && <p className="od-k">{label}</p>}
      <ul>{signals.map(row)}</ul>
    </div>
  );
}

/** everything a module is read from: the test it opens on, then its list */
function Evidence({ m, wide }: { m: TreeModule; wide?: boolean }) {
  return (
    <>
      {m.lead && <Signals signals={[m.lead]} label="The Test" wide={wide} />}
      <Signals signals={m.signals} label={m.groupLabel} wide={wide} />
    </>
  );
}

/* ---------- the first question ---------- */

/** the five measures of growth, by the constraint each points to: the
 *  first question's tally, laid out as the two branches under it are */
function Measures({ tree }: { tree: DiagTree }) {
  return (
    <div className="od-measures">
      <p className="od-k">Five Measures of Growth</p>
      <div className="od-measure-cols">
        {(["demand", "supply"] as Side[]).map((side) => {
          const ms = tree.root.measures.filter((m) => m.side === side);
          return (
            <div key={side} className="od-measure-col">
              <div className="od-measure-k">
                <NodeGlyph id={SIDE_ICON[side]} />
                <span>Point to {side === "demand" ? "Demand" : "Supply"}</span>
                <b>{ms.length}</b>
              </div>
              <ul>
                {ms.map((m) => (
                  <li key={m.label}>
                    {m.label}
                    {m.drawn && <i>on the chart</i>}
                  </li>
                ))}
                {!ms.length && <li className="none">None</li>}
              </ul>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** the plane beside its measures, or over them where the room is narrow
 *  (the box is what the layout measures) */
function RootFigure({ tree }: { tree: DiagTree }) {
  return (
    <div className="od-rootfig-box">
      <div className="od-rootfig">
        <div className="od-rootfig-plane">
          <PlaneChart city={tree.city} />
        </div>
        <Measures tree={tree} />
      </div>
    </div>
  );
}

function RootResult({ tree }: { tree: DiagTree }) {
  const r = tree.root;
  return (
    <p className="od-result">
      <b className={"is-" + r.tone}>{titleCase(r.result)}</b>
      <span>{r.reason}</span>
    </p>
  );
}

/* ---------- the whole tree, with its summary ----------
   The reference's page: the first question and its result, the two
   branches, each module with its question, its summary and the tests it is
   read from, and a way out to the module itself. With `guide` (the
   unfolding telling) a node is also closed before it is read and open
   while it is. */

interface GuideCtl {
  state: (id: StopId) => NodeState;
  open: (id: StopId) => void;
  /** the open node's way on */
  nav: (id: StopId) => ReactNode;
}

function RootCard({
  tree,
  state,
  onOpen,
  children,
}: {
  tree: DiagTree;
  state: NodeState;
  onOpen?: () => void;
  children?: ReactNode;
}) {
  const r = tree.root;
  if (state === "now")
    return (
      <article className="od-root od-root--now" id="od-node-root">
        <div className="od-root-say">
          <p className="od-k">{ROOT_TITLE}</p>
          <h4>{r.question}</h4>
          <p className="lede od-covers">
            <Ph>{r.covers}</Ph>
          </p>
          <RootResult tree={tree} />
          {children}
        </div>
        <RootFigure tree={tree} />
      </article>
    );
  const title = <h4>{r.question}</h4>;
  return (
    <article className={"od-root od-root--" + state} id="od-node-root">
      {onOpen ? (
        <button type="button" className="od-reopen" onClick={onOpen}>
          {title}
        </button>
      ) : (
        title
      )}
      {state === "done" ? (
        <>
          <p className={"od-root-result is-" + r.tone}>{titleCase(r.result)}</p>
          <p className="od-root-reason">{r.reason}</p>
          <a className="od-out" href={moduleUrl(r.view)} target="_blank" rel="noreferrer">
            Explore the Test <Out />
          </a>
        </>
      ) : (
        <p className="od-wait">Not Read Yet</p>
      )}
    </article>
  );
}

function ModuleCard({
  m,
  state = "done",
  onOpen,
  children,
}: {
  m: TreeModule;
  state?: NodeState;
  onOpen?: () => void;
  children?: ReactNode;
}) {
  const head = (
    <>
      <span className="od-mod-ico" aria-hidden="true">
        <NodeGlyph id={m.icon} />
      </span>
      <span className="od-mod-title">{m.title}</span>
      {state === "todo" ? <span className="od-wait">Not Read Yet</span> : <Chip m={m} />}
    </>
  );
  return (
    <article
      className={`od-mod od-mod--${state}` + (m.flagged && state !== "todo" ? " flagged" : "")}
      id={`od-node-${m.id}`}
    >
      <h4 className="od-mod-h">
        {onOpen && state !== "now" ? (
          <button type="button" className="od-mod-head" onClick={onOpen}>
            {head}
          </button>
        ) : (
          <span className="od-mod-head">{head}</span>
        )}
      </h4>
      <p className="od-mod-q">{m.question}</p>
      {state === "now" && (
        <>
          <p className="lede od-covers">
            <Ph>{m.covers}</Ph>
          </p>
          <Evidence m={m} />
          <Verdicts verdicts={m.verdicts} />
          {children}
        </>
      )}
      {state === "done" && (
        <>
          <Verdicts verdicts={m.verdicts} />
          <Signals signals={m.signals} label={m.groupLabel} />
          <a className="od-out" href={moduleUrl(m.view)} target="_blank" rel="noreferrer">
            Explore the Module <Out />
          </a>
        </>
      )}
    </article>
  );
}

function WholeTree({ tree, guide }: { tree: DiagTree; guide?: GuideCtl }) {
  const [others, setOthers] = useState(false);
  const st = (id: StopId): NodeState => guide?.state(id) ?? "done";
  const rootState = st("root");
  const reading = guide && tree.modules.some((m) => !m.other && st(m.id) !== "done");
  return (
    <div className="od-tree">
      <div className="od-tree-top">
        <RootCard tree={tree} state={rootState} onOpen={guide && (() => guide.open("root"))}>
          {guide?.nav("root")}
        </RootCard>
      </div>
      <div className="od-tree-branches">
        {tree.branches.map((b) => {
          const pointed = b.pointed && rootState === "done";
          return (
            <section key={b.side} className="od-branch">
              <div className={"od-branch-card" + (pointed ? " pointed" : "")}>
                <span className="od-branch-ico" aria-hidden="true">
                  <NodeGlyph id={b.icon} />
                </span>
                <div>
                  <h3>{b.title}</h3>
                  <p>{b.sub}</p>
                </div>
                {pointed && (
                  <span className="od-pointed-k">
                    <i className="od-pointed" />
                    The First Question Points Here
                  </span>
                )}
              </div>
              <ul className="od-leaves">
                {b.modules
                  .filter((m) => !m.other)
                  .map((m) => (
                    <li key={m.id}>
                      <ModuleCard
                        m={m}
                        state={st(m.id)}
                        onOpen={guide && (() => guide.open(m.id))}
                      >
                        {guide?.nav(m.id)}
                      </ModuleCard>
                    </li>
                  ))}
                {b.modules.some((m) => m.other) && (
                  <li>
                    <button
                      type="button"
                      className="od-other-toggle"
                      aria-expanded={others}
                      onClick={() => setOthers((v) => !v)}
                    >
                      {others ? "−" : "+"} Other Tests
                    </button>
                    {others &&
                      b.modules.filter((m) => m.other).map((m) => <ModuleCard key={m.id} m={m} />)}
                  </li>
                )}
              </ul>
            </section>
          );
        })}
      </div>
      {!reading && (
        <p className="od-legend">
          <span className="is-bad">Red</span> where a test reads as a constraint,{" "}
          <span className="is-good">green</span> where it does not. Each is one signal among
          several, so every module stays open.
          {tree.placeholder && ` The figures for ${tree.city} are made up.`}
        </p>
      )}
    </div>
  );
}

/* ---------- the way out: the modules, in the order they are suggested ---------- */

function NextUp({ tree }: { tree: DiagTree }) {
  const ranked = suggest(tree);
  const groups = [
    { k: `Worth a Look for ${tree.city}`, mods: ranked.filter((m) => m.flagged) },
    { k: "Also Open", mods: ranked.filter((m) => !m.flagged) },
  ];
  return (
    <section className="page od-page" id="page-branch-analysis">
      <BlockHead title="Explore in Depth" />
      <p className="lede od-sub">
        <Ph>[placeholder: each module opens in the module tool. the ones the tests flag come first]</Ph>
      </p>
      <div className="od-outs">
        {groups.map((g) => (
          <div key={g.k} className="od-outs-group">
            <p className="od-k">{g.k}</p>
            <div className="od-outs-row">
              {g.mods.map((m) => (
                <a
                  key={m.id}
                  className={"od-outchip" + (m.flagged ? " look" : "")}
                  href={moduleUrl(m.view)}
                  target="_blank"
                  rel="noreferrer"
                >
                  <NodeGlyph id={m.icon} />
                  {m.title} <Out />
                </a>
              ))}
              {!g.mods.length && <span className="od-outs-none">None</span>}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

/** the section's head in the tellings that open on a page rather than a
 *  scrolly: the analysis's own heavy title */
function SectionHead({ lede }: { lede: string }) {
  return (
    <div className="page-head od-head">
      <h2>Constraints Diagnosis</h2>
      <p className="lede">
        <Ph>{lede}</Ph>
      </p>
    </div>
  );
}

function BlockHead({ title, aside }: { title: string; aside?: string }) {
  return (
    <div className="od-block-head">
      <h3>{title}</h3>
      {aside && <span className="od-count">{aside}</span>}
    </div>
  );
}

/* ---------- guided: the tree grows, and each test sets a flag on it ----------
   The team's script (2026-12-17). One step: how the constraint is found,
   over the tree's first layer. Then, for each branch: a step for the branch
   (its modules grow under it and the view closes in on them), and for each
   of its modules a step for the module (its tests grow under it) and one
   for every test, with the test's chart under the words and a green, gray
   or red flag set on its leaf. Last, the view opens to the whole tree and
   every leaf opens its module in the module tool.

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

/** the modules the telling walks: every one the tree does not keep under
 *  "Other tests" */
const walked = (b: TreeBranch) => b.modules.filter((m) => !m.other);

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
    const mods = walked(b);
    steps.push({
      key: NID.branch(b.side),
      kind: "branch",
      branch: b,
      focus: [NID.branch(b.side), ...mods.map(NID.module)],
      hot: mods[0] ? NID.module(mods[0]) : null,
    });
    for (const m of mods) {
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

/** the tree in its own coordinates: the first question over the two
 *  branches, each branch over its modules side by side, each module over
 *  its tests in a list, a test's own parts set in under it */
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
    const mods = walked(b);
    const x0 = x;
    let flagged = 0;
    let tests = 0;
    mods.forEach((m, mi) => {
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
      x += COL + (mi < mods.length - 1 ? GAP : 0);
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

/** the line from a node to its parent: an elbow down the middle between
 *  the tree's layers, a rail down the parent's left for the tests in a list */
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

/** how far the view may close in, and the room it leaves round what it
 *  looks at */
const ZOOM_MAX = 1.45;
const VIEW_PAD = 30;

function TreeStage({ tree, steps, active }: { tree: DiagTree; steps: GStep[]; active: number }) {
  const { nodes, W, H } = useMemo(() => layoutTree(tree, steps), [tree, steps]);
  const byId = useMemo(() => new Map(nodes.map((n) => [n.id, n])), [nodes]);
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) =>
      setSize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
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
  const k = size.w
    ? Math.min(
        (size.w - 2 * VIEW_PAD) / (x1 - x0),
        (size.h - 2 * VIEW_PAD) / (y1 - y0),
        ZOOM_MAX,
      )
    : 1;
  const tx = size.w / 2 - (k * (x0 + x1)) / 2;
  const ty = size.h / 2 - (k * (y0 + y1)) / 2;
  const inView = new Set(step.focus);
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
                className={"od-edge" + (active >= n.born ? " on" : "")}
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
                (inView.size && !inView.has(n.id) ? " dim" : "")
              }
              style={{ left: n.x, top: n.y, width: n.w, height: n.h }}
              href={atEnd ? n.href : undefined}
              target="_blank"
              rel="noreferrer"
              aria-hidden={on ? undefined : true}
              title={atEnd && n.href ? "Opens in the module tool" : undefined}
            >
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
      <ul className={"od-flagkey" + (flagsUp ? " on" : "")} aria-hidden={!flagsUp}>
        {(["bad", "good", "neutral"] as Tone[]).map((t) => (
          <li key={t}>
            <Flag tone={t} />
            {t === "bad" ? "Possible Constraint" : t === "good" ? "No Evidence of One" : "No Clear Signal"}
          </li>
        ))}
      </ul>
      <p className={"od-stagehint" + (atEnd ? " on" : "")} aria-hidden={!atEnd}>
        Select a test or a module to open it in the module tool <Out />
      </p>
      {tree.placeholder && <span className="od-stagetag">Placeholder Data</span>}
    </div>
  );
}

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
    const mods = walked(b);
    const first = mods[0];
    return (
      <>
        <h2 className="od-part">{b.title}</h2>
        <p className="lede">
          <Ph>
            {`[placeholder: to assess if ${b.title.toLowerCase()} is the likely constraint in ${city}, we look at ${count(mods.length, "concept")}: ${listOf(mods.map((m) => m.title.toLowerCase()))}. First, let’s focus on ${first.title.toLowerCase()}, which asks ${first.asks}]`}
          </Ph>
        </p>
      </>
    );
  }
  if (step.kind === "module") {
    const m = step.module!;
    const name = m.title.toLowerCase();
    /* the branch's step has already said what its first module asks */
    const led = walked(step.branch!)[0] === m;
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
          const tests = walked(b).flatMap((m) => m.signals);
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

function Guided({ tree }: { tree: DiagTree }) {
  const steps = useMemo(() => guidedSteps(tree), [tree]);
  const n = steps.length;
  const [active, setActive] = useState(0);
  const blocks = useRef<(HTMLDivElement | null)[]>([]);
  const narrow = useMediaQuery(NARROW_QUERY);
  /* the reading line: the scroller's middle on a wide screen; stacked, just
     under the pinned stage, where a step's title arrives (the steps are
     top-aligned there, see the 920px rules) */
  useEffect(() => {
    const els = blocks.current.filter(Boolean) as HTMLDivElement[];
    if (!els.length) return;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(els.indexOf(e.target as HTMLDivElement));
        }),
      {
        root: els[0].closest(".pages"),
        rootMargin: narrow ? "-56% 0px -43% 0px" : "-50% 0px -49% 0px",
      },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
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

/* ---------- unfold: the tree opens a question at a time, in place ---------- */

function Unfold({ tree }: { tree: DiagTree }) {
  const mods = guideModules(tree);
  const stops: StopId[] = ["root", ...mods.map((m) => m.id)];
  /* the node that is open; none once the whole tree is shown */
  const [at, setAt] = useState<StopId | null>("root");
  const [seen, setSeen] = useState<ReadonlySet<StopId>>(new Set());
  const moved = useRef(false);
  const go = (id: StopId | null) => {
    moved.current = true;
    setSeen((prev) => {
      const next = new Set(prev);
      if (at) next.add(at);
      if (!id) stops.forEach((s) => next.add(s));
      return next;
    });
    setAt(id);
  };
  const replay = () => {
    moved.current = true;
    setSeen(new Set());
    setAt("root");
  };
  /* a step brings the node it opens into view; the first render does not */
  useEffect(() => {
    if (!moved.current) return;
    moved.current = false;
    document
      .getElementById(at ? `od-node-${at}` : "page-constraints-diagnose")
      ?.scrollIntoView({ behavior: "smooth", block: at ? "nearest" : "start" });
  }, [at, seen]);

  const titleOf = (id: StopId) =>
    id === "root" ? ROOT_TITLE : mods.find((m) => m.id === id)!.title;
  const state = (id: StopId): NodeState =>
    id === at ? "now" : seen.has(id) || !stops.includes(id) ? "done" : "todo";
  const nav = (id: StopId) => {
    if (id !== at) return null;
    const k = stops.indexOf(id);
    const next = stops[k + 1];
    return (
      <div className="od-nav">
        {k > 0 && (
          <button type="button" className="od-nav-back" onClick={() => go(stops[k - 1])}>
            <span aria-hidden="true">←</span> Back
          </button>
        )}
        <button type="button" className="od-next" onClick={() => go(next ?? null)}>
          {next ? (
            <>
              Next: {titleOf(next)} <span aria-hidden="true">→</span>
            </>
          ) : (
            "See the whole tree"
          )}
        </button>
      </div>
    );
  };

  return (
    <>
      <section className="page od-page" id="page-constraints">
        <SectionHead lede="[placeholder: the diagnosis is a tree of questions. open it a question at a time, or all at once]" />
        <div className="od-guidebar">
          <ol className="od-dots">
            {stops.map((s) => (
              <li key={s}>
                <button
                  type="button"
                  className={state(s)}
                  aria-label={titleOf(s)}
                  aria-current={s === at ? "step" : undefined}
                  title={titleOf(s)}
                  onClick={() => go(s)}
                />
              </li>
            ))}
          </ol>
          <span className="od-guidebar-k">
            {at ? (
              <>
                Question {stops.indexOf(at) + 1} of {stops.length} <b>{titleOf(at)}</b>
              </>
            ) : (
              <b>The Whole Tree</b>
            )}
          </span>
          <button type="button" className="od-link" onClick={at ? () => go(null) : replay}>
            {at ? "Show the whole tree" : "Replay the guide"}
          </button>
        </div>
        <div id="page-constraints-diagnose" className="od-anchor">
          <WholeTree tree={tree} guide={{ state, open: go, nav }} />
        </div>
      </section>
      <NextUp tree={tree} />
    </>
  );
}

/* ---------- briefs: the modules the tests flag first, one at a time ---------- */

/** where a brief sits on the tree: the first question, the two branches,
 *  the modules under each, the one being read filled and its line drawn */
function Locator({ tree, at }: { tree: DiagTree; at: StopId }) {
  const W = 76;
  const H = 46;
  const root = { x: W / 2, y: 7 };
  const branches = tree.branches.map((b, i) => {
    const x = W * (i ? 0.74 : 0.26);
    return {
      b,
      x,
      y: 23,
      leaves: b.modules.map((m, j) => ({
        m,
        x: x + (j - (b.modules.length - 1) / 2) * 13,
        y: 39,
      })),
    };
  });
  return (
    <svg className="od-locator" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {branches.map(({ b, x, y, leaves }) => {
        const mine = leaves.some((l) => l.m.id === at);
        return (
          <g key={b.side}>
            <line x1={root.x} y1={root.y} x2={x} y2={y} className={mine ? "on" : ""} />
            {leaves.map((l) => (
              <line key={l.m.id} x1={x} y1={y} x2={l.x} y2={l.y} className={l.m.id === at ? "on" : ""} />
            ))}
            <circle cx={x} cy={y} r={3} className={mine ? "via" : ""} />
            {leaves.map((l) => (
              <circle
                key={l.m.id}
                cx={l.x}
                cy={l.y}
                r={l.m.id === at ? 4.4 : 3}
                className={l.m.id === at ? "at" : ""}
              />
            ))}
          </g>
        );
      })}
      <circle
        cx={root.x}
        cy={root.y}
        r={at === "root" ? 4.4 : 3}
        className={at === "root" ? "at" : "via"}
      />
    </svg>
  );
}

function Briefs({ tree }: { tree: DiagTree }) {
  const ranked = suggest(tree);
  const stops: StopId[] = ["root", ...ranked.map((m) => m.id)];
  const [at, setAt] = useState<StopId>("root");
  const [seen, setSeen] = useState<ReadonlySet<StopId>>(new Set<StopId>(["root"]));
  const mainRef = useRef<HTMLDivElement>(null);
  /* opening a brief brings its top into view when it is not: above, on a
     long brief; below, where the list stacks over it */
  const go = (id: StopId) => {
    setAt(id);
    setSeen((prev) => new Set(prev).add(id));
    const top = mainRef.current?.getBoundingClientRect().top;
    if (top != null && (top < 80 || top > window.innerHeight * 0.6))
      mainRef.current!.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const k = stops.indexOf(at);
  const m = tree.modules.find((x) => x.id === at) ?? null;
  const titleOf = (id: StopId) =>
    id === "root" ? ROOT_TITLE : tree.modules.find((x) => x.id === id)!.title;
  const groups = [
    { k: `Worth a Look for ${tree.city}`, mods: ranked.filter((x) => x.flagged) },
    { k: "Also Open", mods: ranked.filter((x) => !x.flagged && !x.other) },
    { k: "Other Tests", mods: ranked.filter((x) => x.other) },
  ].filter((g) => g.mods.length);

  const row = (id: StopId, icon: string, title: string, sub: string, tone: Tone | null) => (
    <li key={id}>
      <button
        type="button"
        className={"od-xrow" + (id === at ? " on" : "")}
        aria-current={id === at ? "true" : undefined}
        onClick={() => go(id)}
      >
        <span className="od-xrow-n">{stops.indexOf(id) + 1}</span>
        <span className="od-mod-ico" aria-hidden="true">
          <NodeGlyph id={icon} />
        </span>
        <span className="od-xrow-txt">
          <b>{title}</b>
          <span>{sub}</span>
        </span>
        {seen.has(id) && id !== at ? (
          <span className="od-xrow-seen">Read</span>
        ) : (
          tone && <i className={"od-tm-dot is-" + tone} />
        )}
      </button>
    </li>
  );

  return (
    <>
      <section className="page od-page" id="page-constraints">
        <SectionHead lede="[placeholder: the first question, then a brief on each module. the ones the tests flag come first]" />
        <div className="od-xbody">
          <aside className="od-xlist">
            <p className="od-k">Start Here</p>
            <ul>{row("root", "root", ROOT_TITLE, titleCase(tree.root.result), null)}</ul>
            {groups.map((g) => (
              <Fragment key={g.k}>
                <p className="od-k">
                  {g.k} <span>{g.mods.length}</span>
                </p>
                <ul>
                  {g.mods.map((x) =>
                    row(x.id, x.icon, x.title, SIDE_TITLE[x.side], x.other ? null : x.flagged ? "bad" : "good"),
                  )}
                </ul>
              </Fragment>
            ))}
            <button
              type="button"
              className="od-link"
              onClick={() => scrollToId("page-constraints-diagnose")}
            >
              The whole tree <span aria-hidden="true">↓</span>
            </button>
          </aside>
          <div className="od-xmain" ref={mainRef}>
            <article className="od-brief">
              <header className="od-brief-head">
                <Locator tree={tree} at={at} />
                <div className="od-brief-title">
                  <p className="od-crumb">
                    {m ? (
                      <>
                        <NodeGlyph id={SIDE_ICON[m.side]} />
                        {SIDE_TITLE[m.side]}
                      </>
                    ) : (
                      "The Root of the Tree"
                    )}
                  </p>
                  <h3>{m ? m.title : ROOT_TITLE}</h3>
                </div>
                {m && <Chip m={m} />}
              </header>
              <p className="od-q">{m ? m.question : tree.root.question}</p>
              <p className="lede od-covers">
                <Ph>{m ? m.covers : tree.root.covers}</Ph>
              </p>
              {m ? (
                <>
                  <Evidence m={m} wide />
                  <Verdicts verdicts={m.verdicts} />
                </>
              ) : (
                <>
                  <RootFigure tree={tree} />
                  <RootResult tree={tree} />
                </>
              )}
              <a
                className="od-out"
                href={moduleUrl(m ? m.view : tree.root.view)}
                target="_blank"
                rel="noreferrer"
              >
                {m ? "Explore the Module" : "Explore the Test"} <Out />
              </a>
              <div className="od-nav">
                {k > 0 && (
                  <button type="button" className="od-nav-back" onClick={() => go(stops[k - 1])}>
                    <span aria-hidden="true">←</span> {titleOf(stops[k - 1])}
                  </button>
                )}
                {k < stops.length - 1 ? (
                  <button type="button" className="od-next" onClick={() => go(stops[k + 1])}>
                    Next: {titleOf(stops[k + 1])} <span aria-hidden="true">→</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    className="od-next"
                    onClick={() => scrollToId("page-constraints-diagnose")}
                  >
                    See the whole tree <span aria-hidden="true">↓</span>
                  </button>
                )}
              </div>
            </article>
          </div>
        </div>
      </section>
      <section className="page od-page" id="page-constraints-diagnose">
        <BlockHead title="The Whole Tree" />
        <WholeTree tree={tree} />
      </section>
      <NextUp tree={tree} />
    </>
  );
}

/* ---------- the section ---------- */

export function OpenDiagnosis({
  variant,
  cityShort,
  country,
}: {
  variant: OpenVariant;
  cityShort: string;
  country: string;
}) {
  const tree = useMemo(() => diagTree(cityShort, country), [cityShort, country]);
  /* keyed by the city: a new city starts every guide again */
  return (
    <div className={"od od-" + variant}>
      {variant === "guided" ? (
        <Guided key={cityShort} tree={tree} />
      ) : variant === "unfold" ? (
        <Unfold key={cityShort} tree={tree} />
      ) : (
        <Briefs key={cityShort} tree={tree} />
      )}
    </div>
  );
}
