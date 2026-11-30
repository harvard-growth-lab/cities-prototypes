/* The decision tree the film draws (Videos 4, 5 and 6), in two structures.

   "film" (the default) is the tree exactly as the film notes describe it
   (filmnotes.xlsx: the DECISION TREE rows of the first sheet and the
   VISUAL SYSTEM sheet's "Decision tree" entry):

     Growth question
     ├─ Exports (labor demand) ── External shocks, Production inputs,
     │                            Coordination failures
     └─ People (labor supply)  ── Housing, Transport, Education, Security,
                                  Amenities

   "revised" is the live tool's Diagnosis hub (cities.taimur.sh › a place ›
   4 Diagnosis; cities-tool's DiagnosisHub.tsx), read for Boston on
   2026-11-30:

     Growth question
     ├─ Exports (labor demand)
     │    ├─ The place against its metro
     │    ├─ The metro's industries
     │    ├─ Complexity
     │    ├─ Firm creation
     │    ├─ Innovation ── Publications, Patents
     │    └─ Input intensity ── Water, Electricity
     └─ People (labor supply)
          ├─ Housing
          └─ Amenities ── Crime, Education, Climate, Urban vitality, Job access

   On the revised tree three names stay the film's, as the notes quote them
   for the screen: the top node ("Growth question"; the tool words it as the
   question carried there as its second line) and the two branches ("Exports
   (labor demand)", "People (labor supply)"; the tool says "Labor demand",
   "Labor supply"). Every node below is named as the tool names it.

   Each tree is laid out once, in the stage's own 1280 × 720 coordinates;
   the camera (fit / fitInto below) does the rest. */

export type TreeVariant = "film" | "revised";
export type Side = "demand" | "supply";
export type Level = 0 | 1 | 2 | 3;

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TreeNode extends Rect {
  id: string;
  parent: string | null;
  level: Level;
  side: Side | null;
  title: string;
  /** the top node's second line */
  sub?: string;
  /** its place among its siblings: the stagger of the grow */
  order: number;
}

export interface Edge {
  /** the child's id: an edge is its child's */
  id: string;
  level: Level;
  side: Side | null;
  d: string;
  order: number;
}

export const STAGE_W = 1280;
export const STAGE_H = 720;

const BRANCH = { w: 256, h: 62, y: 236 };
const MOD = { w: 138, h: 70, y: 392, gap: 12 };
const MEAS = { w: 116, h: 36, gap: 8, inset: 22, drop: 18 };
/* the two groups of second-level nodes, and the air between them */
const GROUP_X = 29;
const GROUP_GAP = 46;

interface ModuleSpec {
  id: string;
  title: string;
  measures?: [id: string, title: string][];
}
interface TreeSpec {
  root: { w: number; h: number; y: number; sub?: string };
  modules: Record<Side, ModuleSpec[]>;
}

const SPECS: Record<TreeVariant, TreeSpec> = {
  film: {
    root: { w: 300, h: 76, y: 70 },
    modules: {
      demand: [
        { id: "external", title: "External shocks" },
        { id: "inputs", title: "Production inputs" },
        { id: "coordination", title: "Coordination failures" },
      ],
      supply: [
        { id: "housing", title: "Housing" },
        { id: "transport", title: "Transport" },
        { id: "education", title: "Education" },
        { id: "security", title: "Security" },
        { id: "amenities", title: "Amenities" },
      ],
    },
  },
  revised: {
    root: { w: 348, h: 96, y: 60, sub: "Is growth constrained by labor demand or labor supply?" },
    modules: {
      demand: [
        { id: "place", title: "The place against its metro" },
        { id: "metro", title: "The metro’s industries" },
        { id: "complexity", title: "Complexity" },
        { id: "firms", title: "Firm creation" },
        {
          id: "innovation",
          title: "Innovation",
          measures: [
            ["publications", "Publications"],
            ["patents", "Patents"],
          ],
        },
        {
          id: "inputs",
          title: "Input intensity",
          measures: [
            ["water", "Water"],
            ["electricity", "Electricity"],
          ],
        },
      ],
      supply: [
        { id: "housing", title: "Housing" },
        {
          id: "amenity",
          title: "Amenities",
          measures: [
            ["crime", "Crime"],
            ["education", "Education"],
            ["climate", "Climate"],
            ["vitality", "Urban vitality"],
            ["access", "Job access"],
          ],
        },
      ],
    },
  },
};

