import { Iso, PAPER, Px, col, mix, sprite, type Col, type Paint, type Sprite } from "./px";

/* A made-up city, grown from a few numbers and painted building by
   building (2026-12-14, the user's call after the first pixel drawings:
   "more granular, like examples of isometric cities ... as an idea for the
   density i'm looking for"; her example was a whole city drawn as an
   isometric map, every block of it).

   No real place and no data: a city here is a SPEC (how large the ground
   is, where its centres are and how strong, a river, the roads between
   places) and everything else follows from it by rule, the same every
   time:

   - how built-up a point is falls off from each centre (`reach`);
   - a grid of streets is laid where the ground is built-up at all, and
     each block between them takes its kind from how built-up it is:
     towers on podiums at the centre, then blocks of flats and offices,
     then rows of low buildings, then houses on lawns; here and there a
     park. Past the last street it is country: pasture, ploughed fields,
     woods, a farm;
   - a block is cut into lots and each lot is built on: what it is made
     of, how tall, what stands on its roof are drawn by lot from short
     lists, so no two blocks are alike and the whole is one city.

   The ground is kept as a small map from above (`land`, four cells to a
   step), which the painter reads pixel by pixel; the buildings, trees and
   cars are lists. paintCity() puts a city, or a part of one, on an
   isometric ground (./px.ts). The colours are a city's own (walls, brick,
   glass, grass, water), kept quiet; the site's colours are for what is
   written over it. Nothing casts a shadow. */

export type Pt = readonly [number, number];

/** a number from 0 to 1 that is always the same for the same three */
export const hash = (a: number, b: number, c = 0) => {
  const n = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const pick = <T,>(list: readonly T[], r: number): T => list[Math.min(list.length - 1, Math.floor(r * list.length))];

/* ---------- colours ---------- */

const DARK = col("#27323a");
const LIGHT = col("#ffffff");
const K = {
  grass: col("#bdd0a8"),
  grassDeep: col("#b1c69c"),
  grassPale: col("#c8d8b4"),
  meadow: col("#ccdab6"),
  wood: col("#8fae7f"),
  water: col("#80b1c7"),
  waterDeep: col("#6fa2ba"),
  waterPale: col("#a6cddc"),
  road: col("#8e9499"),
  roadLine: col("#dcdacd"),
  walk: col("#cdd0cf"),
  lot: col("#c2c0b8"),
  plaza: col("#d8d2c2"),
  parking: col("#a0a6aa"),
  lawn: col("#bcd3a2"),
  park: col("#a9c790"),
  path: col("#dbcfa8"),
  sport: col("#8dbf73"),
  quay: col("#c8c6be"),
  earth: col("#b9a281"),
  earthDeep: col("#9c8566"),
};
/** ploughed and planted fields: two tones each, for the furrows */
const FIELDS: readonly (readonly [Col, Col])[] = [
  [col("#e8e0b8"), col("#ded5a8")],
  [col("#d2dcaa"), col("#c5d19c")],
  [col("#d8c9a9"), col("#ccbc9b")],
  [col("#e4e5c2"), col("#d9dbb4")],
];
const WALLS = ["#efe6d0", "#e3d3b3", "#d7c19c", "#c97f61", "#ad644b", "#d9976f", "#bfc2c2", "#8d9498", "#f3f1ea", "#abb8c3"].map(col);
/** glass, lit and unlit */
const GLASS: readonly (readonly [Col, Col])[] = [
  [col("#93c9ce"), col("#62a8b1")],
  [col("#a0c1e1"), col("#729dc7")],
  [col("#84b8ab"), col("#59978c")],
  [col("#63899a"), col("#43697a")],
];
const FLAT = ["#bbb7ac", "#aba79d", "#cbc7bc", "#939696", "#7a7f83"].map(col);
const PITCH = ["#8c5e47", "#60676d", "#b3553f", "#70808f", "#7b6b59", "#9a6a52"].map(col);
/* a works' sheds: brick and sheet walls under painted roofs, as full in colour as the houses round them (they
   were near white, and a place of sheds read as one faded out) */
const SHED_WALLS = ["#c97f61", "#d7c19c", "#bfc2c2", "#abb8c3"].map(col);
const SHED_ROOFS = ["#7f9bb0", "#b5876b", "#9aa3a8", "#86a08f"].map(col);
const HOME = ["#f3f0e7", "#efe6d0", "#eadcc0", "#e0e7eb", "#f1e1c9"].map(col);
const CARS = ["#e9e6df", "#c24b3e", "#3f6f9a", "#2f3a42", "#d9b24a", "#8d9498", "#f4f4f0"].map(col);
const LEAVES = [
  { l: col("#86b86c"), L: col("#5e9850"), D: col("#447a40"), t: col("#7a6248") },
  { l: col("#93bd6e"), L: col("#6fa353"), D: col("#52873f"), t: col("#7a6248") },
  { l: col("#78ad73"), L: col("#4f8d55"), D: col("#3b7246"), t: col("#7a6248") },
];
const shade = (c: Col, t = 0.24) => mix(c, DARK, t);
const lift = (c: Col, t = 0.14) => mix(c, LIGHT, t);

/** trees by size, smallest first, each in the three greens */
const TREE_ROWS = [
  [".L.", "lLD", ".D."],
  [".lL.", "lLLD", "LLDD", ".DD."],
  ["..L..", ".lLD.", "lLLDD", "LLLDD", ".LDD.", "..t.."],
  ["..lL...", ".lLLD..", "lLLLDD.", "lLLLDDD", "LLLDDD.", ".LDDD..", "...t..."],
  ["...lL....", "..lLLD...", ".lLLLLDD.", "lLLLLDDD.", "lLLLLDDDD", "LLLLDDDD.", ".LLDDDD..", "..DDD....", "....t....", "....t...."],
];
const TREES: Sprite[][] = TREE_ROWS.map((rows) => LEAVES.map((pal) => sprite(rows, pal)));

/* ---------- what a city is ---------- */

/** the kinds of ground, as the map from above keeps them */
const G = { grass: 0, meadow: 1, field: 2, wood: 3, water: 4, road: 5, line: 6, walk: 7, lot: 8, lawn: 9, park: 10, path: 11, plaza: 12, parking: 13, sport: 14, quay: 15 } as const;

export interface Centre {
  at: Pt;
  /** how built-up its middle is, from 0 to 1, and how far that reaches, in steps */
  w: number;
  r: number;
  /** a place of work of its own: sheds and chimneys where its blocks would be houses */
  works?: boolean;
}
export interface CitySpec {
  /** how many steps square its ground is */
  size: number;
  seed: number;
  centres: readonly Centre[];
  river?: readonly Pt[];
  riverW?: number;
  /** roads across the country, from place to place */
  roads?: readonly (readonly Pt[])[];
  /** ground kept clear of buildings, for what a scene stands there itself: [u0, v0, u1, v1] */
  keep?: readonly (readonly [number, number, number, number])[];
  /** water from here on: a shore */
  sea?: (u: number, v: number) => boolean;
  /** no country: everything past the last street is left as grass (a small island of a city) */
  bare?: boolean;
}
/** one box of a building: where it stands, how tall (in steps, as its base is), what it is made of */
export interface Part {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
  h: number;
  /** how far above the ground it starts: a tower on its podium */
  z?: number;
  /** 0 glass, 1 windows in a wall, 2 bands of window, 3 a plain wall, 4 a shed */
  style: number;
  wall: Col;
  glass?: readonly [Col, Col];
  roof: Col;
  /** a pitched roof, and which way its ridge runs */
  gable?: "u" | "v";
  pitch?: Col;
  /** what stands on a flat roof: so many plant rooms, a mast */
  plant?: number;
  mast?: boolean;
}
export interface Build {
  parts: Part[];
  /** how built-up its lot is: a scene can tell a tower from a house */
  dense: number;
  /** a scene's own name for it, where it placed it itself */
  tag?: string;
}
export interface City {
  spec: CitySpec;
  /** the ground from above, R cells to a step: its kind, and a tone within the kind */
  land: Uint8Array;
  tone: Uint8Array;
  builds: Build[];
  trees: { u: number; v: number; s: number; c: number }[];
  cars: { u: number; v: number; along: "u" | "v"; c: Col }[];
  /** where its streets run */
  us: number[];
  vs: number[];
}
const R = 4;

/** how built-up a point is: the strongest reach of any centre */
const reach = (spec: CitySpec, u: number, v: number) => Math.max(0, ...spec.centres.map((c) => c.w * Math.exp(-(((u - c.at[0]) ** 2 + (v - c.at[1]) ** 2) / (c.r * c.r)))));
const nearestCentre = (spec: CitySpec, u: number, v: number) => spec.centres.reduce((best, c) => (c.w * Math.exp(-(((u - c.at[0]) ** 2 + (v - c.at[1]) ** 2) / (c.r * c.r))) > best.w * Math.exp(-(((u - best.at[0]) ** 2 + (v - best.at[1]) ** 2) / (best.r * best.r))) ? c : best));
const distTo = (run: readonly Pt[], u: number, v: number) => {
  let best = Infinity;
  for (let i = 0; i < run.length - 1; i++) {
    const [ax, ay] = run[i];
    const [bx, by] = run[i + 1];
    const len = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((u - ax) * (bx - ax) + (v - ay) * (by - ay)) / len));
    best = Math.min(best, Math.hypot(u - ax - t * (bx - ax), v - ay - t * (by - ay)));
  }
  return best;
};

