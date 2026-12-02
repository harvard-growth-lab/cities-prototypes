import { useLayoutEffect, useRef, type CSSProperties, type KeyboardEvent } from "react";
import type { Cam, MatrixState, Quadrant, Rect, Side, Tree, TreeNode, TreeVariant } from "./tree";
import {
  LINEUP_DROP,
  LINEUP_WALL,
  MINI_BOX,
  MINI_PANEL,
  QUADRANTS,
  STAGE_H,
  STAGE_W,
  TREES,
  fit,
  fitInto,
  viewOf,
} from "./tree";
import type { CamId, StageState } from "./beats";

/* The stage: one 1280 × 720 frame (16:9, the film's), scaled to the room it
   is given. Everything inside is positioned once (tree.ts) and never moves
   on its own account: a stop changes classes and the camera's transform,
   and CSS transitions play the move (src/styles/film-tree.css). */

type Cams = Record<Exclude<CamId, "mini">, Cam>;

/** how much of the other branch's card a branch's frame keeps in, from the
 *  side nearer the fork, the frame's edge cutting the rest (used by
 *  makeCams, which runs as this file loads: keep it above) */
const REACH = 0.5;
/** the margin each side of the whole tree, and of the line-up, in the
 *  stage's 1280: room to breathe, clear of the picture's edge (also read
 *  by makeCams: keep it above) */
const SIDE = 80;

/** where the camera stands for each framing of a tree; the mini-map's
 *  depends on what has grown, so it is fitted per state */
function makeCams(t: Tree): Cams {
  const root = t.node.root;
  const tree3 = t.bbox(t.idsOf((n) => n.level < 3));
  /* Centred on the top node, left to right, with all of `r` in frame, padX
     clear of the edges on its wider side (2026-12-02, the user's call: the
     top node sits over the middle of its fork, not of the tree, so the
     narrower side gets the extra room) */
  const rootX = root.x + root.w / 2;
  const aroundRoot = (r: Rect, padX: number, padY: number): Cam => {
    const half = Math.max(rootX - r.x, r.x + r.w - rootX);
    return fit({ x: rootX - half, y: r.y, w: 2 * half, h: r.h }, padX, padY);
  };
  /* the whole tree, SIDE clear of the frame's edges */
  const whole = aroundRoot(tree3, SIDE, 60);

  /* Down a branch: the branch's card (Exports or People) centred left to
     right (2026-12-02, the user's call), with what hangs from it (`deep`:
     its measures too) PAD clear of the frame's edges — and, sideways, the
     OTHER branch's card REACH of the way in from the side nearer the fork,
     the frame's edge cutting the rest. The notes have that branch grey out
     as the camera goes down this one (rows 102, 124), so its card and its
     connector up to the top node stay on screen, greyed, and nothing of it
     fades out (2026-12-02, the user's call). Its card is too far from a
     centred one to be whole in frame without pulling back past the whole
     tree, so the edge cuts it, as a push-in does.
     The top node stays in frame, whole, if keeping it costs little zoom;
     otherwise the frame starts below it, so it is out of frame rather than
     cut and its connector comes in from the top edge. */
  const branch = (side: Side, deep: boolean, maxK = 1.9): Cam => {
    const PAD = 36;
    const ids = t.subtreeOf(side).filter((id) => deep || t.node[id].level < 3);
    const own = t.bbox(ids);
    const top = t.node[side];
    const cx = top.x + top.w / 2;
    const other = t.node[side === "demand" ? "supply" : "demand"];
    const far = other.x < cx ? other.x + (1 - REACH) * other.w : other.x + REACH * other.w;
    const bottom = own.y + own.h;
    const padY = deep ? 40 : 110;
    /* how far either side of the branch's card the frame has to reach, in
       the tree's units */
    const halfOf = (...xs: number[]) => Math.max(...xs.map((x) => Math.abs(x - cx)));
    /* the closest zoom with the frame's half-width (640 / k) covering
       `half` PAD clear of the edge and `far` to the edge itself, and the
       height from `topY` down to the branch's foot */
    const zoom = (half: number, topY: number) =>
      Math.min((STAGE_W / 2 - PAD) / half, STAGE_W / 2 / Math.abs(far - cx), (STAGE_H - 2 * padY) / (bottom - topY), maxK);
    const centred = (k: number, topY: number): Cam => ({
      k,
      tx: STAGE_W / 2 - k * cx,
      ty: STAGE_H / 2 - (k * (topY + bottom)) / 2,
    });
    const half = halfOf(own.x, own.x + own.w);
    const withRoot = centred(zoom(Math.max(half, halfOf(root.x, root.x + root.w)), root.y), root.y);
    const without = centred(zoom(half, own.y), own.y);
    if (withRoot.k >= 0.75 * without.k) return withRoot;
    const minTop = root.y + root.h + 14;
    return viewOf(without).y >= minTop ? without : { ...without, ty: -without.k * minTop };
  };

  /* going down a branch never pushes in further than its split will: on the
     revised tree the split brings the measures in, and the camera would
     otherwise pull back as they appear */
  const supplyDeep = branch("supply", true);
  const demandDeep = branch("demand", true);

  return {
    root: fit(t.bbox(["root"]), 300, 220, 1.35),
    tree: whole,
    lineup: aroundRoot({ x: 9, y: root.y, w: STAGE_W - 18, h: LINEUP_WALL.y + LINEUP_WALL.h - root.y }, SIDE, 36),
    /* the first fork lights with the whole tree in view (2026-12-01, the
       user's call: it used to push in on the fork, which cut the right of
       the tree off) */
    topfork: whole,
    supply: branch("supply", false, supplyDeep.k),
    supplyDeep,
    demand: branch("demand", false, demandDeep.k),
    demandDeep,
  };
}

