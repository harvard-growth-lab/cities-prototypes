import { K, TREES, lift, shade } from "./city";
import { Iso, Px, col, mix, sprite, type Col, type Paint, type Sprite } from "./px";

/* Things drawn one at a time (2026-12-17, the user's call on the dense
   pixel drawings: a dense map "really only makes sense" for the terms about
   places; for the others, "separate out locations ... instead of having
   them blend together on a map", and "add a dense pixel icon representing
   the thing being discussed (i.e. boats, restaurants, farms ...)").

   A city (./city.ts) is grown by rule and no building in it is anything in
   particular. Here each thing is itself, drawn by hand in code on the same
   fine grid and from the same side: a restaurant with its awning and its
   tables, a hotel under its sign, a hospital with its cross, a boatyard, a
   farm; and the small made things the complexity terms spell (a toaster, a
   camera, a forklift). Two sizes of thing:

   - a PLACE stands on a lot of ground 13 steps by 10 (LOT), its front to
     the lower left, at 8 pixels a step: PLACES, painted on a scene's own
     ground by place(), or alone on its own small table by placeAlone();
   - an OBJECT stands on nothing: OBJECTS, each painted once, cut to its own
     size and kept (object()).

   No data, no picture files; nothing casts a shadow. Lit from the left, as
   the cities are: a face that looks left is the lighter. */

type Pt = readonly [number, number];
type Look = { left: Paint; right: Paint; top?: Paint; rim?: Col };
/** a wall as it is read from left to right: what is at so far across it and so far up, in pixels */
type Face = (x: number, z: number, w: number, h: number) => Col;

/** every place is drawn at this many pixels a step, on a lot this many steps across and deep */
export const STEP = 8;
export const LOT: Pt = [13, 10];

const INK = col("#27323a");
const WHITE = col("#ffffff");
const GLASS = col("#9cc7d6");
const GLASS_DEEP = col("#6c9fb8");
const WARM = col("#f6dc8c");
const STEEL = col("#aab3b8");
/** a tree's three greens, lightest first */
const LEAVES = [["#93c37a", "#5e9850", "#447a40"], ["#a1c67a", "#6fa353", "#52873f"], ["#86b981", "#4f8d55", "#3b7246"]].map((t) => t.map(col));

/** a left face is painted from its near edge; this reads it from left to right, as a sign is read */
const lit = (f: Face): Paint => (a, z, w, h) => f(w - 1 - a, z, w, h);
/** a right face, in the shade */
const dim = (f: Face, t = 0.2): Paint => (a, z, w, h) => shade(f(a, z, w, h), t);
/** a bitmap on a wall, its foot's left corner at (x0, z0): the colour there, or nothing */
const mark = (s: Sprite, x: number, z: number, x0: number, z0: number): Col => {
  const [i, j] = [x - x0, s.h - 1 - (z - z0)];
  return i >= 0 && i < s.w && j >= 0 && j < s.h ? s.d[j * s.w + i] : 0;
};
/** windows in rows: a pane `cw` wide in every bay `bw`, `ch` tall in every storey `sh`, over a stretch of wall */
const panes = (x: number, z: number, x0: number, z0: number, x1: number, z1: number, bw: number, cw: number, sh: number, ch: number) => x >= x0 && x < x1 && z >= z0 && z < z1 && (x - x0) % bw < cw && (z - z0) % sh < ch;
const rect = (u0: number, v0: number, u1: number, v1: number): Pt[] => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

/* ---------- small bitmaps: what a sign shows ---------- */

const FONT: Record<string, string[]> = {
  A: [".#.", "#.#", "###", "#.#", "#.#"],
  B: ["##.", "#.#", "##.", "#.#", "##."],
  E: ["###", "#..", "##.", "#..", "###"],
  H: ["#.#", "#.#", "###", "#.#", "#.#"],
  L: ["#..", "#..", "#..", "#..", "###"],
  O: ["###", "#.#", "#.#", "#.#", "###"],
  R: ["##.", "#.#", "##.", "#.#", "#.#"],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
};
/** a word in small capitals, each pixel of a letter `k` pixels square */
function word(text: string, c: Col, k = 1): Sprite {
  const rows = Array.from({ length: 5 * k }, (_, y) => [...text].map((ch) => [...FONT[ch][Math.floor(y / k)]].map((p) => p.repeat(k)).join("") + ".".repeat(k)).join(""));
  return sprite(rows, { "#": c });
}
const forkKnife = (c: Col) => sprite(["#.#.#..#.", "#.#.#..##", "#.#.#..##", ".###...##", "..#....##", "..#....#.", "..#....#.", "..#....#.", "..#....#."], { "#": c });
const BURGER = sprite(["..bbbbbbb..", ".bbbbbbbbb.", "bbbbbbbbbbb", "ggggggggggg", "ppppppppppp", "yyyyyyyyyyy", "bbbbbbbbbbb", ".bbbbbbbbb."], { b: col("#e9b45c"), g: col("#7fb05a"), p: col("#7a4a32"), y: col("#f4d24a") });
const cup = (c: Col, s: Col) => sprite(["..s..s...", ".s..s....", "..s..s...", "#######..", "#######.#", "#######.#", "######.#.", ".#####...", "..###...."], { "#": c, s });
const glass = (c: Col, d: Col) => sprite(["#########", ".#ddddd#.", "..#ddd#..", "...#d#...", "....#....", "....#....", "....#....", "..#####.."], { "#": c, d });
const cross = (c: Col) => sprite(["...###...", "...###...", "...###...", "#########", "#########", "#########", "...###...", "...###...", "...###..."], { "#": c });
/** a table under a parasol */
const parasol = (c: Col) => sprite(["....aAb....", "..aaAAAbb..", ".aaAAAAAbb.", "aaaAAAAAbbb", ".....p.....", ".....p.....", "...ttttt...", "....t.t...."], { a: lift(c, 0.3), A: c, b: shade(c, 0.22), p: col("#8a8f93"), t: col("#c9b08a") });

/* ---------- a place to draw on ---------- */

/** a lot of ground in a scene, and what a place is drawn on it with: everything is given in steps from the
 *  lot's far corner (heights too), so a place is the same wherever it stands */