/* ---------- growing one ---------- */

/** the least built-up ground that still has streets, and where each kind of block begins */
const STREETS_FROM = 0.1;
const LOW_FROM = 0.24;
const MID_FROM = 0.46;
const TOWERS_FROM = 0.72;

export function growCity(spec: CitySpec): City {
  const { size, seed } = spec;
  const n = size * R;
  const land = new Uint8Array(n * n);
  const tone = new Uint8Array(n * n);
  const builds: Build[] = [];
  const trees: City["trees"] = [];
  const cars: City["cars"] = [];
  const rnd = (a: number, b: number, c = 0) => hash(a + seed * 0.37, b - seed * 0.11, c + seed);
  const cell = (u: number, v: number) => Math.floor(v * R) * n + Math.floor(u * R);
  const inside = (u: number, v: number) => u >= 0 && v >= 0 && u < size && v < size;
  const fill = (u0: number, v0: number, u1: number, v1: number, kind: number, t = 0) => {
    for (let j = Math.max(0, Math.round(v0 * R)); j < Math.min(n, Math.round(v1 * R)); j++)
      for (let i = Math.max(0, Math.round(u0 * R)); i < Math.min(n, Math.round(u1 * R)); i++) {
        land[j * n + i] = kind;
        tone[j * n + i] = t;
      }
  };
  const kept = (u0: number, v0: number, u1: number, v1: number) => !!spec.keep?.some(([a, b, c, d]) => u0 < c && u1 > a && v0 < d && v1 > b);
  const wet = (u: number, v: number) => inside(u, v) && land[cell(u, v)] === G.water;
  const tree = (u: number, v: number, s: number) => {
    if (inside(u, v) && !wet(u, v)) trees.push({ u, v, s, c: Math.floor(rnd(u * 9.1, v * 7.3, 5) * 3) });
  };

  /* the country: patches of pasture, fields and woods */
  const [PU, PV] = [7, 5];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const [u, v] = [i / R, j / R];
      const [a, b] = [Math.floor(u / PU + rnd(Math.floor(v / PV), 0, 1) * 0.6), Math.floor(v / PV)];
      const r = spec.bare ? 0 : rnd(a, b, 2);
      const k = r < 0.4 ? G.grass : r < 0.5 ? G.meadow : r < 0.78 ? G.field : G.wood;
      land[j * n + i] = k;
      tone[j * n + i] = k === G.field ? Math.floor(rnd(a, b, 3) * 4) * 2 + (rnd(a, b, 4) > 0.5 ? 1 : 0) : 0;
    }
  /** every cell within `half` of a run of straight stretches, with how far from it */
  const along = (run: readonly Pt[], half: number, each: (at: number, d: number) => void) => {
    const done = new Set<number>();
    for (let s = 0; s < run.length - 1; s++) {
      const [[ax, ay], [bx, by]] = [run[s], run[s + 1]];
      const steps = Math.ceil(Math.hypot(bx - ax, by - ay) * R);
      for (let k = 0; k <= steps; k++) {
        const [cu, cv] = [ax + ((bx - ax) * k) / steps, ay + ((by - ay) * k) / steps];
        for (let j = Math.floor((cv - half) * R); j <= (cv + half) * R; j++)
          for (let i = Math.floor((cu - half) * R); i <= (cu + half) * R; i++) {
            if (i < 0 || j < 0 || i >= n || j >= n || done.has(j * n + i)) continue;
            const d = distTo(run, (i + 0.5) / R, (j + 0.5) / R);
            if (d < half) {
              done.add(j * n + i);
              each(j * n + i, d);
            }
          }
      }
    }
  };
  /* water: the sea, the river */
  if (spec.sea) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (spec.sea((i + 0.5) / R, (j + 0.5) / R)) land[j * n + i] = G.water;
  if (spec.river) along(spec.river, (spec.riverW ?? 1.6) / 2, (at) => (land[at] = G.water));

  /* the streets: lines a block apart, not quite evenly */
  const lines = (c: number, wide: readonly number[]) => {
    const out = [1.5 + rnd(c, 1, 7) * 2];
    while (out[out.length - 1] < size - 4) out.push(out[out.length - 1] + pick(wide, rnd(out.length, c, 8)));
    return out;
  };
  const us = lines(1, [5, 5.5, 6, 6.5, 7]);
  const vs = lines(2, [6, 6.5, 7.5, 8.5]);
  const ROAD_W = 1.1;
  const WALK_W = 0.3;
  /** a block, between its streets: how built-up, and what kind */
  interface Block {
    u0: number;
    v0: number;
    u1: number;
    v1: number;
    dense: number;
    kind: "towers" | "mid" | "low" | "homes" | "park" | "works";
    i: number;
    j: number;
  }
  const blocks: Block[] = [];
  for (let i = 0; i < us.length - 1; i++)
    for (let j = 0; j < vs.length - 1; j++) {
      const [u0, v0, u1, v1] = [us[i], vs[j], us[i + 1], vs[j + 1]];
      const [cu, cv] = [(u0 + u1) / 2, (v0 + v1) / 2];
      const dense = reach(spec, cu, cv);
      if (dense < STREETS_FROM) continue;
      /* a block the water takes is left to it */
      if ([[cu, cv], [u0 + 1, v0 + 1], [u1 - 1, v1 - 1], [u0 + 1, v1 - 1], [u1 - 1, v0 + 1]].some(([a, b]) => wet(a, b))) continue;
      const r = rnd(i, j, 11);
      const works = nearestCentre(spec, cu, cv).works && dense > 0.16 && r > 0.35;
      const kind: Block["kind"] = works ? "works" : r < 0.07 && dense < 0.85 ? "park" : dense >= TOWERS_FROM ? "towers" : dense >= MID_FROM ? "mid" : dense >= LOW_FROM ? "low" : "homes";
      blocks.push({ u0, v0, u1, v1, dense, kind, i, j });
    }
  /* each block lays the half of every street round it, its pavement, and its own ground */
  for (const b of blocks) fill(b.u0 - ROAD_W / 2, b.v0 - ROAD_W / 2, b.u1 + ROAD_W / 2, b.v1 + ROAD_W / 2, G.road);
  for (const b of blocks) {
    for (let t = b.u0 - ROAD_W / 2; t < b.u1 + ROAD_W / 2; t += 1 / R) {
      if (inside(t, b.v0) && land[cell(t, b.v0)] === G.road) land[cell(t, b.v0)] = G.line;
      if (inside(t, b.v1) && land[cell(t, b.v1)] === G.road) land[cell(t, b.v1)] = G.line;
    }
    for (let t = b.v0 - ROAD_W / 2; t < b.v1 + ROAD_W / 2; t += 1 / R) {
      if (inside(b.u0, t) && land[cell(b.u0, t)] === G.road) land[cell(b.u0, t)] = G.line;
      if (inside(b.u1, t) && land[cell(b.u1, t)] === G.road) land[cell(b.u1, t)] = G.line;
    }
  }
  for (const b of blocks) {
    const [u0, v0, u1, v1] = [b.u0 + ROAD_W / 2, b.v0 + ROAD_W / 2, b.u1 - ROAD_W / 2, b.v1 - ROAD_W / 2];
    fill(u0, v0, u1, v1, G.walk);
    fill(u0 + WALK_W, v0 + WALK_W, u1 - WALK_W, v1 - WALK_W, b.kind === "homes" ? G.lawn : b.kind === "park" ? G.park : b.kind === "works" ? G.parking : G.lot);
  }
  /* the roads across the country: they end where the streets begin */
  for (const run of spec.roads ?? [])
    along(run, 0.8, (at, d) => {
      if (land[at] < G.road || land[at] === G.water) land[at] = d < 0.14 ? G.line : G.road;
    });

  /* ---------- what stands on a block ---------- */

  const flat = (r: number) => pick(FLAT, r);
  /** a building with a flat roof on a lot: glass, a wall with windows, or bands */
  const slab = (u0: number, v0: number, u1: number, v1: number, h: number, r: number, z = 0): Part => {
    const style = r < 0.42 ? 0 : r < 0.75 ? 1 : 2;
    return { u0, v0, u1, v1, h, z, style, wall: pick(WALLS, rnd(u0, v0, 21)), glass: pick(GLASS, rnd(u0, v1, 22)), roof: flat(rnd(u1, v0, 23)), plant: Math.floor(rnd(u1, v1, 24) * 3), mast: h > 14 && rnd(u0, u1, 25) > 0.6 };
  };
  const towers = (b: Block, u0: number, v0: number, u1: number, v1: number) => {
    const [nu, nv] = [u1 - u0 > 6.4 ? 2 : 1, v1 - v0 > 5 ? 2 : 1];
    for (let a = 0; a < nu; a++)
      for (let c = 0; c < nv; c++) {
        const [l0, m0] = [u0 + ((u1 - u0) / nu) * a, v0 + ((v1 - v0) / nv) * c];
        const [l1, m1] = [l0 + (u1 - u0) / nu, m0 + (v1 - v0) / nv];
        if (kept(l0, m0, l1, m1)) continue;
        const r = rnd(l0, m0, 31);
        if (r < 0.1) {
          /* a square: paving and trees */
          fill(l0, m0, l1, m1, G.plaza);
          for (let k = 0; k < 5; k++) tree(l0 + 0.6 + rnd(k, l0, 32) * (l1 - l0 - 1.2), m0 + 0.6 + rnd(k, m0, 33) * (m1 - m0 - 1.2), 1);
          continue;
        }
        const pad = 0.35;
        const low = 1.6 + rnd(l0, m1, 34) * 1.8;
        const tall = (6 + (b.dense - TOWERS_FROM) * 40) * (0.5 + rnd(l1, m0, 35) * 0.8);
        const inset = 0.25 + rnd(l1, m1, 36) * 0.55;
        const podium = slab(l0 + pad, m0 + pad, l1 - pad, m1 - pad, low, rnd(l0, m0, 37));
        const shaft = slab(l0 + pad + inset, m0 + pad + inset, l1 - pad - inset * 0.6, m1 - pad - inset * 0.6, tall, rnd(l0, m0, 38) * 0.7, low);
        podium.plant = 0;
        podium.mast = false;
        builds.push({ parts: [podium, shaft], dense: b.dense });
      }
  };
  const mid = (b: Block, u0: number, v0: number, u1: number, v1: number) => {
    const [nu, nv] = [Math.max(1, Math.round((u1 - u0) / 2.6)), Math.max(1, Math.round((v1 - v0) / 2.8))];
    for (let a = 0; a < nu; a++)
      for (let c = 0; c < nv; c++) {
        const [l0, m0] = [u0 + ((u1 - u0) / nu) * a, v0 + ((v1 - v0) / nv) * c];
        const [l1, m1] = [l0 + (u1 - u0) / nu, m0 + (v1 - v0) / nv];
        if (kept(l0, m0, l1, m1)) continue;
        const r = rnd(l0, m0, 41);
        if (r < 0.08) {
          for (let k = 0; k < 3; k++) tree(l0 + 0.5 + rnd(k, l0, 42) * (l1 - l0 - 1), m0 + 0.5 + rnd(k, m0, 43) * (m1 - m0 - 1), 1);
          continue;
        }
        const pad = 0.22 + rnd(l0, m1, 44) * 0.25;
        const h = (2.2 + (b.dense - LOW_FROM) * 9) * (0.6 + rnd(l1, m0, 45) * 0.8);
        builds.push({ parts: [slab(l0 + pad, m0 + pad, l1 - pad, m1 - pad, h, 0.3 + rnd(l1, m1, 46) * 0.7)], dense: b.dense });
      }
  };
  /** rows of low buildings round the block's edge, a yard with trees in its middle */
  const low = (b: Block, u0: number, v0: number, u1: number, v1: number) => {
    const deep = 1.5;
    const row = (from: number, to: number, at: (t0: number, t1: number) => [number, number, number, number], salt: number) => {
      let t = from;
      while (t < to - 1.2) {
        const w = Math.min(to - t, 1.3 + rnd(t, salt, 51) * 1.4);
        const [a0, b0, a1, b1] = at(t, t + w);
        if (!kept(a0, b0, a1, b1) && rnd(t, salt, 52) > 0.06) builds.push({ parts: [{ u0: a0 + 0.06, v0: b0 + 0.06, u1: a1 - 0.06, v1: b1 - 0.06, h: 1.5 + rnd(t, salt, 53) * 1.9, style: rnd(t, salt, 54) < 0.7 ? 1 : 3, wall: pick(WALLS, rnd(t, salt, 55)), glass: GLASS[3], roof: flat(rnd(t, salt, 56)), plant: rnd(t, salt, 57) > 0.6 ? 1 : 0 }], dense: b.dense });
        t += w;
      }
    };
    row(u0, u1, (t0, t1) => [t0, v0, t1, v0 + deep], 1);
    row(u0, u1, (t0, t1) => [t0, v1 - deep, t1, v1], 2);
    row(v0 + deep, v1 - deep, (t0, t1) => [u0, t0, u0 + deep, t1], 3);
    row(v0 + deep, v1 - deep, (t0, t1) => [u1 - deep, t0, u1, t1], 4);
    fill(u0 + deep, v0 + deep, u1 - deep, v1 - deep, G.lawn);
    for (let k = 0; k < 6; k++) tree(u0 + deep + 0.3 + rnd(k, u0, 58) * Math.max(0.2, u1 - u0 - 2 * deep - 0.6), v0 + deep + 0.3 + rnd(k, v0, 59) * Math.max(0.2, v1 - v0 - 2 * deep - 0.6), 1);
  };
  /** one house on its lot */
  const home = (u: number, v: number, turn: boolean, r: number): Build => {
    const [w, d] = turn ? [1.3, 1.75] : [1.75, 1.3];
    return { parts: [{ u0: u - w / 2, v0: v - d / 2, u1: u + w / 2, v1: v + d / 2, h: 1 + r * 0.35, style: 3, wall: pick(HOME, hash(u, v, 61)), roof: K.lot, gable: turn ? "v" : "u", pitch: pick(PITCH, hash(u, v, 62)) }], dense: 0.2 };
  };
  const homes = (b: Block, u0: number, v0: number, u1: number, v1: number) => {
    const edge = (from: number, to: number, at: (t: number) => Pt, turn: boolean, salt: number) => {
      const lots = Math.max(1, Math.floor((to - from) / 2));
      for (let k = 0; k < lots; k++) {
        const t = from + ((to - from) / lots) * (k + 0.5);
        const [u, v] = at(t);
        if (kept(u - 1, v - 1, u + 1, v + 1) || rnd(t, salt, 63) < 0.07) continue;
        builds.push(home(u, v, turn, rnd(t, salt, 64)));
      }
    };
    edge(u0, u1, (t) => [t, v0 + 0.95], false, b.i * 9 + 1);
    edge(u0, u1, (t) => [t, v1 - 0.95], false, b.i * 9 + 2);
    if (v1 - v0 > 5.6) {
      edge(v0 + 2.1, v1 - 2.1, (t) => [u0 + 0.95, t], true, b.j * 9 + 3);
      edge(v0 + 2.1, v1 - 2.1, (t) => [u1 - 0.95, t], true, b.j * 9 + 4);
    }
    /* trees in the gardens behind */
    const count = Math.round(((u1 - u0) * (v1 - v0)) / 4.5);
    for (let k = 0; k < count; k++) tree(u0 + 0.3 + rnd(k, b.i, 65) * (u1 - u0 - 0.6), v0 + 2.2 + rnd(k, b.j, 66) * Math.max(0.3, v1 - v0 - 4.4), rnd(k, b.i + b.j, 67) > 0.5 ? 1 : 0);
  };
  const park = (b: Block, u0: number, v0: number, u1: number, v1: number) => {
    const r = rnd(b.i, b.j, 71);
    if (r > 0.55) fill(u0 + 1, v0 + 1.2, u1 - 1, v0 + 1.2 + Math.min(3.4, v1 - v0 - 2.4), G.sport);
    else if (r > 0.25) {
      const [cu, cv, rad] = [(u0 + u1) / 2, (v0 + v1) / 2, Math.min(u1 - u0, v1 - v0) / 4];
      for (let j = Math.floor((cv - rad) * R); j < (cv + rad) * R; j++) for (let i = Math.floor((cu - rad) * R); i < (cu + rad) * R; i++) if (Math.hypot(i / R - cu, j / R - cv) < rad) land[j * n + i] = G.water;
    }
    fill(u0, (v0 + v1) / 2 - 0.12, u1, (v0 + v1) / 2 + 0.13, G.path);
    const count = Math.round((u1 - u0) * (v1 - v0) * 0.55);
    for (let k = 0; k < count; k++) {
      const [u, v] = [u0 + 0.2 + rnd(k, b.i, 72) * (u1 - u0 - 0.4), v0 + 0.2 + rnd(k, b.j, 73) * (v1 - v0 - 0.4)];
      const k0 = land[cell(u, v)];
      if (k0 === G.park) tree(u, v, 1 + Math.floor(rnd(k, b.i * 3 + b.j, 74) * 2));
    }
  };
  /** a works: long sheds, a chimney, tanks, a yard */
  const works = (b: Block, u0: number, v0: number, u1: number, v1: number) => {
    const half = (v0 + v1) / 2;
    const shed = (a0: number, b0: number, a1: number, b1: number, salt: number): Part => ({ u0: a0, v0: b0, u1: a1, v1: b1, h: 1.5 + rnd(salt, b.i, 81) * 1.2, style: 4, wall: pick(SHED_WALLS, rnd(salt, b.j, 82)), roof: pick(SHED_ROOFS, rnd(salt, b.i + b.j, 83)) });
    if (!kept(u0, v0, u1, half)) builds.push({ parts: [shed(u0 + 0.3, v0 + 0.3, u1 - 0.3, half - 0.5, 1)], dense: b.dense });
    if (!kept(u0, half, u1, v1)) {
      const cut = u0 + (u1 - u0) * (0.45 + rnd(b.i, b.j, 84) * 0.2);
      builds.push({ parts: [shed(u0 + 0.3, half + 0.4, cut - 0.3, v1 - 0.4, 2)], dense: b.dense });
      /* a chimney on some, and two tanks in the yard */
      if (rnd(b.i, b.j, 86) < 0.3) builds.push({ parts: [{ u0: cut + 0.5, v0: half + 0.8, u1: cut + 1.0, v1: half + 1.3, h: 4 + rnd(b.i, b.j, 85) * 2.5, style: 3, wall: col("#c7b7a6"), roof: col("#b1543f") }], dense: b.dense });
      for (const k of [0, 1]) builds.push({ parts: [{ u0: cut + 1.6 + k * 1.3, v0: half + 1.9, u1: cut + 2.6 + k * 1.3, v1: half + 2.9, h: 1.2, style: 3, wall: col("#e6e3da"), roof: col("#cfccc2") }], dense: b.dense });
    }
  };
  for (const b of blocks) {
    const m = ROAD_W / 2 + WALK_W;
    const [u0, v0, u1, v1] = [b.u0 + m, b.v0 + m, b.u1 - m, b.v1 - m];
    if (b.kind === "towers") towers(b, u0, v0, u1, v1);
    else if (b.kind === "mid") mid(b, u0, v0, u1, v1);
    else if (b.kind === "low") low(b, u0, v0, u1, v1);
    else if (b.kind === "homes") homes(b, u0, v0, u1, v1);
    else if (b.kind === "park") park(b, u0, v0, u1, v1);
    else works(b, u0, v0, u1, v1);
    /* trees along its pavement, where it is not all towers */
    if (b.kind !== "towers" && b.kind !== "works")
      for (let t = b.u0 + 1.4; t < b.u1 - 1.2; t += 1.9) {
        if (rnd(t, b.j, 91) > 0.35) tree(t, b.v0 + ROAD_W / 2 + 0.22, 0);
        if (rnd(t, b.j, 92) > 0.35) tree(t, b.v1 - ROAD_W / 2 - 0.22, 0);
      }
    /* cars on the streets beside it: more where it is busier */
    const busy = 0.1 + b.dense * 0.5;
    for (let t = b.u0 + 0.8; t < b.u1 - 0.6; t += 1.1) {
      if (rnd(t, b.j, 93) < busy) cars.push({ u: t, v: b.v0 - 0.32, along: "u", c: pick(CARS, rnd(t, b.j, 94)) });
      if (rnd(t, b.j, 95) < busy) cars.push({ u: t, v: b.v0 + 0.34, along: "u", c: pick(CARS, rnd(t, b.j, 96)) });
    }
    for (let t = b.v0 + 0.8; t < b.v1 - 0.6; t += 1.1) {
      if (rnd(t, b.i, 97) < busy) cars.push({ u: b.u0 - 0.32, v: t, along: "v", c: pick(CARS, rnd(t, b.i, 98)) });
      if (rnd(t, b.i, 99) < busy) cars.push({ u: b.u0 + 0.34, v: t, along: "v", c: pick(CARS, rnd(t, b.i, 100)) });
    }
  }

  /* ---------- the country's trees and farms ---------- */
  const rural = (k: number) => k === G.grass || k === G.meadow || k === G.field || k === G.wood;
  for (let v = 0.4; v < size; v += 0.8)
    for (let u = 0.4; u < size; u += 0.8) {
      const [ju, jv] = [u + (rnd(u, v, 101) - 0.5) * 0.7, v + (rnd(u, v, 102) - 0.5) * 0.7];
      if (!inside(ju, jv)) continue;
      const k = land[cell(ju, jv)];
      const r = rnd(u, v, 103);
      if (k === G.wood && r < 0.92) tree(ju, jv, r < 0.25 ? 2 : 1);
      else if ((k === G.grass || k === G.meadow) && r < 0.035) tree(ju, jv, 1);
      else if (rural(k) && spec.river && distTo(spec.river, ju, jv) < (spec.riverW ?? 1.6) / 2 + 1.1 && r < 0.4) tree(ju, jv, 1);
    }
  if (!spec.bare)
    for (let b = 0; b < size / PV; b++)
      for (let a = 0; a < size / PU; a++) {
        if (rnd(a, b, 111) > 0.07) continue;
        const [u, v] = [a * PU + 1.6 + rnd(a, b, 112) * 3, b * PV + 1.4 + rnd(a, b, 113) * 2];
        if (!inside(u + 2.2, v + 1.5) || ![[u, v], [u + 2.2, v + 1.2], [u - 1, v - 1]].every(([x, y]) => inside(x, y) && rural(land[cell(x, y)]) && land[cell(x, y)] !== G.wood)) continue;
        if (reach(spec, u, v) > STREETS_FROM * 0.6 || kept(u - 1.5, v - 1.5, u + 3, v + 2.5)) continue;
        builds.push(home(u, v, rnd(a, b, 114) > 0.5, 0.5));
        builds.push({ parts: [{ u0: u + 1.4, v0: v - 0.5, u1: u + 3.0, v1: v + 0.6, h: 1.3, style: 3, wall: col("#b9604a"), roof: K.lot, gable: "u", pitch: col("#8a4334") }], dense: 0 });
        tree(u - 0.9, v + 0.8, 1);
        tree(u + 0.4, v - 1.1, 1);
      }
  return { spec, land, tone, builds, trees, cars, us, vs };
}