const CAMS: Record<TreeVariant, Cams> = { film: makeCams(TREES.film), revised: makeCams(TREES.revised) };

/** the framings that go in close, where the frame's edge can land on a card */
const CLOSE: CamId[] = ["supply", "supplyDeep", "demand", "demandDeep"];
/** how much of a card has to be in frame for it to be shown cut rather than not at all */
const SLIVER = 0.3;

const px = (r: Rect): CSSProperties => ({ left: r.x, top: r.y, width: r.w, height: r.h });
const cls = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

interface TreeStageProps {
  tree: Tree;
  state: StageState;
  /** where the 2 × 2's tiles rest while it is off screen: in the middle
   *  before its beat, folded into the branches after it */
  matrixRest: MatrixState;
  bindingId: string;
  onPickBinding: (id: string) => void;
}

export function TreeStage({ tree, state, matrixRest, bindingId, onPickBinding }: TreeStageProps) {
  const { nodes: NODES, node: NODE, edges: EDGES, lineup: LINEUP } = tree;
  /* the frame scales the 1280 × 720 canvas to its own width */
  const frame = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const el = frame.current;
    if (!el) return;
    const fitFrame = () => el.style.setProperty("--s", String(el.clientWidth / STAGE_W));
    fitFrame();
    const ro = new ResizeObserver(fitFrame);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const shown = (n: TreeNode) =>
    n.level === 0 ? state.root : n.level === 1 ? state.fork : n.level === 2 ? state.modules : state.measures === n.side;
  const dimmed = (n: TreeNode) =>
    state.dim === "lower" ? n.level >= 2 : state.dim !== null && n.side === state.dim;
  const lit = new Set(state.mini ? [] : state.lit);
  /* a connector lights with anything it leads to, so a measure never hangs
     lit from a grey line */
  const leadsToLit = (id: string) => lit.has(id) || NODES.some((n) => n.parent === id && lit.has(n.id));
  const onPath = new Set(state.mini ? tree.pathTo(state.mini) : []);
  /* the binding one is picked among the nodes of the branch the camera is
     down: the one that has not been greyed out */
  const open: Side | null = state.dim === "demand" ? "supply" : state.dim === "supply" ? "demand" : null;
  const pickable = (n: TreeNode) => state.binding && n.level >= 2 && n.side === open;
  const binding = state.binding && open !== null && NODE[bindingId]?.side === open ? bindingId : null;

  const cam: Cam =
    state.cam === "mini"
      ? fitInto(tree.bbox(NODES.filter(shown).map((n) => n.id)), MINI_BOX)
      : CAMS[tree.variant][state.cam];
  const matrix = state.matrix ?? matrixRest;

  /* In close, the frame's edge cuts the branch the camera is not on. A card
     that is mostly in frame stays, greyed and cut; one of which only a
     sliver would show is taken out, since a sliver reads as a mistake. */
  const away = new Set<string>();
  if (CLOSE.includes(state.cam)) {
    const v = viewOf(cam);
    NODES.forEach((n) => {
      if (!shown(n)) return;
      const w = Math.min(n.x + n.w, v.x + v.w) - Math.max(n.x, v.x);
      const h = Math.min(n.y + n.h, v.y + v.h) - Math.max(n.y, v.y);
      if (w <= 0 || h <= 0) return;
      if ((w * h) / (n.w * n.h) < SLIVER) away.add(n.id);
    });
  }

  return (
    <div
      ref={frame}
      className={cls("ft-frame", state.mini && "is-mini", state.lineup && "is-lineup")}
      data-matrix={state.matrix ?? "none"}
    >
      <div className="ft-canvas" style={{ width: STAGE_W, height: STAGE_H }}>
        {/* what the mini-map sits over in the film: the footage */}
        <div className="ft-footage" aria-hidden={!state.mini}>
          <span>[footage]</span>
        </div>
        <div className="ft-minipanel" style={px(MINI_PANEL)} aria-hidden={!state.mini}>
          <span className={cls("ft-mini-now", state.mini && `ft-${NODE[state.mini].side ?? "root"}`)}>
            <i />
            {state.mini ? NODE[state.mini].title : ""}
          </span>
        </div>

        <div
          className="ft-tree"
          style={
            {
              transform: `translate(${cam.tx.toFixed(2)}px, ${cam.ty.toFixed(2)}px) scale(${cam.k.toFixed(4)})`,
              "--ft-k": cam.k.toFixed(4),
            } as CSSProperties
          }
        >
          {/* the wall the suspects stand against */}
          <div className="ft-wall" style={px(LINEUP_WALL)} aria-hidden="true" />

          {/* The connectors, twice: every one in the first layer, and over
              it a second in which only the lit ones show (and, in the
              corner, the way to the current node). Siblings share their
              first stretch, down from the parent and along the bar, so a
              grey line drawn after a lit one would run over it. Two layers
              rather than re-ordering one: a moved element loses its fade. */}
          {["ft-edges", "ft-edges ft-edges-top"].map((layer) => (
            <svg key={layer} className={layer} width={STAGE_W} height={STAGE_H} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} aria-hidden="true">
              {EDGES.map((e) => {
                const n = NODE[e.id];
                return (
                  <path
                    key={e.id}
                    d={e.d}
                    pathLength={1}
                    className={cls(
                      "ft-edge",
                      `ft-e${e.level}`,
                      e.side && `ft-${e.side}`,
                      shown(n) && "is-shown",
                      dimmed(n) && "is-dim",
                      away.has(e.id) && "is-away",
                      (leadsToLit(e.id) || e.id === binding) && "is-lit",
                      onPath.has(e.id) && "is-onpath",
                    )}
                    style={{ "--d": `${(0.05 + e.order * 0.045).toFixed(3)}s` } as CSSProperties}
                  />
                );
              })}
            </svg>
          ))}

          {NODES.map((n) => {
            const up = LINEUP[n.id];
            const pick = pickable(n);
            return (
              <div
                key={n.id}
                className={cls(
                  "ft-node",
                  `ft-l${n.level}`,
                  n.side && `ft-${n.side}`,
                  shown(n) && "is-shown",
                  dimmed(n) && "is-dim",
                  away.has(n.id) && "is-away",
                  lit.has(n.id) && "is-lit",
                  state.focus === n.id && "is-focus",
                  onPath.has(n.id) && "is-onpath",
                  state.mini === n.id && "is-current",
                  binding === n.id && "is-binding",
                  pick && "is-pickable",
                )}
                style={
                  {
                    ...px(n),
                    "--d": `${((n.level === 0 ? 0 : n.level === 3 ? 0.2 : 0.32) + n.order * 0.055).toFixed(3)}s`,
                    ...(up && { "--sx": `${up.dx.toFixed(1)}px`, "--sy": `${LINEUP_DROP}px`, "--li": up.i }),
                  } as CSSProperties
                }
                {...(pick && {
                  role: "button",
                  tabIndex: 0,
                  "aria-pressed": binding === n.id,
                  onClick: () => onPickBinding(n.id),
                  onKeyDown: (e: KeyboardEvent) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onPickBinding(n.id);
                    }
                  },
                })}
              >
                {up && <Suspect />}
                <div className="ft-card">
                  <span className="ft-node-t">{n.title}</span>
                  {n.sub && <span className="ft-node-s">{n.sub}</span>}
                </div>
              </div>
            );
          })}

          <Matrix tree={tree} state={matrix} hidden={state.matrix === null} />
        </div>
      </div>
    </div>
  );
}