export interface Site {
  px: Px;
  iso: Iso;
  box(u0: number, v0: number, u1: number, v1: number, h: number, look: Look, z?: number): void;
  /** a pitched roof over a box of that height */
  roof(u0: number, v0: number, u1: number, v1: number, h: number, rise: number, along: "u" | "v", look: { slope: Col; far: Col; gable: Col }): void;
  flat(corners: readonly Pt[], c: Col | ((u: number, v: number) => Col), z?: number): void;
  at(u: number, v: number, z?: number): [number, number];
  near(u: number, v: number): number;
  stand(s: Sprite, u: number, v: number, z?: number): void;
  /** a tree, of a size from 1 to 4 */
  tree(u: number, v: number, size?: number, kind?: number): void;
  /** an upright round thing, `r` pixels across its half and h steps tall */
  drum(u: number, v: number, r: number, h: number, side: Col, top: Col, z?: number): void;
}
/** `bare`: the place alone, without the ground of its lot or the trees on it */
export function site(px: Px, iso: Iso, U = 0, V = 0, bare = false): Site {
  const P = (n: number) => Math.round(n * iso.tw);
  const s: Site = {
    px,
    iso,
    box: (u0, v0, u1, v1, h, look, z = 0) => iso.box(px, U + u0, V + v0, U + u1, V + v1, Math.max(1, P(h)), look, P(z)),
    roof: (u0, v0, u1, v1, h, rise, along, look) => iso.roof(px, U + u0, V + v0, U + u1, V + v1, P(h), P(rise), along, look),
    flat: (corners, c, z = 0) => {
      if (!bare || z) iso.flat(px, corners.map(([u, v]) => [U + u, V + v] as const), typeof c === "number" ? c : (u, v) => c(u - U, v - V), P(z));
    },
    at: (u, v, z = 0) => iso.at(U + u, V + v, P(z)),
    near: (u, v) => U + u + V + v,
    stand: (b, u, v, z = 0) => px.stand(b, ...s.at(u, v, z), s.near(u, v) + 0.05),
    tree: (u, v, size = 2, kind = 0) => {
      if (bare) return;
      /* a round crown in three greens, lit from the left, on a short trunk */
      const [x, y] = s.at(u, v);
      const [r, n] = [2 + size * 2, s.near(u, v) + 0.05];
      const [pale, mid, deep] = LEAVES[kind % LEAVES.length];
      px.rect(x - 1, y - 3, 2, 4, col("#7a6248"), n);
      px.oval(x, y - 3 - r, r, r, (dx, dy) => {
        const speck = (Math.round(dx * r) * 7 + Math.round(dy * r) * 13) % 5 === 0;
        const t = dx * 0.6 + dy * 0.8;
        return t < -0.3 ? (speck ? mid : pale) : t > 0.35 ? (speck ? mid : deep) : speck ? pale : mid;
      }, n);
    },
    drum: (u, v, r, h, side, top, z = 0) => {
      const [x, y] = s.at(u, v, z);
      const n = s.near(u, v) + 0.02;
      for (let dx = -r; dx <= r; dx++) {
        const e = Math.round(Math.sqrt(Math.max(0, 1 - (dx / (r + 0.35)) ** 2)) * r * 0.5);
        const c = dx < -r * 0.35 ? lift(side, 0.14) : dx > r * 0.4 ? shade(side, 0.22) : side;
        for (let zz = 0; zz < P(h); zz++) px.put(x + dx, y + e - zz, c, n);
      }
      px.oval(x, y - P(h), r, r * 0.5, top, n + 0.001);
    },
  };
  return s;
}

/** a car standing along the street */
function car(s: Site, u: number, v: number, c: Col, along: "u" | "v" = "u") {
  const [du, dv] = along === "u" ? [1.7, 0.8] : [0.8, 1.7];
  s.box(u + 0.1, v + 0.1, u + du - 0.1, v + dv - 0.1, 0.14, { left: INK, right: INK });
  s.box(u, v, u + du, v + dv, 0.3, { left: c, right: shade(c, 0.25), top: lift(c, 0.12) }, 0.12);
  const [iu, iv] = along === "u" ? [0.42, 0.08] : [0.08, 0.42];
  s.box(u + iu, v + iv, u + du - iu, v + dv - iv, 0.24, { left: GLASS_DEEP, right: shade(GLASS_DEEP, 0.25), top: lift(c, 0.3) }, 0.42);
}
/** an awning out over a front, in two colours */
function awning(s: Site, u0: number, u1: number, v: number, z: number, a: Col, b: Col, out = 1.1) {
  const stripes: Paint = (x) => ((x >> 2) % 2 ? a : b);
  s.box(u0, v, u1, v + out, 0.3, { left: stripes, right: shade(a, 0.2), top: stripes }, z);
}
/** paving, with a speck here and there */
const paving = (c: Col) => (u: number, v: number) => (Math.floor(u * 4) + Math.floor(v * 4)) % 9 === 0 ? shade(c, 0.05) : c;
const lawn = (u: number, v: number) => ((Math.floor(u * 8) * 7 + Math.floor(v * 8) * 13) % 11 === 0 ? K.park : K.lawn);

/* ---------- places ---------- */

/** a full-service restaurant: two storeys under a striped awning, tables on its terrace */
function restaurant(s: Site) {
  const [wall, trim, wood, band] = [col("#e9d9b8"), col("#f6eedb"), col("#5a4636"), col("#2f5d50")];
  const sign = forkKnife(trim);
  const front: Face = (x, z, w, h) => {
    if (z < 2) return shade(wall, 0.36);
    if (z >= h - 2) return trim;
    if (z < 17) {
      if (x < 3 || x >= w - 3) return wall;
      if (x >= 34 && x < 46) return x === 34 || x === 45 || z > 14 || x === 39 || x === 40 ? wood : z > 4 ? GLASS_DEEP : shade(wood, 0.2);
      return (x - 3) % 15 === 14 || z > 15 || z < 5 ? wood : z > 11 ? lift(GLASS, 0.25) : GLASS;
    }
    if (z >= 20 && z < 31) return mark(sign, x, z, (w - sign.w) >> 1, 21) || (x > 8 && x < w - 9 ? band : wall);
    if (panes(x, z, 7, 33, w - 6, 41, 14, 9, 99, 8)) return z === 40 || (x - 7) % 14 === 4 ? trim : shade(GLASS_DEEP, 0.12);
    return wall;
  };
  const side: Face = (x, z, w, h) => {
    if (z < 2) return shade(wall, 0.36);
    if (z >= h - 2) return trim;
    if (panes(x, z, 8, 5, w - 6, 14, 20, 10, 99, 9) || panes(x, z, 8, 33, w - 6, 41, 20, 10, 99, 8)) return GLASS_DEEP;
    return (z + (x >> 2)) % 4 === 0 ? shade(wall, 0.05) : wall;
  };
  s.flat(rect(0, 0, 13, 10), paving(K.plaza));
  s.flat(rect(0, 0, 13, 1.6), lawn);
  s.box(1.5, 2, 11.5, 8.6, 5.6, { left: lit(front), right: dim(side), top: col("#b9b5aa"), rim: col("#dcd8cd") });
  s.box(7.6, 3.2, 9.4, 4.8, 0.7, { left: STEEL, right: shade(STEEL, 0.2), top: lift(STEEL, 0.2) }, 5.6);
  s.box(3, 3.4, 3.7, 4.1, 1.5, { left: col("#b0563f"), right: col("#8f4433"), top: col("#6d3528") }, 5.6);
  awning(s, 1.5, 11.5, 8.6, 2.1, band, trim);
  for (const u of [2.6, 5.4, 9.1, 11.6]) s.stand(parasol(u === 5.4 || u === 11.6 ? col("#c8553d") : band), u, 9.75);
  s.tree(0.7, 0.8, 3, 1);
  s.tree(12.3, 0.9, 3, 0);
  s.tree(0.8, 6, 2, 2);
}