/* ---------- painting one ---------- */

const windows =
  (wall: Col, win: Col, base: Col): Paint =>
  (a, z, w, h) =>
    z === 0 ? base : z >= h - 1 || a === 0 || a >= w - 1 ? wall : a % 3 === 1 && z % 3 === 2 ? win : wall;
const curtain =
  (lit: Col, dim: Col, frame: Col, base: Col): Paint =>
  (a, z, w, h) =>
    z === 0 ? base : z >= h - 1 || a === 0 || a >= w - 1 ? frame : z % 4 === 0 ? dim : a % 3 === 0 ? mix(lit, dim, 0.55) : lit;
const banded =
  (wall: Col, win: Col, base: Col): Paint =>
  (a, z, w, h) =>
    z === 0 ? base : z >= h - 1 || a === 0 || a >= w - 1 ? wall : z % 3 === 1 ? win : wall;
const plain =
  (wall: Col, base: Col, door: Col): Paint =>
  (a, z, w) =>
    z === 0 ? (a === w >> 1 ? door : base) : z === 1 && a === w >> 1 ? door : wall;

export interface PaintCity {
  /** the part of the ground to paint, in steps (a city as a model on a table); without it the whole canvas is
   *  ground, and whatever of the city falls on it is painted */
  view?: readonly [number, number, number, number];
  /** how thick the model's own side is, in pixels; none where the city is not a model on a table */
  slab?: number;
  /** false: only what stands is painted, over a ground painted before */
  ground?: boolean;
  /** leave a building out, or change what one is made of */
  build?: (b: Build) => Build | null;
  /** a tint over the ground at a point (a county that is not counted, a zone): the colour and how strong */
  wash?: (u: number, v: number) => readonly [Col, number] | null;
  /** How far whatever stands at a point is stepped back toward the paper, from 0 (as it is): the ground there,
   *  and a building, a tree or a car by where it stands, not by where its pixels fall. For what lies outside
   *  the area a scene is about. */
  back?: (u: number, v: number) => number;
}

