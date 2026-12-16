import { Iso, Px, col, mix, sprite, type Col, type Paint, type Sprite } from "./px";

/* What the pixel drawings are painted with: their colours, the small
   bitmaps they share (a person, a tree, a coin), and the buildings that
   stand on an isometric ground (./px.ts, Iso), each painted face by face
   from a rule: a tower's windows, a house's door, a pitched roof.

   The colours are the site's (the teal and the greys do the telling, the
   coral is the one accent), with what a picture of land needs beside
   them: greens, a water, straw, wood. They are written out here because a
   canvas takes colours, not the stylesheet's names. Nothing casts a
   shadow, and a person is a flat figure in one colour, as in the
   glossary's other drawings. Lit from the left: a face that looks left is
   the lighter. */

export const P = {
  ink: col("#1a2226"),
  deep: col("#183c43"),
  teal: col("#255862"),
  mid: col("#467e89"),
  soft: col("#a9c2c7"),
  tint: col("#eef3f4"),
  tintDeep: col("#e0e8e9"),
  white: col("#ffffff"),
  paper: col("#f9fafb"),
  slate: col("#526066"),
  edge: col("#7f8f95"),
  mark: col("#c3ccce"),
  track: col("#e2e7e8"),
  orange: col("#e76565"),
  orangeDeep: col("#b94a4a"),
  orangePale: col("#f3b4ad"),
  brown: col("#7d4e00"),
  wood: col("#a8834f"),
  woodPale: col("#cfb287"),
  straw: col("#ecdca6"),
  strawDeep: col("#d9c482"),
  gold: col("#e6bc55"),
  goldDeep: col("#b98b2c"),
  lamp: col("#ffe9a8"),
  grass: col("#c3e2d2"),
  grassDeep: col("#abd5c0"),
  grassPale: col("#d7ebe1"),
  dry: col("#e6ebe8"),
  dryDeep: col("#d6dedb"),
  leaf: col("#5fa88f"),
  leafDeep: col("#3f8a72"),
  leafPale: col("#8cc7ae"),
  water: col("#a4ccd6"),
  waterDeep: col("#84b3c0"),
  waterPale: col("#cde6eb"),
  road: col("#f6f8f8"),
  kerb: col("#9fb0b5"),
  wall: col("#f4f7f7"),
  wallShade: col("#d2dcdf"),
  wallDeep: col("#b2c1c5"),
  roof: col("#5d747b"),
  roofDeep: col("#465a61"),
  roofPale: col("#8097a0"),
  glass: col("#b3dbe4"),
  glassDeep: col("#86bccb"),
  blue: col("#5b8fb9"),
} as const;

/** a thing that is not there: its own shape in two pale greys */
export const ghost = (c: Col): Col => (c === P.ink || c === P.deep || c === P.teal || c === P.roofDeep || c === P.slate ? P.mark : P.track);

/* ---------- small bitmaps ---------- */

const LEAF = { l: P.leafPale, L: P.leaf, D: P.leafDeep, t: P.wood };
export const TREES: readonly Sprite[] = [
  sprite(["..L..", ".lLD.", ".lLD.", "lLLDD", "lLLDD", ".LDD.", "..t..", "..t.."], LEAF),
  sprite([".lL..", "lLLD.", "lLLDD", "LLLDD", ".LDD.", "..t..", "..t.."], LEAF),
  sprite([".L.", "lLD", "lLD", "LDD", ".t."], LEAF),
];

/** a person on the way somewhere, in two steps: one colour, as the glossary's figures are */
export const walker = (c: Col): readonly [Sprite, Sprite] => [sprite([".#.", "###", "###", ".#.", "#.#"], { "#": c }), sprite([".#.", "###", "###", ".#.", ".#."], { "#": c })];
/** a head over shoulders, the glossary's own figure at four pixels: filled, or an outline for the one who is not counted */
export const HEAD = sprite([".#.", ".#.", "###", "###"], { "#": P.teal });
export const HEAD_OFF = sprite([".#.", ".#.", "###", "#.#"], { "#": P.mark });

export const COIN = sprite([".gg.", "gGGg", "gGGd", ".dd."], { g: P.gold, G: P.lamp, d: P.goldDeep });