/** a fast-food counter: one low storey under a red band, a sign on a pole, a car at its window */
function fastFood(s: Site) {
  const [wall, red, yellow] = [col("#f3efe4"), col("#c8473a"), col("#f1c644")];
  const front: Face = (x, z, w, h) => {
    if (z >= h - 7) return z === h - 7 ? yellow : red;
    if (z < 2) return shade(wall, 0.36);
    if (x < 3 || x >= w - 3) return wall;
    if (x >= 28 && x < 38) return x === 28 || x === 37 || x === 32 || x === 33 ? red : z > 3 ? GLASS_DEEP : shade(wall, 0.3);
    return z < 5 ? wall : (x - 3) % 11 === 10 || z > 15 ? col("#8a8f93") : z > 12 ? lift(GLASS, 0.25) : GLASS;
  };
  const side: Face = (x, z, _w, h) => {
    if (z >= h - 7) return z === h - 7 ? yellow : red;
    if (z < 2) return shade(wall, 0.36);
    return x >= 18 && x < 30 && z >= 6 && z < 15 ? (x === 18 || x === 29 || z === 14 ? red : GLASS_DEEP) : wall;
  };
  s.flat(rect(0, 0, 13, 10), paving(K.parking));
  /* the lane round to its window, and the bays in front */
  s.flat(rect(10.4, 0, 13, 10), K.road);
  s.flat(rect(0, 0, 10.4, 1.4), lawn);
  for (const u of [1.2, 3, 4.8, 6.6]) s.flat(rect(u, 8.3, u + 0.12, 10), WHITE);
  s.box(2, 2.4, 10, 7.6, 3, { left: lit(front), right: dim(side), top: col("#d8d4c8"), rim: WHITE });
  s.box(4.6, 3.6, 6.2, 5, 0.6, { left: STEEL, right: shade(STEEL, 0.2), top: lift(STEEL, 0.2) }, 3);
  s.box(10, 4.4, 10.9, 6.4, 0.25, { left: red, right: shade(red, 0.2), top: lift(red, 0.1) }, 2.1);
  car(s, 10.9, 4.3, col("#3f6f9a"), "v");
  car(s, 1.4, 8.5, col("#e9e6df"), "v");
  car(s, 5, 8.5, col("#d9b24a"), "v");
  /* the sign: a board on a pole, by the street */
  const board: Face = (x, z, w, h) => mark(BURGER, x, z, (w - BURGER.w) >> 1, (h - BURGER.h) >> 1) || (x === 0 || x === w - 1 || z === 0 || z === h - 1 ? yellow : red);
  s.box(11.6, 9.2, 11.85, 9.45, 5.4, { left: STEEL, right: shade(STEEL, 0.25) });
  s.box(10.6, 9.15, 12.85, 9.5, 2, { left: lit(board), right: shade(red, 0.25), top: lift(red, 0.15) }, 5.2);
  s.tree(0.8, 0.7, 3, 2);
  s.tree(8.4, 0.7, 2, 0);
}

/** a coffee shop: a small corner house, a cup on its roof */
function coffeeShop(s: Site) {
  const [wall, trim, brown, cream] = [col("#6f9484"), col("#f3ecd9"), col("#6b4a35"), col("#f1e3c4")];
  const sign = cup(cream, lift(brown, 0.5));
  const front: Face = (x, z, w, h) => {
    if (z < 2) return shade(wall, 0.4);
    if (z >= h - 2) return trim;
    if (z < 17) {
      if (x < 3 || x >= w - 3) return wall;
      if (x >= 6 && x < 17) return x === 6 || x === 16 || z > 14 ? trim : z > 3 ? GLASS_DEEP : brown;
      return x < 21 ? wall : (x - 21) % 13 === 12 || z > 15 || z < 5 ? trim : z > 11 ? lift(GLASS, 0.3) : GLASS;
    }
    if (z >= 20 && z < 31) return mark(sign, x, z, (w - sign.w) >> 1, 21) || (x > 6 && x < w - 7 ? brown : wall);
    if (panes(x, z, 8, 33, w - 6, 41, 16, 9, 99, 8)) return z === 40 || (x - 8) % 16 === 4 ? trim : shade(GLASS_DEEP, 0.1);
    return (z & 3) === 0 ? shade(wall, 0.07) : wall;
  };
  const side: Face = (x, z, w, h) => {
    if (z < 2) return shade(wall, 0.4);
    if (z >= h - 2) return trim;
    if (panes(x, z, 7, 5, w - 5, 15, 18, 11, 99, 10) || panes(x, z, 7, 33, w - 5, 41, 18, 11, 99, 8)) return GLASS_DEEP;
    return (z & 3) === 0 ? shade(wall, 0.07) : wall;
  };
  s.flat(rect(0, 0, 13, 10), paving(K.plaza));
  s.flat(rect(0, 0, 13, 2), lawn);
  s.flat(rect(0, 2, 2.2, 10), lawn);
  s.box(2.8, 2.6, 10.6, 8.6, 5.6, { left: lit(front), right: dim(side), top: col("#aba79d"), rim: col("#d5d1c6") });
  awning(s, 5.3, 10.6, 8.6, 2.1, brown, cream);
  /* the cup: a drum of white, coffee in it, a handle, steam */
  s.drum(6.4, 5.4, 9, 1.5, col("#f4f1ea"), col("#5a3b29"), 5.6);
  const [cx, cy] = s.at(6.4, 5.4, 5.6);
  for (const [dx, dy] of [[10, -7], [11, -6], [12, -5], [12, -4], [11, -3], [10, -2], [11, -8], [13, -6], [13, -4]]) s.px.put(cx + dx, cy + dy - 2, col("#f4f1ea"), s.near(6.4, 5.4) + 0.03);
  for (const [dx, dy] of [[-3, -18], [-2, -19], [-3, -20], [-4, -21], [-3, -22], [3, -19], [4, -20], [3, -21], [2, -22], [3, -23]]) s.px.put(cx + dx, cy + dy, WHITE, s.near(6.4, 5.4) + 0.03);
  for (const u of [6.4, 9.4]) s.stand(parasol(u === 6.4 ? brown : col("#d9a441")), u, 9.75);
  s.tree(1.1, 3.6, 3, 0);
  s.tree(1.1, 7.4, 2, 1);
  s.tree(11.9, 1, 3, 2);
}

/** a bar: three storeys of dark brick, its ground floor lit, a glass in lights over the door */
function bar(s: Site) {
  const [brick, dark, neon] = [col("#8f5340"), col("#343b41"), col("#ee5a9a")];
  const sign = glass(neon, col("#ffd1e6"));
  const front: Face = (x, z, w, h) => {
    if (z < 2) return shade(dark, 0.3);
    if (z >= h - 3) return shade(brick, 0.25);
    if (z < 18) {
      if (x >= 30 && x < 41) return x === 30 || x === 40 || z > 15 ? col("#6b4a35") : z > 9 ? WARM : col("#4d3526");
      return panes(x, z, 5, 6, w - 4, 14, 13, 8, 99, 8) && !(x >= 26 && x < 45) ? ((x - 5) % 13 === 3 || z === 9 ? dark : WARM) : dark;
    }
    if (z >= 20 && z < 31) {
      const m = mark(sign, x, z, (w - sign.w) >> 1, 22);
      return m || (x > 22 && x < w - 23 ? col("#1f2529") : brick);
    }
    if (panes(x, z, 6, 34, w - 5, h - 5, 13, 7, 14, 9)) return (x * 7 + z) % 5 < 2 ? WARM : shade(GLASS_DEEP, 0.35);
    return (z % 3 === 0 && (x + ((z / 3) & 1) * 3) % 6 !== 0) || z % 3 !== 0 ? ((z % 3 === 0 ? shade(brick, 0.1) : brick)) : shade(brick, 0.2);
  };
  const side: Face = (x, z, w, h) => {
    if (z < 2) return shade(dark, 0.3);
    if (z >= h - 3) return shade(brick, 0.25);
    if (panes(x, z, 7, 6, w - 6, 14, 17, 8, 99, 8) || panes(x, z, 7, 34, w - 6, h - 5, 17, 8, 14, 9)) return (x + z) % 4 < 2 ? WARM : shade(GLASS_DEEP, 0.35);
    return z % 3 === 0 ? shade(brick, 0.1) : brick;
  };
  s.flat(rect(0, 0, 13, 10), paving(K.lot));
  s.box(2, 2, 11, 8.8, 8, { left: lit(front), right: dim(side), top: col("#7a7f83"), rim: col("#a2a6a8") });
  s.box(3, 3, 5, 4.6, 0.8, { left: STEEL, right: shade(STEEL, 0.2), top: lift(STEEL, 0.2) }, 8);
  s.box(8.4, 3.2, 9, 3.8, 1.6, { left: col("#b0563f"), right: col("#8f4433"), top: col("#6d3528") }, 8);
  /* barrels by the door, a string of lights along the front */
  for (const u of [4.2, 5.1, 8.7]) s.drum(u, 9.3, 3, 0.75, col("#9a6a43"), col("#c49a6c"));
  const [x0, y0] = s.at(2, 8.8, 2.35);
  for (let i = 0; i < 72; i += 4) s.px.put(x0 + i, y0 + (i >> 1) + ((i >> 2) % 3 === 1 ? 1 : 0), i % 8 ? WARM : neon, s.near(11, 8.8) + 0.2);
  s.tree(0.9, 1.2, 3, 2);
  s.tree(12.2, 1.4, 2, 1);
}