/** one box of a building */
function paintPart(px: Px, iso: Iso, p: Part) {
  const k = iso.tw;
  const h = Math.max(2, Math.round(p.h * k));
  const z = Math.round((p.z ?? 0) * k);
  const base = shade(p.wall, 0.32);
  const [lit, dim] = p.glass ?? GLASS[0];
  const [l, r]: [Paint, Paint] =
    p.style === 0
      ? [curtain(lit, dim, lift(p.wall, 0.2), base), curtain(shade(lit, 0.2), shade(dim, 0.2), shade(p.wall, 0.1), shade(base, 0.2))]
      : p.style === 1
        ? [windows(p.wall, shade(dim, 0.25), base), windows(shade(p.wall), shade(dim, 0.45), shade(base, 0.2))]
        : p.style === 2
          ? [banded(p.wall, shade(lit, 0.15), base), banded(shade(p.wall), shade(dim, 0.3), shade(base, 0.2))]
          : p.style === 4
            ? [(a, zz) => (zz === 0 ? base : a % 5 === 2 && zz > 1 ? shade(p.wall, 0.12) : p.wall), shade(p.wall)]
            : [plain(p.wall, base, shade(p.wall, 0.5)), shade(p.wall)];
  if (p.gable) {
    iso.box(px, p.u0, p.v0, p.u1, p.v1, h, { left: l, right: r }, z);
    const span = Math.round((p.gable === "u" ? p.v1 - p.v0 : p.u1 - p.u0) * k);
    const pitch = p.pitch ?? PITCH[0];
    iso.roof(px, p.u0, p.v0, p.u1, p.v1, h + z, Math.max(2, Math.round(span * 0.42)), p.gable, { slope: p.gable === "u" ? lift(pitch, 0.1) : shade(pitch, 0.12), far: shade(pitch, 0.3), gable: p.gable === "u" ? shade(p.wall) : p.wall });
    return;
  }
  const shedTop: Paint | undefined = p.style === 4 ? (a) => (a % 4 === 0 ? shade(p.roof, 0.12) : p.roof) : undefined;
  iso.box(px, p.u0, p.v0, p.u1, p.v1, h, { left: l, right: r, top: shedTop ?? p.roof, rim: lift(p.roof, 0.35) }, z);
  /* what stands on the roof */
  const [du, dv] = [p.u1 - p.u0, p.v1 - p.v0];
  for (let n = 0; n < (p.plant ?? 0); n++) {
    const [u, v] = [p.u0 + du * (0.25 + hash(p.u0, n, 3) * 0.45), p.v0 + dv * (0.25 + hash(p.v0, n, 4) * 0.45)];
    const s = Math.min(du, dv) * 0.2;
    if (s * k >= 1.5) iso.box(px, u - s, v - s, u + s, v + s, Math.max(1, Math.round(k * 0.3)), { left: lift(p.roof, 0.3), right: shade(p.roof, 0.1), top: lift(p.roof, 0.45) }, z + h);
  }
  if (p.mast) {
    const [x, y] = iso.at((p.u0 + p.u1) / 2, (p.v0 + p.v1) / 2, z + h);
    px.rect(x, y - Math.round(k * 1.6), 1, Math.round(k * 1.6), DARK, (p.u0 + p.u1 + p.v0 + p.v1) / 2);
  }
}