/** a suspect: a question mark standing over the leaf's card, which has
 *  dropped into the line-up. Only the mark (2026-11-30, the user's call:
 *  "just keep the question marks instead of the person silhouettes"). */
function Suspect() {
  return (
    <span className="ft-suspect" aria-hidden="true">
      ?
    </span>
  );
}

/* ---------- the 2 × 2 ---------- */

function Matrix({ tree, state, hidden }: { tree: Tree; state: MatrixState; hidden: boolean }) {
  const m = tree.matrixFull;
  const ax = { x: m.x - 22, y: m.y + m.h + 22 };
  return (
    <div className={cls("ft-mx", hidden && "is-hidden")} data-state={state} aria-hidden={hidden}>
      {/* x = wage growth vs peers, y = population growth (row 92) */}
      <svg className="ft-mx-axes" width={STAGE_W} height={STAGE_H} viewBox={`0 0 ${STAGE_W} ${STAGE_H}`} aria-hidden="true">
        <path d={`M${ax.x},${ax.y}V${m.y + 6}m-5,8l5,-8l5,8`} />
        <path d={`M${ax.x},${ax.y}H${m.x + m.w - 6}m-8,-5l8,5l-8,5`} />
        <text x={m.x + m.w / 2} y={ax.y + 24} textAnchor="middle">
          Wage growth vs peers
        </text>
        <text transform={`translate(${ax.x - 12},${m.y + m.h / 2}) rotate(-90)`} textAnchor="middle">
          Population growth
        </text>
      </svg>
      {QUADRANTS.map((q, i) => (
        <div
          key={q.id}
          className={cls("ft-q", `ft-${q.side}`)}
          style={{ ...px(tree.quadrantRect(q, state)), "--qi": i } as CSSProperties}
        >
          <span className="ft-q-num">{q.id}</span>
          <span className="ft-q-label">{q.label}</span>
          <span className="ft-q-read">
            Population {q.pop > 0 ? "↑" : "↓"} · Wages {q.wage > 0 ? "↑" : "↓"}
          </span>
          <LaborInset q={q} />
        </div>
      ))}
    </div>
  );
}

/** the quadrant's labor market in miniature: demand falling, supply rising,
 *  the curve that moved drawn again, dashed, and the new meeting point.
 *  Colours are the series' fixed ones (VISUAL SYSTEM sheet). */
function LaborInset({ q }: { q: Quadrant }) {
  const dx = 20 * q.shift;
  const demand = "M24,20L104,80";
  const supply = "M24,80L104,20";
  const moved = q.curve === "demand" ? demand : supply;
  /* the two lines cross at (64, 50); sliding one by dx moves the crossing
     half as far along the other */
  const nx = 64 + dx / 2;
  const ny = 50 + (q.curve === "demand" ? -1 : 1) * (dx / 2) * 0.75;
  return (
    <svg className="ft-q-inset" viewBox="0 0 128 100" aria-hidden="true">
      <path className="ft-in-axis" d="M14,8V90H118" />
      <path className="ft-in-demand" d={demand} />
      <path className="ft-in-supply" d={supply} />
      <path className={`ft-in-${q.curve} is-moved`} d={moved} transform={`translate(${dx},0)`} />
      <circle className="ft-in-was" cx="64" cy="50" r="3.5" />
      <circle className="ft-in-now" cx={nx} cy={ny} r="4.5" />
    </svg>
  );
}