/** a hotel: a tall slab of rooms over a lobby, its name on the roof, a cab at the door */
function hotel(s: Site) {
  const [stone, trim, red] = [col("#e6dccb"), col("#f5efe2"), col("#b5483d")];
  const name = word("HOTEL", WARM, 2);
  const rooms =
    (bay: number): Face =>
    (x, z, w, h) => {
      if (z >= h - 3) return trim;
      if (x < 3 || x >= w - 3) return stone;
      return panes(x, z, 5, 4, w - 4, h - 5, bay, bay - 4, 12, 8) ? ((x * 3 + Math.floor(z / 12) * 5) % 7 < 2 ? WARM : z % 12 > 9 ? lift(GLASS, 0.2) : GLASS_DEEP) : (z - 4) % 12 === 10 ? shade(stone, 0.08) : stone;
    };
  const lobby: Face = (x, z, w, h) => {
    if (z < 2) return shade(stone, 0.36);
    if (z >= h - 3) return trim;
    if (x >= 36 && x < 50) return x === 36 || x === 49 || x === 42 || x === 43 ? col("#8a6d3b") : GLASS_DEEP;
    return x < 3 || x >= w - 3 || (x - 3) % 12 === 11 ? stone : z > 12 ? lift(GLASS, 0.3) : GLASS;
  };
  const board: Face = (x, z, w, h) => mark(name, x, z, (w - name.w + 2) >> 1, (h - name.h) >> 1) || col("#2c3a42");
  s.flat(rect(0, 0, 13, 10), paving(K.plaza));
  s.box(1.2, 1.6, 12, 9, 2.4, { left: lit(lobby), right: dim(lobby), top: col("#cbc7bc"), rim: trim });
  s.box(2.6, 2.4, 11, 8, 13, { left: lit(rooms(11)), right: dim(rooms(13)), top: col("#bbb7ac"), rim: trim }, 2.4);
  s.box(3.2, 7.5, 10.4, 7.8, 2, { left: lit(board), right: col("#1f2a30"), top: col("#3a4850") }, 15.4);
  s.box(5.2, 3.4, 7.4, 5.2, 0.9, { left: STEEL, right: shade(STEEL, 0.2), top: lift(STEEL, 0.2) }, 15.4);
  /* the canopy over the door, and the cab under it */
  s.box(5.2, 9, 8.6, 10.4, 0.3, { left: red, right: shade(red, 0.22), top: lift(red, 0.12) }, 2);
  s.box(5.3, 10.15, 5.5, 10.35, 2, { left: STEEL, right: shade(STEEL, 0.2) });
  s.box(8.3, 10.15, 8.5, 10.35, 2, { left: STEEL, right: shade(STEEL, 0.2) });
  for (const u of [1.6, 3.4, 10.2, 12]) s.tree(u, 9.6, 1, u > 6 ? 1 : 0);
}

/** a hospital: a white block with bands of window, a cross on it, a pad on its roof, an ambulance at its wing */
function hospital(s: Site) {
  const [wall, band, red] = [col("#f1f2ef"), col("#7fb3c4"), col("#d9473f")];
  const sign = cross(red);
  const ward: Face = (x, z, w, h) => {
    if (z < 2) return shade(wall, 0.3);
    if (z >= h - 13 && z < h - 2 && x >= w - 17 && x < w - 4) return mark(sign, x, z, w - 15, h - 12) || WHITE;
    if (z >= h - 2) return col("#dfe2de");
    return x > 2 && x < w - 3 && z > 4 && (z - 5) % 11 < 6 ? ((x - 3) % 9 === 8 ? wall : (z - 5) % 11 > 3 ? lift(band, 0.25) : band) : wall;
  };
  const wing: Face = (x, z, w, h) => {
    if (z < 2) return shade(wall, 0.3);
    if (z >= h - 2) return col("#dfe2de");
    if (x >= 6 && x < 20 && z < 15) return x === 6 || x === 19 || z === 14 ? red : GLASS_DEEP;
    return panes(x, z, 4, 18, w - 3, 25, 9, 6, 99, 7) ? band : wall;
  };
  s.flat(rect(0, 0, 13, 10), paving(K.walk));
  s.flat(rect(0, 0, 13, 1.4), lawn);
  s.box(1.2, 1.8, 8.6, 8.8, 9.5, { left: lit(ward), right: dim(ward), top: col("#cfd2ce"), rim: WHITE });
  s.box(8.6, 3.6, 12.4, 8.8, 3.6, { left: lit(wing), right: dim(wing), top: col("#c5c8c4"), rim: WHITE });
  /* the pad: a ring and its letter */
  const [px0, py0] = s.at(4.9, 5.3, 9.5);
  s.px.oval(px0, py0, 22, 11, (dx, dy) => (dx * dx + dy * dy > 0.72 ? col("#f1c644") : col("#9aa19f")), s.near(8.6, 8.8) + 0.01);
  s.px.lay(word("H", WHITE, 2), px0 - 3, py0 - 5);
  /* the bay: a canopy, an ambulance under it */
  s.box(8.8, 8.8, 12.2, 10.2, 0.25, { left: red, right: shade(red, 0.22), top: lift(red, 0.12) }, 2);
  car(s, 9.6, 9.05, col("#f4f4f0"));
  const [ax, ay] = s.at(11.3, 9.85, 0.3);
  s.px.rect(ax - 12, ay - 3, 9, 1, red, s.near(11.3, 9.85) + 0.3);
  s.tree(0.8, 0.7, 3, 0);
  s.tree(11.6, 0.8, 3, 1);
  s.tree(0.7, 9.4, 1, 2);
}