/** Paints a city, or the part of it in `view`, on an isometric ground. */
export function paintCity(px: Px, iso: Iso, city: City, o: PaintCity = {}) {
  const { size } = city.spec;
  const n = size * R;
  const [u0, v0, u1, v1] = o.view ?? [0, 0, size, size];
  const k = iso.tw;
  if (o.slab) {
    const strata: Paint = (_a, z, _w, h) => (z < h * 0.35 ? K.earthDeep : z === h - 1 ? shade(K.grass, 0.15) : K.earth);
    iso.box(px, u0, v0, u1, v1, o.slab, { left: strata, right: (a, z, w, h) => shade(paintOf(strata, a, z, w, h), 0.16) }, -o.slab);
  }
  if (o.ground !== false) iso.ground(px, u0, v0, u1, v1, (u, v, x, y) => {
    const i = Math.min(n - 1, Math.floor(u * R));
    const j = Math.min(n - 1, Math.floor(v * R));
    const kind = city.land[j * n + i];
    const t = city.tone[j * n + i];
    const speck = hash(x, y);
    let c: Col;
    if (kind === G.grass) c = speck > 0.9 ? K.grassDeep : speck < 0.08 ? K.grassPale : K.grass;
    else if (kind === G.meadow) c = speck > 0.92 ? K.grass : K.meadow;
    else if (kind === G.field) c = FIELDS[t >> 1][Math.floor((t & 1 ? u : v) * 2.2) % 2];
    else if (kind === G.wood) c = speck > 0.7 ? shade(K.wood, 0.08) : K.wood;
    else if (kind === G.water) c = hash(x >> 2, y, 7) < 0.035 ? K.waterPale : hash(x >> 3, y, 9) < 0.05 ? K.waterDeep : K.water;
    else if (kind === G.road) c = K.road;
    else if (kind === G.line) c = (i + j) % 6 < 3 ? K.roadLine : K.road;
    else if (kind === G.walk) c = K.walk;
    else if (kind === G.lot) c = speck > 0.94 ? shade(K.lot, 0.06) : K.lot;
    else if (kind === G.lawn) c = speck > 0.9 ? K.park : K.lawn;
    else if (kind === G.park) c = speck > 0.88 ? shade(K.park, 0.07) : K.park;
    else if (kind === G.path) c = K.path;
    else if (kind === G.plaza) c = (i + j) % 4 < 2 ? K.plaza : shade(K.plaza, 0.05);
    else if (kind === G.parking) c = i % 3 === 0 ? lift(K.parking, 0.18) : K.parking;
    else if (kind === G.sport) c = Math.floor(u * 1.4) % 2 ? K.sport : lift(K.sport, 0.12);
    else c = K.quay;
    const w = o.wash?.(u, v);
    if (w) c = mix(c, w[0], w[1]);
    const back = o.back?.(u, v);
    return back ? mix(c, PAPER, back) : c;
  });
  /* in a view, only what stands wholly inside it; else whatever could fall on the canvas */
  const seen = o.view
    ? (a0: number, b0: number, a1: number, b1: number) => a0 >= u0 && b0 >= v0 && a1 <= u1 && b1 <= v1
    : (a0: number, b0: number, a1: number, b1: number) => {
        const [x, y] = iso.at((a0 + a1) / 2, (b0 + b1) / 2);
        return x > -40 && x < px.w + 40 && y > -20 && y < px.h + 200;
      };
  /* the buildings are marked as they are painted: what a scene draws on the ground passes behind them */
  px.building = true;
  for (const raw of city.builds) {
    const b = o.build ? o.build(raw) : raw;
    if (!b || !b.parts.every((p) => seen(p.u0, p.v0, p.u1, p.v1))) continue;
    const [foot] = b.parts;
    px.back = o.back?.((foot.u0 + foot.u1) / 2, (foot.v0 + foot.v1) / 2) ?? 0;
    for (const p of b.parts) paintPart(px, iso, p);
  }
  px.building = false;
  /* a tree's size goes with the scale it is seen at */
  const grow = k >= 8 ? 2 : k >= 6 ? 1 : 0;
  for (const t of city.trees) {
    if (!seen(t.u - 0.3, t.v - 0.3, t.u + 0.3, t.v + 0.3)) continue;
    const [x, y] = iso.at(t.u, t.v);
    px.back = o.back?.(t.u, t.v) ?? 0;
    px.stand(TREES[Math.min(TREES.length - 1, t.s + grow)][t.c], x, y, t.u + t.v + 0.05);
  }
  for (const c of city.cars) {
    if (!seen(c.u - 0.5, c.v - 0.5, c.u + 0.5, c.v + 0.5)) continue;
    const [x, y] = iso.at(c.u, c.v);
    px.back = o.back?.(c.u, c.v) ?? 0;
    const near = c.u + c.v + 0.05;
    const long = Math.max(2, Math.round(k * 0.55));
    /* a car is a few pixels along its street, a lighter one for its roof */
    for (let s = 0; s < long; s++) {
      const [dx, dy] = c.along === "u" ? [s, s >> 1] : [-s, s >> 1];
      px.put(x + dx, y + dy, shade(c.c, 0.35), near);
      px.put(x + dx, y + dy - 1, s > 0 && s < long - 1 ? lift(c.c, 0.25) : c.c, near);
      if (k >= 8) px.put(x + dx, y + dy - 2, s > 0 && s < long - 1 ? lift(c.c, 0.4) : 0, near);
    }
  }
  px.back = 0;
}
const paintOf = (p: Paint, a: number, z: number, w: number, h: number) => (typeof p === "number" ? p : p(a, z, w, h));