/** the nine things the letters toy spells (../letters.tsx, WORDS), thirteen pixels square */
const INK = { k: P.ink, d: P.slate, e: P.edge, M: P.mark, w: P.white, s: P.soft, m: P.mid, t: P.teal, g: P.gold, G: P.goldDeep, y: P.lamp, l: P.leafPale, L: P.leaf, o: P.orange, O: P.orangeDeep, p: P.orangePale, n: P.wood, N: P.brown, c: P.woodPale, b: P.glass, B: P.glassDeep };
export const THINGS: Record<string, Sprite> = {
  corn: sprite(["..........gG.", ".........gyGG", "........gygyG", ".......gygygG", "......gygygG.", ".....gygygG..", "..l.gygygG...", ".lLlgygyG....", ".lLLgygG.....", "lLLLLgG......", "lLLLL........", ".LLL.........", "..L.........."], INK),
  soap: sprite([".............", "....s........", "...s.s..ss...", "....s..s..s..", ".......s..s..", "........ss...", ".ppppppppppp.", "pwwpppppppppo", "pwppppppppppo", "ppppppppppppo", "ppppppppppooo", ".ooooooooooo.", "..OOOOOOOOO.."], INK),
  fork: sprite(["....e.e.e....", "....e.e.e....", "....e.e.e....", "....e.e.e....", "....eMeMe....", "....eeeee....", ".....eee.....", "......e......", "......d......", "......d......", "......d......", "......d......", "......d......"], INK),
  lamp: sprite([".....ggg.....", "....gyyyg....", "...gyyyyyg...", "..gyyyyyyyg..", ".gGGGGGGGGGg.", "......d......", "......d......", "......d......", "......d......", "......d......", "....ddddd....", "...ddddddd...", "............."], INK),
  robot: sprite(["......o......", "......d......", "...eeeeeee...", "...ebeeebe...", "...eeeeeee...", "...eMMMMMe...", "....ddddd....", "..ttttttttt..", ".dttyttttttd.", ".dtttttttttd.", "..ttttttttt..", "...dd...dd...", "..ddd...ddd.."], INK),
  clock: sprite(["....ttttt....", "..ttwwwwwtt..", ".ttwwwkwwwtt.", ".twwwwkwwwwt.", "twwwwwkwwwwwt", "twwwwwkwwwwwt", "twwwwwkkkkwwt", "twwwwwwwwwwwt", "twwwwwwwwwwwt", ".twwwwwwwwwt.", ".ttwwwwwwwtt.", "..ttwwwwwtt..", "....ttttt...."], INK),
  camera: sprite([".............", "..ddd........", ".ddddddddddd.", "ddddddmmmdddd", "dyddmmbbbmmdd", "ddddmbbwbbmdd", "ddddmbbbbbmdd", "ddddmmbbbmmdd", "ddddddmmmdddd", ".ddddddddddd.", "............."], INK),
  toaster: sprite(["...nn...nn...", "..nccn.nccn..", "..nccn.nccn..", ".MMMMMMMMMMM.", "MwwwwwwwwwwwM", "MwwwwwwwwwkwM", "MwwwwwwwwwkwM", "MwwwwwwwwwwwM", "MwwwwwwwwwwwM", "MMMMMMMMMMMMM", ".d.........d."], INK),
  forklift: sprite([".e...........", ".e....ttttt..", ".e....tbbbt..", ".e....tbbbt..", ".e....t...t..", ".e.ooooooooo.", ".e.ooooooooo.", ".eeooooooooo.", ".e.oddooddoo.", "eee.dkd..dkd.", "eee..d....d.."], INK),
};

/* ---------- buildings on an isometric ground ---------- */

/** a wall with a grid of windows: `glass` every few pixels across, a floor's line every `floor` pixels up */
const windows =
  (wall: Col, glass: Col, floor = 4, bay = 3): Paint =>
  (a, z, w, h) =>
    a === 0 || a >= w - 1 || z < 2 || z >= h - 1 || z % floor === 1 || a % bay === 0 ? wall : glass;

export interface Tower {
  /** the middle of its foot on the ground, how wide it is there, and how tall in pixels */
  u: number;
  v: number;
  s: number;
  h: number;
  /** what stands on its roof: nothing, a plant room, a mast */
  cap?: 0 | 1 | 2;
  /** a wall of glass, or a white wall with windows */
  glass?: boolean;
}
/** an office tower or a block of flats */
export function tower(px: Px, iso: Iso, t: Tower) {
  const r = t.s / 2;
  const [l, rt] = t.glass ? [windows(P.wall, P.glass, 4, 3), windows(P.wallShade, P.glassDeep, 4, 3)] : [windows(P.wall, P.glassDeep, 5, 4), windows(P.wallShade, mix(P.glassDeep, P.roof, 0.35), 5, 4)];
  /* a darker foot: the street's floor */
  const foot =
    (p: Paint, c: Col): Paint =>
    (a, z, w, h) =>
      z < 2 ? c : typeof p === "number" ? p : p(a, z, w, h);
  iso.box(px, t.u - r, t.v - r, t.u + r, t.v + r, t.h, { left: foot(l, P.wallDeep), right: foot(rt, P.edge), top: P.roof, rim: P.roofPale });
  const [x, y] = iso.at(t.u, t.v, t.h);
  if (t.cap === 1) iso.box(px, t.u - r / 2.6, t.v - r / 2.6, t.u + r / 2.6, t.v + r / 2.6, 3, { left: P.wall, right: P.wallShade, top: P.roofPale }, t.h);
  if (t.cap === 2) {
    px.rect(x, y - 7, 1, 7, P.slate);
    px.set(x, y - 8, P.orange);
  }
}