/** an office: glass from the pavement up, a garden on its roof */
function office(s: Site) {
  const [frame, lit0, deep] = [col("#dfe5e6"), col("#93c9ce"), col("#62a8b1")];
  const wall: Face = (x, z, w, h) => {
    if (z < 2) return shade(frame, 0.35);
    if (z >= h - 2 || x < 2 || x >= w - 2) return frame;
    if (z < 14) return x >= 30 && x < 40 ? (x === 34 || x === 35 ? frame : GLASS_DEEP) : (x - 2) % 14 === 13 ? frame : GLASS;
    return (z - 14) % 9 === 0 ? frame : (x - 2) % 7 === 6 ? mix(lit0, deep, 0.6) : (x * 5 + Math.floor((z - 14) / 9) * 3) % 11 < 2 ? WARM : (z - 14) % 9 > 5 ? lit0 : deep;
  };
  s.flat(rect(0, 0, 13, 10), paving(K.plaza));
  s.box(2.2, 2, 11, 8.6, 9.6, { left: lit(wall), right: dim(wall), top: col("#bfc5c2"), rim: WHITE });
  s.flat(rect(3, 2.8, 7, 6), K.park, 9.6);
  s.box(8, 3, 10, 5, 0.8, { left: STEEL, right: shade(STEEL, 0.2), top: lift(STEEL, 0.2) }, 9.6);
  for (const [u, v] of [[3.8, 3.6], [5.6, 4.6], [4.4, 5.3]]) s.stand(TREES[1][1], u, v, 9.6);
  for (const u of [1.2, 12]) s.tree(u, 9.4, 2, 0);
  s.tree(0.9, 0.9, 3, 2);
}

/** a thing with upright sides: its outline on the ground, from one height to another */
function prism(s: Site, outline: readonly Pt[], z0: number, z1: number, wall: Col, top: Col | ((u: number, v: number) => Col)) {
  const mid = outline.reduce((m, [u, v]) => m + u + v, 0) / outline.length;
  outline.forEach(([u, v], i) => {
    const [p, q] = outline[(i + 1) % outline.length];
    if ((u + v + p + q) / 2 <= mid) return;
    /* a side that looks left is the lighter */
    const left = Math.abs(p - u) > Math.abs(q - v);
    s.px.poly([s.at(u, v, z0), s.at(p, q, z0), s.at(p, q, z1), s.at(u, v, z1)], left ? wall : shade(wall, 0.22), Math.max(s.near(u, v), s.near(p, q)));
  });
  s.flat(outline, top, z1);
}

/** a boatyard: a hull on the stocks with its ribs showing, a shed, a crane, a finished boat on the water */
function boatyard(s: Site) {
  const [wood, pale, hullC] = [col("#a8773f"), col("#d6b889"), col("#f1ede2")];
  s.flat(rect(0, 0, 13, 10), paving(K.quay));
  s.flat(rect(0, 6.6, 13, 10), (u, v) => ((Math.floor(u * 8) + Math.floor(v * 16) * 3) % 23 === 0 ? K.waterPale : (Math.floor(u * 4) + Math.floor(v * 8)) % 13 === 0 ? K.waterDeep : K.water));
  s.flat(rect(0, 6.3, 13, 6.6), col("#9c9a92"));
  /* the slip down into the water */
  s.flat(rect(4.4, 5.6, 8.6, 8.2), (_u, v) => (Math.floor(v * 6) % 2 ? col("#b8b6ae") : col("#a9a79f")));
  /* the shed, and timber stacked beside it */
  const shed: Face = (x, z, w) => (z < 2 ? shade(col("#c9cfd2"), 0.3) : x > w * 0.3 && x < w * 0.7 && z < 14 ? col("#56636b") : x % 5 === 2 ? col("#b9c0c4") : col("#c9cfd2"));
  s.box(0.6, 0.6, 5, 3.4, 2.2, { left: lit(shed), right: shade(col("#c9cfd2"), 0.2) });
  s.roof(0.6, 0.6, 5, 3.4, 2.2, 1.1, "u", { slope: col("#6f8fa6"), far: col("#56738a"), gable: shade(col("#c9cfd2"), 0.2) });
  for (let k = 0; k < 3; k++) s.box(0.7, 4.2 + k * 0.05, 3.4, 5.3 - k * 0.25, 0.22, { left: pale, right: shade(pale, 0.25), top: lift(pale, 0.15) }, k * 0.22);
  /* the hull on its stocks: planked sides, open above, its ribs across */
  const hull: Pt[] = [[5.2, 2.5], [10.2, 2.5], [12.3, 3.55], [10.2, 4.6], [5.2, 4.6]];
  for (const u of [6, 8, 10]) s.box(u, 2.3, u + 0.35, 4.8, 0.5, { left: shade(wood, 0.3), right: shade(wood, 0.45), top: shade(wood, 0.2) });
  prism(s, hull, 0.5, 1.9, wood, shade(wood, 0.42));
  for (const z of [0.95, 1.4]) s.px.line(...s.at(5.2, 4.6, z), ...s.at(10.2, 4.6, z), shade(wood, 0.18), s.near(10.2, 4.6) + 0.01);
  for (let u = 5.7; u < 10.4; u += 0.75) s.flat(rect(u, 2.62, u + 0.2, 4.48), pale, 1.9);
  s.flat([[5.2, 2.5], [10.2, 2.5], [12.3, 3.55], [12.05, 3.55], [10.1, 2.68], [5.2, 2.68]], lift(wood, 0.2), 1.9);
  s.flat([[5.2, 4.42], [10.1, 4.42], [12.05, 3.55], [12.3, 3.55], [10.2, 4.6], [5.2, 4.6]], lift(wood, 0.2), 1.9);
  /* the crane: a post and its arm out over the hull */
  const yellow = col("#e2b33c");
  s.box(11, 0.8, 11.5, 1.3, 5.4, { left: yellow, right: shade(yellow, 0.25), top: yellow });
  s.box(7.4, 0.9, 11.9, 1.2, 0.3, { left: yellow, right: shade(yellow, 0.25), top: lift(yellow, 0.2) }, 5.1);
  const [hx, hy] = s.at(8, 1.05, 5.1);
  s.px.line(hx, hy, hx, hy + 17, INK, s.near(8, 3) + 0.5);
  /* a finished boat, afloat */
  const boat: Pt[] = [[1.2, 7.8], [4.6, 7.8], [6, 8.5], [4.6, 9.2], [1.2, 9.2]];
  prism(s, boat, 0.05, 0.7, hullC, col("#c9a878"));
  s.px.line(...s.at(1.2, 9.2, 0.5), ...s.at(4.6, 9.2, 0.5), col("#3f6f9a"), s.near(4.6, 9.2) + 0.01);
  s.box(1.9, 8.05, 3.6, 8.95, 0.8, { left: (a, z) => (z > 1 && z < 5 && a % 5 > 1 ? GLASS_DEEP : hullC), right: shade(hullC, 0.2), top: col("#3f6f9a") }, 0.7);
  s.tree(12.2, 0.7, 2, 1);
}