/** a building stepped back toward the page's ground: what a scene is not about */
export const washed = (b: Build, t = 0.5): Build => {
  const pale = (c: Col) => mix(c, PAPER, t);
  return { ...b, parts: b.parts.map((p) => ({ ...p, wall: pale(p.wall), roof: pale(p.roof), pitch: p.pitch && pale(p.pitch), glass: p.glass && ([pale(p.glass[0]), pale(p.glass[1])] as const) })) };
};
/** a building in one colour, for the one a scene is about: its walls the colour, its roof a lighter one */
export const dyed = (b: Build, c: Col, h?: number): Build => ({ ...b, parts: b.parts.map((p) => ({ ...p, wall: c, roof: mix(c, LIGHT, 0.45), pitch: p.pitch && mix(c, DARK, 0.2), glass: [mix(c, LIGHT, 0.55), mix(c, LIGHT, 0.3)] as const, style: p.gable ? 3 : 1, h: h ?? p.h })) });
/** A rim of one colour round buildings a scene picks out of a full city, `wide` pixels of it: how a thing is
 *  marked where nothing round it is stepped back. Each stretch is as near the eye as the building it runs
 *  round (and a little nearer, so it shows against the ground at the building's foot): whatever stands well in
 *  front still hides it. */
export function paintRim(px: Px, iso: Iso, builds: readonly Build[], c: Col, wide = 2) {
  const own = new Px(px.w, px.h);
  for (const b of builds) for (const p of b.parts) paintPart(own, iso, p);
  const has = (x: number, y: number) => x >= 0 && y >= 0 && x < px.w && y < px.h && own.d[y * px.w + x] !== 0;
  for (let y = 0; y < px.h; y++)
    for (let x = 0; x < px.w; x++) {
      if (!has(x, y)) continue;
      /* from each of the buildings' own pixels, outward over whatever is not theirs */
      for (let dy = -wide; dy <= wide; dy++)
        for (let dx = -wide; dx <= wide; dx++) if (Math.abs(dx) + Math.abs(dy) <= wide + 1 && !has(x + dx, y + dy)) px.put(x + dx, y + dy, c, own.near[y * px.w + x] + 0.6);
    }
}
/** How much of a building is in sight in a city already painted, from 0 (all of it behind others) to 1: what a
 *  scene asks before it picks one out to say something about. */