export interface House {
  u: number;
  v: number;
  /** how far it reaches along u and along v */
  w: number;
  d: number;
  /** which way its ridge runs */
  along?: "u" | "v";
  /** its roof's colour: slate, or the accent */
  red?: boolean;
  /** its walls' height in pixels */
  h?: number;
}
/** a house with a pitched roof, a door and a window */
export function house(px: Px, iso: Iso, o: House) {
  const h = o.h ?? 4;
  const along = o.along ?? "u";
  const [u0, v0, u1, v1] = [o.u - o.w / 2, o.v - o.d / 2, o.u + o.w / 2, o.v + o.d / 2];
  const door: Paint = (a, z, w) => (a === (w >> 1) && z < 3 ? P.roofDeep : z === 2 && (a === 1 || a === w - 2) && w > 5 ? P.glassDeep : P.wall);
  const side: Paint = (a, z, w) => (z === 2 && a === w >> 1 ? P.glassDeep : P.wallShade);
  iso.box(px, u0, v0, u1, v1, h, { left: along === "u" ? door : P.wall, right: along === "u" ? side : (a, z, w) => (a === (w >> 1) && z < 3 ? P.roofDeep : P.wallShade) });
  const span = Math.round((along === "u" ? o.d : o.w) * iso.tw);
  const [slope, far] = o.red ? [P.orange, P.orangeDeep] : [P.roofPale, P.roofDeep];
  iso.roof(px, u0, v0, u1, v1, h, Math.max(2, Math.round(span * 0.45)), along, {
    slope: along === "u" ? slope : mix(slope, far, 0.55),
    far,
    gable: along === "u" ? P.wallShade : P.wall,
  });
}

/** a low building with a flat roof: a shop, a shed, a works */
export function block(px: Px, iso: Iso, u0: number, v0: number, u1: number, v1: number, h: number, look: { wall?: Col; shade?: Col; top?: Col; rim?: Col; left?: Paint; right?: Paint } = {}) {
  const wall = look.wall ?? P.wall;
  const shade = look.shade ?? P.wallShade;
  iso.box(px, u0, v0, u1, v1, h, { left: look.left ?? windows(wall, P.glassDeep, 5, 4), right: look.right ?? windows(shade, mix(P.glassDeep, P.roof, 0.35), 5, 4), top: look.top ?? P.roof, rim: look.rim ?? P.roofPale });
}

/** a tree standing on a point of the ground; `kind` picks its shape */
export function tree(px: Px, iso: Iso, u: number, v: number, kind = 0) {
  const [x, y] = iso.at(u, v);
  px.stand(TREES[kind % TREES.length], x, y);
}

/** a number that is always the same for the same two: where a tree stands, which pixel of grass is darker */
export const hash = (a: number, b: number) => {
  const n = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/* ---------- lines over a ground ---------- */

export type Pt = readonly [number, number];
/** how far a point is from a run of straight stretches */
export function distTo(run: readonly Pt[], u: number, v: number) {
  let best = Infinity;
  for (let i = 0; i < run.length - 1; i++) {
    const [ax, ay] = run[i];
    const [bx, by] = run[i + 1];
    const len = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / len));
    best = Math.min(best, Math.hypot(u - ax - t * (bx - ax), v - ay - t * (by - ay)));
  }
  return best;
}
/** is a point inside a shape given by its corners */
export function inside(shape: readonly Pt[], u: number, v: number) {
  let hit = false;
  shape.forEach(([ax, ay], i) => {
    const [bx, by] = shape[(i + 1) % shape.length];
    if (ay > v !== by > v && u < ax + ((v - ay) / (by - ay)) * (bx - ax)) hit = !hit;
  });
  return hit;
}
/** the point a share of the way along such a run (0 its start, 1 its end) */
export function along(run: readonly Pt[], share: number): Pt {
  const lens = run.slice(0, -1).map(([ax, ay], i) => Math.hypot(run[i + 1][0] - ax, run[i + 1][1] - ay));
  let left = Math.max(0, Math.min(1, share)) * lens.reduce((s, n) => s + n, 0);
  for (let i = 0; i < lens.length; i++) {
    if (left <= lens[i] || i === lens.length - 1) {
      const t = lens[i] ? left / lens[i] : 0;
      return [run[i][0] + (run[i + 1][0] - run[i][0]) * t, run[i][1] + (run[i + 1][1] - run[i][1]) * t];
    }
    left -= lens[i];
  }
  return run[run.length - 1];
}