/** a farm: a red barn and its silo, a field in rows, a tractor, bales */
function farm(s: Site) {
  const [red, trim, green] = [col("#b9503f"), col("#f3ecd9"), col("#4f8d55")];
  s.flat(rect(0, 0, 13, 10), (u, v) => ((Math.floor(u * 8) * 5 + Math.floor(v * 8) * 3) % 17 === 0 ? K.grassDeep : K.grass));
  /* the field: rows of a crop on turned earth */
  s.flat(rect(0.4, 5, 12.6, 9.7), (u) => (Math.floor(u * 3.2) % 2 ? col("#c9b58f") : col("#8fb86a")));
  s.flat(rect(0.4, 4.6, 12.6, 5), col("#d9cfae"));
  const barn: Face = (x, z, w) => (z < 2 ? shade(red, 0.3) : x > w * 0.32 && x < w * 0.68 && z < 13 ? (x === Math.floor(w / 2) || z === 12 ? trim : shade(red, 0.35)) : x % 4 === 0 ? shade(red, 0.1) : red);
  s.box(0.8, 0.7, 6.2, 3.9, 2.3, { left: lit(barn), right: dim((x, z, w) => (z > 9 && z < 15 && Math.abs(x - w / 2) < 4 ? trim : x % 4 === 0 ? shade(red, 0.1) : red)) });
  s.roof(0.8, 0.7, 6.2, 3.9, 2.3, 1.5, "u", { slope: col("#7b6b59"), far: col("#62554a"), gable: shade(red, 0.2) });
  /* the silo, with its cap */
  s.drum(7.9, 1.9, 8, 4.2, col("#dfe3e4"), col("#aab3b8"));
  const [sx, sy] = s.at(7.9, 1.9, 4.2);
  s.px.oval(sx, sy - 3, 8, 5, (dx) => (dx < -0.3 ? WHITE : dx > 0.4 ? col("#9aa3a8") : col("#c9d0d3")), s.near(7.9, 1.9) + 0.03);
  /* a tractor on the headland: a body, a cab, two wheels */
  s.box(9.6, 3.2, 11.4, 4, 0.5, { left: green, right: shade(green, 0.25), top: lift(green, 0.15) }, 0.35);
  s.box(9.6, 3.2, 10.5, 4, 0.75, { left: (a, z) => (z > 0 && a > 0 && a < 6 ? GLASS_DEEP : INK), right: shade(GLASS_DEEP, 0.3), top: green }, 0.85);
  for (const [u, r] of [[10, 4], [11.1, 3]] as const) {
    const [wx, wy] = s.at(u, 4.02, 0);
    s.px.oval(wx, wy - r, r, r, (dx, dy) => (dx * dx + dy * dy < 0.16 ? col("#d9b24a") : INK), s.near(u, 4.02) + 0.3);
  }
  for (const [u, v] of [[11.6, 1.2], [12.2, 2.1], [10.9, 1.9]]) s.drum(u, v, 4, 0.45, col("#e0c878"), col("#eed99a"));
  s.tree(0.5, 4.3, 2, 0);
  s.tree(6.9, 3.9, 3, 1);
}

export type PlaceName = "restaurant" | "fastFood" | "coffeeShop" | "bar" | "hotel" | "hospital" | "office" | "boatyard" | "farm";
export const PLACES: Record<PlaceName, (s: Site) => void> = { restaurant, fastFood, coffeeShop, bar, hotel, hospital, office, boatyard, farm };

/** one of the places, on a scene's own ground: its lot's far corner at (U, V) there */
export const place = (px: Px, iso: Iso, name: PlaceName, U: number, V: number) => PLACES[name](site(px, iso, U, V));

/* ---------- objects ---------- */