export function shows(painted: Px, iso: Iso, b: Build): number {
  /* the building alone, on a board of its own just large enough, its near corner at the same place in both */
  const own = new Px(160, 200);
  const [fx, fy] = iso.at(Math.max(...b.parts.map((p) => p.u1)), Math.max(...b.parts.map((p) => p.v1)));
  const [dx, dy] = [fx - 80, fy - 190];
  const alone = new Iso(iso.ox - dx, iso.oy - dy, iso.tw);
  for (const p of b.parts) paintPart(own, alone, p);
  let [all, seen] = [0, 0];
  for (let y = 0; y < own.h; y++)
    for (let x = 0; x < own.w; x++) {
      if (!own.d[y * own.w + x]) continue;
      all++;
      const [X, Y] = [x + dx, y + dy];
      if (X >= 0 && Y >= 0 && X < painted.w && Y < painted.h && own.near[y * own.w + x] >= painted.near[Y * painted.w + X] - 0.001) seen++;
    }
  return all ? seen / all : 0;
}
/** where a building stands, and how tall, in steps */
export const standsAt = (b: Build) => {
  const p = b.parts[b.parts.length - 1];
  return { u: (p.u0 + p.u1) / 2, v: (p.v0 + p.v1) / 2, h: p.h + (p.z ?? 0) };
};

/** A whole city as a model on a table, its near corner standing on (x, base): the ground it is painted on is
 *  given back, for whatever is written over it. */
export function paintTile(px: Px, city: City, x: number, base: number, tw: number, slab = 7): Iso {
  const n = city.spec.size;
  const iso = new Iso(x, base - n * tw, tw);
  paintCity(px, iso, city, { view: [0, 0, n, n], slab });
  return iso;
}

/** open water over the whole canvas, behind everything */
export function paintSea(px: Px) {
  for (let y = 0; y < px.h; y++) for (let x = 0; x < px.w; x++) px.put(x, y, hash(x >> 2, y, 7) < 0.03 ? K.waterPale : hash(x >> 3, y, 9) < 0.045 ? K.waterDeep : K.water, -1e8);
}