const BRANCH_TITLE: Record<Side, string> = {
  demand: "Exports (labor demand)",
  supply: "People (labor supply)",
};
const SIDES: Side[] = ["demand", "supply"];

/* ---------- the 2 × 2 (Video 4, 3:51) ---------- */

export interface Quadrant {
  id: "I" | "II" | "III" | "IV";
  /** the label the notes give it (rows 93–96) */
  label: string;
  pop: 1 | -1;
  wage: 1 | -1;
  /** which curve of the inset's labor market moves, and which way */
  curve: Side;
  shift: 1 | -1;
  /** the branch it folds into */
  side: Side;
  col: 0 | 1;
  row: 0 | 1;
}

/* x = wage growth vs peers, y = population growth (row 92), so the script's
   numbering runs: I both up (top right), II people up and pay down (top
   left), III people down and pay up (bottom right), IV both down (bottom
   left). The export shocks (I, IV) are the demand branch's; the other two
   the supply branch's. */
export const QUADRANTS: Quadrant[] = [
  { id: "II", label: "Positive supply shock", pop: 1, wage: -1, curve: "supply", shift: 1, side: "supply", col: 0, row: 0 },
  { id: "I", label: "Positive export shock", pop: 1, wage: 1, curve: "demand", shift: 1, side: "demand", col: 1, row: 0 },
  { id: "IV", label: "Negative export shock", pop: -1, wage: -1, curve: "demand", shift: -1, side: "demand", col: 0, row: 1 },
  { id: "III", label: "Quality-of-life problem", pop: -1, wage: 1, curve: "supply", shift: -1, side: "supply", col: 1, row: 1 },
];

export type MatrixState = "full" | "sorted" | "dealt";

const FULL = { w: 310, h: 240, gap: 12 };
const SORTED = { w: 204, h: 108, gap: 8 };
const PIP = { w: 40, h: 30, gap: 4 };

/* ---------- connectors ---------- */

const R = 9;
/** down from the parent, across on a bus, down into the child: an elbow with
 *  its two corners rounded */
function elbow(x1: number, y1: number, x2: number, y2: number): string {
  const my = (y1 + y2) / 2;
  if (Math.abs(x2 - x1) < 1) return `M${x1},${y1}V${y2}`;
  const s = x2 > x1 ? 1 : -1;
  const r = Math.min(R, Math.abs(x2 - x1) / 2, (y2 - y1) / 4);
  return (
    `M${x1},${y1}V${my - r}Q${x1},${my} ${x1 + s * r},${my}` +
    `H${x2 - s * r}Q${x2},${my} ${x2},${my + r}V${y2}`
  );
}
/** a measure hangs off a trunk that drops from its module's left */
function hook(x1: number, y1: number, x2: number, y2: number): string {
  const r = Math.min(R, x2 - x1, y2 - y1);
  return `M${x1},${y1}V${y2 - r}Q${x1},${y2} ${x1 + r},${y2}H${x2}`;
}

/* ---------- the camera ---------- */

export interface Cam {
  k: number;
  tx: number;
  ty: number;
}

/** the transform that puts `r` in the middle of `box`, as large as it goes
 *  (never past `maxK`) */
export function fitInto(r: Rect, box: Rect, maxK = Infinity): Cam {
  const k = Math.min(box.w / r.w, box.h / r.h, maxK);
  const tx = box.x + box.w / 2 - k * (r.x + r.w / 2);
  const ty = box.y + box.h / 2 - k * (r.y + r.h / 2);
  return { k, tx, ty };
}

/** …in the middle of the stage, `padX` / `padY` clear of its edges */
export const fit = (r: Rect, padX: number, padY: number, maxK = Infinity): Cam =>
  fitInto(r, { x: padX, y: padY, w: STAGE_W - 2 * padX, h: STAGE_H - 2 * padY }, maxK);