/** a ghost of a thing: its own shape in pale greys, for one that is not there yet */
export const ghost = (c: Col): Col => {
  const y = ((c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11) / 255;
  return mix(col("#c9d1d3"), col("#eef1f1"), Math.min(1, Math.max(0, (y - 0.25) * 1.5)));
};

function soap(s: Site) {
  const pink = col("#efbfc9");
  const m = s.iso.tw / STEP;
  s.box(0, 0, 5, 3.2, 1.3, { left: pink, right: shade(pink, 0.18), top: lift(pink, 0.35), rim: lift(pink, 0.6) });
  s.flat(rect(0.8, 0.7, 4.2, 2.5), lift(pink, 0.18), 1.3);
  s.flat(rect(1.2, 1.05, 3.8, 2.15), lift(pink, 0.4), 1.3);
  const [x, y] = s.at(2.5, 1.6, 1.3);
  for (const [dx, dy, r] of [[14, -22, 6], [25, -15, 4], [6, -31, 4], [20, -32, 3], [-12, -20, 3]])
    s.px.oval(x + dx * m, y + dy * m, r * m, r * m, (a, b) => (a * a + b * b > (m > 1 ? 0.72 : 0.55) ? col("#9fcfe0") : a < -0.1 && b < -0.1 && a * a + b * b > 0.12 ? WHITE : col("#dff1f6")), 99);
}
function corn(s: Site) {
  /* an ear lying along the ground's own slope: kernels in rows, the husk folded back at its foot */
  const m = s.iso.tw / STEP;
  const [x0, y0] = s.at(0, 0);
  const [L, R] = [27 * m, 9.5 * m];
  const [ca, sa] = [Math.cos(-0.52), Math.sin(-0.52)];
  const to = (t: number, w: number): [number, number] => [x0 + t * m * ca - w * m * sa, y0 + t * m * sa + w * m * ca];
  const [yel, gold, green] = [col("#f2cf4f"), col("#d9a531"), col("#7fae5a")];
  const grain = m > 1 ? 4 : 3;
  for (let y = y0 - 40 * m; y < y0 + 40 * m; y++)
    for (let x = x0 - 40 * m; x < x0 + 40 * m; x++) {
      const [dx, dy] = [x - x0, y - y0];
      const [t, w] = [dx * ca + dy * sa, -dx * sa + dy * ca];
      const r = R * Math.sqrt(Math.max(0, 1 - (Math.abs(t) / L) ** 2.6));
      if (Math.abs(w) > r || Math.abs(t) > L) continue;
      const row = Math.floor((w + 400) / grain);
      const along = t + 600 + (row % 2) * (grain / 2);
      const edge = (w + 400) % grain < 1 || along % grain < 1;
      s.px.put(x, y, edge ? gold : w < -r * 0.45 ? lift(yel, 0.35) : w > r * 0.5 ? shade(yel, 0.14) : (Math.floor(along / grain) + row) % 5 === 0 ? lift(yel, 0.18) : yel, 5);
    }
  s.px.poly([to(-36, 0), to(-28, -12.5), to(-4, -15.5), to(-15, -2)], lift(green, 0.12), 6);
  s.px.poly([to(-36, 0), to(-28, 12.5), to(-2, 16.5), to(-14, 2)], shade(green, 0.14), 6);
  s.px.poly([to(-36, 0), to(-25, -4), to(-12, 0), to(-25, 4)], green, 7);
  s.px.poly([to(-41, -1.5), to(-35, -1.5), to(-35, 1.5), to(-41, 1.5)], shade(green, 0.3), 7);
}
function fork(s: Site) {
  /* lying on the ground, its tines toward the eye: a dark copy under it is its thickness */
  const silver = col("#cdd5d9");
  for (const [z, c] of [[0, col("#8b969c")], [0.25, silver]] as const) {
    s.flat([[0, -0.3], [3.4, -0.42], [3.4, 0.42], [0, 0.3]], c, z);
    s.flat([[3.4, -0.42], [4.3, -1.05], [5.1, -1.05], [5.1, 1.05], [4.3, 1.05], [3.4, 0.42]], c, z);
    for (const v of [-1.05, -0.47, 0.11, 0.69]) s.flat(rect(5.1, v, 7.2, v + 0.36), c, z);
  }
  s.flat(rect(0.4, -0.08, 4.5, 0.08), WHITE, 0.25);
}
function lamp(s: Site) {
  const [x, y] = s.at(0, 0);
  const [brass, shadeC] = [col("#b98b2c"), col("#f3dfa2")];
  s.px.oval(x, y, 13, 6, (dx) => (dx < -0.3 ? lift(col("#3f6068"), 0.2) : col("#3f6068")), 1);
  s.px.oval(x, y - 2, 11, 5, col("#52757d"), 2);
  s.px.rect(x - 1, y - 34, 3, 32, brass, 3);
  s.px.rect(x - 1, y - 34, 1, 32, lift(brass, 0.35), 3);
  /* the shade: wider at its foot, lit from inside */
  for (let j = 0; j < 26; j++) {
    const half = Math.round(8 + (j / 25) * 13);
    for (let i = -half; i <= half; i++) s.px.put(x + i, y - 60 + j, i < -half * 0.45 ? lift(shadeC, 0.4) : i > half * 0.5 ? shade(shadeC, 0.16) : j > 21 ? lift(shadeC, 0.55) : shadeC, 4);
  }
  s.px.oval(x, y - 34, 21, 4, lift(shadeC, 0.7), 5);
  s.px.oval(x, y - 60, 8, 2, shade(shadeC, 0.25), 5);
}
function robot(s: Site) {
  const [body, head, dark] = [col("#b9c7cd"), col("#d3dde1"), col("#4a5a63")];
  for (const u of [0.7, 2.4]) s.box(u, 0.9, u + 1, 2.1, 1.4, { left: dark, right: shade(dark, 0.25), top: dark });
  const chest: Face = (x, z, w, h) => (x > 5 && x < w - 6 && z > 6 && z < h - 5 ? (z > h - 11 && (x - 7) % 5 < 3 ? [col("#e76565"), col("#f1c644"), col("#7be0a0")][Math.floor((x - 7) / 5) % 3] : z < 12 && x % 2 ? lift(dark, 0.2) : dark) : body);
  s.box(-0.25, 1.1, 0.4, 2, 2.3, { left: lift(dark, 0.25), right: dark, top: lift(dark, 0.3) }, 1.8);
  s.box(0.4, 0.6, 3.7, 2.5, 3, { left: lit(chest), right: shade(body, 0.2), top: lift(body, 0.25), rim: WHITE }, 1.4);
  s.box(3.7, 1.1, 4.35, 2, 2.3, { left: lift(dark, 0.25), right: dark, top: lift(dark, 0.3) }, 1.8);
  const face: Face = (x, z, w, h) => (z > h - 11 && z < h - 4 && (Math.abs(x - 6) < 2.5 || Math.abs(x - (w - 7)) < 2.5) ? col("#f1c644") : z === 4 && x > 5 && x < w - 6 ? dark : head);
  s.box(0.9, 0.9, 3.2, 2.3, 2, { left: lit(face), right: shade(head, 0.2), top: lift(head, 0.35), rim: WHITE }, 4.4);
  const [ax, ay] = s.at(2.05, 1.6, 6.4);
  s.px.rect(ax, ay - 9, 1, 9, dark, 9);
  s.px.oval(ax, ay - 10, 2, 2, col("#e76565"), 9);
}
function clock(s: Site) {
  const [red, cream, dark] = [col("#c8554a"), col("#f6f0df"), col("#2f3a42")];
  for (const u of [0.3, 2.7]) s.box(u, 0.4, u + 0.45, 0.9, 0.4, { left: dark, right: dark });
  const dial: Face = (x, z, w, h) => {
    const [dx, dz] = [x - (w - 1) / 2, z - (h - 1) / 2];
    const d = Math.hypot(dx, dz);
    if (d > 11.5) return red;
    if (d > 10) return lift(red, 0.45);
    if ((Math.abs(dx) < 0.6 && dz >= 0 && dz < 8) || (Math.abs(dz - dx * 0.5) < 0.7 && dx >= 0 && dx < 6)) return dark;
    return d > 8 && (Math.abs(dx) < 0.6 || Math.abs(dz) < 0.6) ? dark : cream;
  };
  s.box(0, 0, 3.4, 1.3, 3.3, { left: lit(dial), right: shade(red, 0.22), top: lift(red, 0.2), rim: lift(red, 0.5) }, 0.4);
  /* two bells and the hammer between them */
  for (const u of [0.75, 2.65]) {
    const [bx, by] = s.at(u, 0.65, 3.7);
    s.px.oval(bx, by - 3, 6, 4, (dx) => (dx < -0.2 ? WHITE : col("#c2cbd0")), 20);
  }
  const [hx, hy] = s.at(1.7, 0.65, 3.7);
  s.px.rect(hx, hy - 8, 1, 7, dark, 20);
  s.px.rect(hx - 2, hy - 9, 5, 2, dark, 20);
}
function camera(s: Site) {
  const [grip, top] = [col("#3d464d"), col("#cfd6da")];
  const front: Face = (x, z, w, h) => {
    const d = Math.hypot(x - w * 0.46, z - h * 0.42);
    if (d < 4) return x < w * 0.46 && z > h * 0.42 ? col("#b7d9e6") : col("#3f6f9a");
    if (d < 7) return col("#1f2529");
    if (d < 9.5) return lift(top, 0.2);
    if (z >= h - 6) return x > w - 12 && x < w - 4 && z < h - 1 ? GLASS_DEEP : x > 3 && x < 9 && z < h - 1 ? WARM : top;
    return (x + z) % 3 === 0 ? lift(grip, 0.08) : grip;
  };
  s.box(0, 0, 4.4, 1.6, 2.7, { left: lit(front), right: shade(grip, 0.25), top, rim: WHITE });
  s.box(1.3, 0.3, 3, 1.3, 0.55, { left: top, right: shade(top, 0.2), top: lift(top, 0.4) }, 2.7);
  s.box(3.5, 0.5, 4, 1, 0.25, { left: col("#c8473a"), right: col("#a5382e"), top: col("#e76565") }, 2.7);
}
function toaster(s: Site) {
  const [red, chrome, bread] = [col("#c9584b"), col("#d9dfe2"), col("#e6bd78")];
  const front: Face = (_x, z, _w, h) => (z < 3 ? col("#2f3a42") : z > h - 5 ? chrome : z > h - 9 && z < h - 6 ? lift(red, 0.3) : red);
  const side: Face = (x, z, w, h) => (z < 3 ? col("#2f3a42") : z > h - 5 ? chrome : x > w - 9 && x < w - 5 && z > 5 && z < h - 7 ? (z > h - 13 ? col("#1f2529") : col("#3a2826")) : Math.hypot(x - 6, z - 8) < 2.6 ? chrome : red);
  s.box(0, 0, 4.6, 2.4, 2.7, { left: lit(front), right: dim(side), top: chrome, rim: WHITE });
  for (const v of [0.5, 1.45]) {
    s.flat(rect(0.6, v, 4, v + 0.45), col("#2f3a42"), 2.7);
    s.box(0.9, v + 0.08, 3.7, v + 0.37, 1, { left: (a, z, w, h) => (z > h - 3 || a < 2 || a > w - 3 ? col("#a8713a") : bread), right: col("#a8713a"), top: col("#b98042") }, 2.6);
  }
}
function forklift(s: Site) {
  const [yellow, dark, crate] = [col("#e2b33c"), col("#2f3a42"), col("#c9a878")];
  s.box(0, 0.1, 3.6, 2, 1.35, { left: (a, z, w) => (z < 2 ? dark : a > w - 9 ? shade(yellow, 0.3) : yellow), right: shade(yellow, 0.22), top: lift(yellow, 0.2) }, 0.45);
  /* the guard over the seat */
  for (const [u, v] of [[0.5, 0.25], [2.5, 0.25], [0.5, 1.75], [2.5, 1.75]]) s.box(u, v, u + 0.16, v + 0.16, 1.7, { left: dark, right: dark }, 1.8);
  s.box(0.4, 0.15, 2.8, 2, 0.14, { left: dark, right: dark, top: lift(dark, 0.2) }, 3.5);
  s.box(1.2, 0.7, 1.9, 1.5, 0.7, { left: col("#4a5a63"), right: col("#3d4a52"), top: col("#56666f") }, 1.8);
  /* the mast, the forks, and what they carry */
  for (const v of [0.3, 1.6]) s.box(3.6, v, 3.85, v + 0.25, 4.4, { left: lift(dark, 0.15), right: dark, top: dark }, 0.2);
  s.box(3.6, 0.3, 3.85, 1.85, 0.2, { left: dark, right: dark, top: dark }, 4.4);
  for (const v of [0.35, 1.5]) s.box(3.85, v, 6, v + 0.3, 0.14, { left: STEEL, right: shade(STEEL, 0.3), top: lift(STEEL, 0.2) }, 0.95);
  s.box(4, 0.15, 5.8, 2, 1.3, { left: (a, z, _w, h) => (a % 6 === 0 || z === 0 || z === h - 1 ? shade(crate, 0.22) : crate), right: (a, z, _w, h) => (a % 6 === 0 || z === 0 || z === h - 1 ? shade(crate, 0.4) : shade(crate, 0.2)), top: lift(crate, 0.15) }, 1.1);
  for (const [u, r] of [[0.75, 5], [2.9, 5]] as const) {
    const [wx, wy] = s.at(u, 2.02);
    s.px.oval(wx, wy - r + 1, r, r, (dx, dy) => (dx * dx + dy * dy < 0.2 ? STEEL : dark), s.near(u, 2.02) + 0.4);
  }
}
/** a patient monitor on its stand: the medical device */
function monitor(s: Site) {
  const [shell, screen, green] = [col("#e6ecee"), col("#14323b"), col("#7be0a0")];
  const m = s.iso.tw / STEP;
  s.box(0.5, 0.5, 2.5, 1.9, 0.2, { left: col("#56666f"), right: col("#4a5a63"), top: col("#6b7b84") });
  s.box(1.38, 1.08, 1.62, 1.32, 3, { left: STEEL, right: shade(STEEL, 0.25) }, 0.2);
  /* the heartbeat: a level line with a spike in every stretch, and a slower wave under it */
  const BEAT = [0, 0, 0, 0, 1, 2, 1, 0, 3, 7, -4, 1, 0, 0];
  const front: Face = (x, z, w, h) => {
    const rim = 2 * m;
    if (x < rim || x >= w - rim || z < rim || z >= h - rim) return shell;
    if (x >= w - rim - 5 * m) return Math.floor(z / (2 * m)) % 2 ? col("#f1c644") : screen;
    const [i, base] = [(x - rim) % BEAT.length, Math.round(h * 0.6)];
    const [here, next] = [base + BEAT[i] * m, base + BEAT[(i + 1) % BEAT.length] * m];
    if (z >= Math.min(here, next) && z <= Math.max(here, next) && z < here + m) return green;
    return Math.abs(z - Math.round(h * 0.28 + Math.sin(x / (2.2 * m)) * 1.6 * m)) < m * 0.6 ? col("#7fc8e0") : screen;
  };
  s.box(0.1, 0.8, 2.9, 1.6, 2.1, { left: lit(front), right: shade(shell, 0.2), top: lift(shell, 0.4), rim: WHITE }, 2.9);
  /* the drip beside it: a pole, a bag, its line */
  const [bx, by] = s.at(3.4, 1.2);
  s.px.rect(bx, by - 46 * m, m, 46 * m, STEEL, 30);
  s.px.rect(bx - 4 * m, by - 46 * m, 9 * m, m, STEEL, 30);
  s.px.rect(bx - 6 * m, by - 44 * m, 5 * m, 9 * m, col("#bfe3ef"), 30);
  s.px.rect(bx - 6 * m, by - 39 * m, 5 * m, 4 * m, col("#8fc7dd"), 30);
  s.px.line(bx - 4 * m, by - 35 * m, bx - 4 * m, by - 22 * m, col("#8fc7dd"), 30, m);
}

export type ObjectName = "corn" | "soap" | "fork" | "lamp" | "robot" | "clock" | "camera" | "toaster" | "forklift" | "monitor";
const OBJECTS: Record<ObjectName, (s: Site) => void> = { corn, soap, fork, lamp, robot, clock, camera, toaster, forklift, monitor };

/** a painting cut down to what is painted on it */
function cut(from: Px): Px {
  let [x0, y0, x1, y1] = [from.w, from.h, 0, 0];
  for (let y = 0; y < from.h; y++)
    for (let x = 0; x < from.w; x++)
      if (from.d[y * from.w + x]) {
        x0 = Math.min(x0, x);
        y0 = Math.min(y0, y);
        x1 = Math.max(x1, x);
        y1 = Math.max(y1, y);
      }
  const out = new Px(Math.max(1, x1 - x0 + 1), Math.max(1, y1 - y0 + 1));
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) out.d[y * out.w + x] = from.d[(y + y0) * from.w + x + x0];
  return out;
}
const kept = new Map<string, Px>();
/** one of the objects, painted once and cut to its own size: at the places' scale, or so many times larger
 *  (drawn finer, not blown up: its pixels are the grid's own either way) */