/** what a camera shows, in the tree's coordinates */
export const viewOf = (cam: Cam): Rect => ({
  x: -cam.tx / cam.k,
  y: -cam.ty / cam.k,
  w: STAGE_W / cam.k,
  h: STAGE_H / cam.k,
});

/* ---------- the line-up (Video 4, 0:17) ---------- */

/** how far each leaf's card drops to stand in the line-up, a question mark
 *  over it */
export const LINEUP_DROP = 112;
/** the wall behind the suspects, in stage coordinates */
export const LINEUP_WALL: Rect = { x: 9, y: MOD.y - 6, w: STAGE_W - 18, h: LINEUP_DROP + MOD.h + 26 };

/* ---------- the corner mini-map ---------- */

/** the card in the stage's bottom-right corner… */
export const MINI_PANEL: Rect = { x: 884, y: 420, w: 372, h: 276 };
/** …and the room inside it the tree is fitted to (the current node's name
 *  takes the strip below) */
export const MINI_BOX: Rect = { x: MINI_PANEL.x + 16, y: MINI_PANEL.y + 16, w: MINI_PANEL.w - 32, h: 196 };

/* ---------- a tree ---------- */

export interface Tree {
  variant: TreeVariant;
  nodes: TreeNode[];
  node: Record<string, TreeNode>;
  edges: Edge[];
  idsOf(pred: (n: TreeNode) => boolean): string[];
  /** a branch with everything under it */
  subtreeOf(side: Side): string[];
  measuresOf(side: Side): string[];
  /** root → … → id, both ends included */
  pathTo(id: string): string[];
  bbox(ids: string[]): Rect;
  /** where each second-level card moves sideways to, so the suspects stand
   *  evenly spaced, and its place in the row */
  lineup: Record<string, { dx: number; i: number }>;
  /** where a quadrant's tile sits in each state: the full matrix in the
   *  middle of the view; a small one under the top node, its tiles in their
   *  branch's colour; and a pip above its branch's outer corner */
  quadrantRect(q: Quadrant, state: MatrixState): Rect;
  /** the full matrix's outline, for its axes */
  matrixFull: Rect;
}

function makeTree(variant: TreeVariant): Tree {
  const spec = SPECS[variant];
  const nodes: TreeNode[] = [];
  const centre: Record<Side, number> = { demand: 0, supply: 0 };
  let x0 = GROUP_X;
  SIDES.forEach((side) => {
    const mods = spec.modules[side];
    const span = mods.length * MOD.w + (mods.length - 1) * MOD.gap;
    centre[side] = x0 + span / 2;
    mods.forEach((m, i) => {
      const x = x0 + i * (MOD.w + MOD.gap);
      nodes.push({ id: m.id, parent: side, level: 2, side, title: m.title, x, y: MOD.y, w: MOD.w, h: MOD.h, order: i });
      (m.measures ?? []).forEach(([id, title], j) => {
        nodes.push({
          id,
          parent: m.id,
          level: 3,
          side,
          title,
          x: x + MEAS.inset,
          y: MOD.y + MOD.h + MEAS.drop + j * (MEAS.h + MEAS.gap),
          w: MEAS.w,
          h: MEAS.h,
          order: j,
        });
      });
    });
    x0 += span + GROUP_GAP;
  });
  SIDES.forEach((side, i) => {
    nodes.push({
      id: side,
      parent: "root",
      level: 1,
      side,
      title: BRANCH_TITLE[side],
      x: centre[side] - BRANCH.w / 2,
      y: BRANCH.y,
      w: BRANCH.w,
      h: BRANCH.h,
      order: i,
    });
  });
  /* the top node sits over the middle of its fork, so the first branch is
     symmetrical: Exports and People the same distance from it, whichever
     has more under it (2026-11-30, the user's call; until then the node
     sat in the middle of the stage and the wider branch's card was the
     nearer one) */
  const rootX = (centre.demand + centre.supply) / 2;
  nodes.push({
    id: "root",
    parent: null,
    level: 0,
    side: null,
    title: "Growth question",
    sub: spec.root.sub,
    x: rootX - spec.root.w / 2,
    y: spec.root.y,
    w: spec.root.w,
    h: spec.root.h,
    order: 0,
  });
  nodes.sort((a, b) => a.level - b.level || a.x - b.x || a.y - b.y);

  const node: Record<string, TreeNode> = Object.fromEntries(nodes.map((n) => [n.id, n]));
  const idsOf = (pred: (n: TreeNode) => boolean) => nodes.filter(pred).map((n) => n.id);
  const bbox = (ids: string[]): Rect => {
    let xa = Infinity;
    let ya = Infinity;
    let xb = -Infinity;
    let yb = -Infinity;
    ids.forEach((id) => {
      const n = node[id];
      xa = Math.min(xa, n.x);
      ya = Math.min(ya, n.y);
      xb = Math.max(xb, n.x + n.w);
      yb = Math.max(yb, n.y + n.h);
    });
    return { x: xa, y: ya, w: xb - xa, h: yb - ya };
  };

  const edges: Edge[] = nodes
    .filter((n) => n.parent)
    .map((n) => {
      const p = node[n.parent!];
      const d =
        n.level === 3
          ? hook(p.x + 10, p.y + p.h, n.x, n.y + n.h / 2)
          : elbow(p.x + p.w / 2, p.y + p.h, n.x + n.w / 2, n.y);
      return { id: n.id, level: n.level, side: n.side, d, order: n.order };
    });

  const mods = nodes.filter((n) => n.level === 2).sort((a, b) => a.x - b.x);
  const step = (mods[mods.length - 1].x - mods[0].x) / (mods.length - 1);
  const lineup = Object.fromEntries(mods.map((m, i) => [m.id, { dx: mods[0].x + i * step - m.x, i }]));

  const tree3 = bbox(idsOf((n) => n.level < 3));
  const quadrantRect = (q: Quadrant, state: MatrixState): Rect => {
    if (state === "full") {
      const xa = tree3.x + tree3.w / 2 - (2 * FULL.w + FULL.gap) / 2;
      const ya = tree3.y + tree3.h / 2 - (2 * FULL.h + FULL.gap) / 2;
      return { x: xa + q.col * (FULL.w + FULL.gap), y: ya + q.row * (FULL.h + FULL.gap), w: FULL.w, h: FULL.h };
    }
    if (state === "sorted") {
      const root = node.root;
      const xa = root.x + root.w / 2 - (2 * SORTED.w + SORTED.gap) / 2;
      const ya = MOD.y - 4;
      return { x: xa + q.col * (SORTED.w + SORTED.gap), y: ya + q.row * (SORTED.h + SORTED.gap), w: SORTED.w, h: SORTED.h };
    }
    const b = node[q.side];
    /* the upper quadrant of each pair lands on the outside */
    const upper = q.row === 0;
    const x =
      q.side === "demand"
        ? b.x + (upper ? 0 : PIP.w + PIP.gap)
        : b.x + b.w - PIP.w - (upper ? 0 : PIP.w + PIP.gap);
    return { x, y: b.y - PIP.h - 8, w: PIP.w, h: PIP.h };
  };
  const first = quadrantRect(QUADRANTS[0], "full");

  return {
    variant,
    nodes,
    node,
    edges,
    idsOf,
    subtreeOf: (side) => idsOf((n) => n.side === side),
    measuresOf: (side) => idsOf((n) => n.level === 3 && n.side === side),
    pathTo: (id) => {
      const out: string[] = [];
      for (let n: TreeNode | undefined = node[id]; n; n = n.parent ? node[n.parent] : undefined) out.unshift(n.id);
      return out;
    },
    bbox,
    lineup,
    quadrantRect,
    matrixFull: { x: first.x, y: first.y, w: 2 * FULL.w + FULL.gap, h: 2 * FULL.h + FULL.gap },
  };
}

export const TREES: Record<TreeVariant, Tree> = { film: makeTree("film"), revised: makeTree("revised") };