export function object(name: ObjectName, times = 1): Px {
  const key = `${name} ${times}`;
  let px = kept.get(key);
  if (!px) {
    const board = new Px(240 * times, 240 * times);
    OBJECTS[name](site(board, new Iso(120 * times, 150 * times, STEP * times)));
    kept.set(key, (px = cut(board)));
  }
  return px;
}

/** One of the places alone, painted once and cut to its own size: as a small model on its own table, `slab`
 *  pixels thick at its side; or, with no slab, the place itself and nothing of its lot. */
export function placeAlone(name: PlaceName, slab = 7): Px {
  const key = `place ${name} ${slab}`;
  let px = kept.get(key);
  if (!px) {
    const board = new Px(320, 360);
    const iso = new Iso(160, 200, STEP);
    if (slab) {
      const strata = (z: number, h: number) => (z < h * 0.35 ? K.earthDeep : z === h - 1 ? shade(K.grass, 0.15) : K.earth);
      iso.box(board, 0, 0, LOT[0], LOT[1], slab, { left: (_a, z, _w, h) => strata(z, h), right: (_a, z, _w, h) => shade(strata(z, h), 0.16) }, -slab);
      iso.ground(board, 0, 0, LOT[0], LOT[1], () => K.lot);
    }
    PLACES[name](site(board, iso, 0, 0, !slab));
    kept.set(key, (px = cut(board)));
  }
  return px;
}

/** one of the objects on a stand of its own, drawn twice the size, as a thing shown: painted once */
export function objectShown(name: ObjectName): Px {
  const key = `shown ${name}`;
  let px = kept.get(key);
  if (!px) {
    const board = new Px(260, 300);
    const iso = new Iso(130, 190, STEP);
    const stone = col("#d9d6cc");
    iso.box(board, 0, 0, 9, 9, 9, { left: (_a, z, _w, h) => (z >= h - 2 ? lift(stone, 0.5) : stone), right: (_a, z, _w, h) => (z >= h - 2 ? lift(stone, 0.3) : shade(stone, 0.18)) }, -9);
    iso.ground(board, 0, 0, 9, 9, (u, v) => (u < 0.4 || v < 0.4 || u > 8.6 || v > 8.6 ? lift(stone, 0.45) : lift(stone, 0.2)));
    const thing = object(name, 2);
    board.lay(thing, 130 - (thing.w >> 1), 190 + 54 - thing.h);
    kept.set(key, (px = cut(board)));
  }
  return px;
}
