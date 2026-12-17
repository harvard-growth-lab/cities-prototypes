/* THE ROUGH DRAFT (2026-12-16, the user's call: "allow two options for
   pixel art: one should hold the version in the previous commit, and one
   should hold the current version that has become more isometric/dense").
   This folder is the Pixel Art kind's first round as she committed it
   ("add pixel variant rough draft", 334f13d), file for file, offered as
   the frame's first tab ("Rough Draft", the one a card opens on since
   2026-12-17) beside the dense city of ../pixel ("Denser Pixel Style").
   Two changes only: it now lives in ./pixel-draft, and its RCA
   keeps its own copy of the examples it was drawn with (./industries.tsx),
   since the illustrations' RCA has spoken of a city and an industry since
   that day. Do not restyle it: it is kept to compare. */

/* The pixel art's drawing board (2026-12-14, the user's call: "for all terms
   in glossary, add a pixel art variant that uses high density, small pixel
   art (isometric if relevant i.e. depicting a map) to help illustrate a
   concept in a visually engaging manner").

   A drawing of this kind is a small grid of pixels, PX_W wide, that a
   scene paints one pixel at a time: no picture files, no data, nothing
   built. This file is what a scene paints with:

   - Px: the grid, and the few marks every scene is made of (a pixel, a
     run, a block, a line, a filled shape, a small bitmap);
   - sprite(): a bitmap written out in rows of letters, each letter a
     colour;
   - Iso: a ground seen from above and to one side, the way pixel maps are
     drawn: one step along either ground axis goes two pixels across for
     one down, so every edge is the classic two-to-one stair. It paints
     the ground pixel by pixel from a rule (what is at this point of the
     ground: grass, a road, water), and boxes and pitched roofs standing
     on it, face by face;
   - the letters and digits a tile or a sign carries.

   The frame that puts a grid on the page is ./PixelStage.tsx. */

/** a colour, packed the way a canvas keeps a pixel (red in the low byte); 0 is nothing */
export type Col = number;
export const col = (hex: string): Col => {
  const n = parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((n & 0xff) << 16) | (n & 0xff00) | (n >>> 16)) >>> 0;
};
/** a colour part of the way to another */
export const mix = (a: Col, b: Col, t: number): Col => {
  const ch = (s: number) => Math.round(((a >>> s) & 255) * (1 - t) + ((b >>> s) & 255) * t);
  return ((255 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)) >>> 0;
};

/** every drawing of this kind is this many pixels wide, so a pixel is the same size from term to term */
export const PX_W = 288;

/** a small bitmap: its pixels row by row, 0 where it is clear */
export interface Sprite {
  w: number;
  h: number;
  d: Uint32Array;
}
/** a bitmap from rows of letters: each letter a colour of `pal`, anything else clear */
export function sprite(rows: readonly string[], pal: Record<string, Col>): Sprite {
  const w = Math.max(...rows.map((r) => r.length));
  const d = new Uint32Array(w * rows.length);
  rows.forEach((row, y) => [...row].forEach((ch, x) => (d[y * w + x] = pal[ch] ?? 0)));
  return { w, h: rows.length, d };
}

type Pt = readonly [number, number];
/** what a face is painted with: one colour, or a rule from where on the face (across from its near edge, up from its foot) */
export type Paint = Col | ((a: number, z: number, w: number, h: number) => Col);
const paintAt = (p: Paint, a: number, z: number, w: number, h: number) => (typeof p === "number" ? p : p(a, z, w, h));

export class Px {
  readonly w: number;
  readonly h: number;
  readonly d: Uint32Array;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.d = new Uint32Array(w * h);
  }
  clear() {
    this.d.fill(0);
  }
  set(x: number, y: number, c: Col) {
    if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
  }
  get(x: number, y: number): Col {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0;
  }
  rect(x: number, y: number, w: number, h: number, c: Col) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  /** the edge of a block, one pixel wide */
  frame(x: number, y: number, w: number, h: number, c: Col) {
    for (let i = 0; i < w; i++) {
      this.set(x + i, y, c);
      this.set(x + i, y + h - 1, c);
    }
    for (let j = 0; j < h; j++) {
      this.set(x, y + j, c);
      this.set(x + w - 1, y + j, c);
    }
  }
  /** a block with its corners taken off */
  pill(x: number, y: number, w: number, h: number, c: Col, edge?: Col) {
    this.rect(x + 1, y, w - 2, h, c);
    this.rect(x, y + 1, w, h - 2, c);
    if (edge) {
      this.rect(x + 1, y, w - 2, 1, edge);
      this.rect(x + 1, y + h - 1, w - 2, 1, edge);
      this.rect(x, y + 1, 1, h - 2, edge);
      this.rect(x + w - 1, y + 1, 1, h - 2, edge);
    }
  }
  /** a line; `dash`: so many pixels on, then as many off, starting `phase` along */
  line(x0: number, y0: number, x1: number, y1: number, c: Col, dash = 0, phase = 0) {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (let n = phase; ; n++) {
      if (!dash || Math.floor(n / dash) % 2 === 0) this.set(x0, y0, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x0 += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y0 += sy;
      }
    }
  }
  /** a filled shape through corners, by its pixels' middles */
  poly(pts: readonly Pt[], c: Col | ((x: number, y: number) => Col)) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(this.h - 1, Math.ceil(Math.max(...ys))); y++) {
      const at = y + 0.5;
      const xs: number[] = [];
      pts.forEach(([ax, ay], i) => {
        const [bx, by] = pts[(i + 1) % pts.length];
        if (ay <= at !== by <= at) xs.push(ax + ((at - ay) / (by - ay)) * (bx - ax));
      });
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x < Math.ceil(xs[k + 1] - 0.5); x++) this.set(x, y, typeof c === "number" ? c : c(x, y));
    }
  }
  /** a bitmap with its top left at (x, y); `flip` mirrors it, `as` repaints it (a ghost, another team's colour) */
  blit(s: Sprite, x: number, y: number, flip = false, as?: (c: Col) => Col) {
    for (let j = 0; j < s.h; j++)
      for (let i = 0; i < s.w; i++) {
        const c = s.d[j * s.w + (flip ? s.w - 1 - i : i)];
        if (c) this.set(x + i, y + j, as ? as(c) : c);
      }
  }
  /** a bitmap standing on (x, y): held by the middle of its foot */
  stand(s: Sprite, x: number, y: number, flip = false, as?: (c: Col) => Col) {
    this.blit(s, x - (s.w >> 1), y - s.h + 1, flip, as);
  }
  /** letters and digits (GLYPHS), their top left at (x, y); gives back where the next would start */
  text(str: string, x: number, y: number, c: Col, font: Record<string, readonly string[]> = GLYPHS) {
    for (const ch of str) {
      const g = font[ch];
      if (!g) {
        x += 3;
        continue;
      }
      g.forEach((row, j) => [...row].forEach((bit, i) => bit === "#" && this.set(x + i, y + j, c)));
      x += g[0].length + 1;
    }
    return x;
  }
}

/* ---------- a ground seen from above and to one side ---------- */

/** A ground whose point (0, 0) falls on the pixel (ox, oy). A step along u goes `tw` pixels right and half of it
 *  down; a step along v goes as far left and down. `tw` is even, so every edge is a two-to-one stair. */
export class Iso {
  readonly ox: number;
  readonly oy: number;
  readonly tw: number;
  readonly th: number;
  constructor(ox: number, oy: number, tw: number) {
    this.ox = ox;
    this.oy = oy;
    this.tw = tw;
    this.th = tw / 2;
  }
  /** where a point of the ground, z pixels up, falls */
  at(u: number, v: number, z = 0): [number, number] {
    return [Math.round(this.ox + (u - v) * this.tw), Math.round(this.oy + (u + v) * this.th - z)];
  }
  /** Paints the ground from (u0, v0) to (u1, v1), each pixel by what the rule says is at that point of it. */
  ground(px: Px, u0: number, v0: number, u1: number, v1: number, rule: (u: number, v: number, x: number, y: number) => Col) {
    const xs = [this.at(u0, v1)[0], this.at(u1, v0)[0]];
    const ys = [this.at(u0, v0)[1], this.at(u1, v1)[1]];
    for (let y = ys[0]; y <= ys[1]; y++)
      for (let x = xs[0]; x <= xs[1]; x++) {
        const a = (x + 0.5 - this.ox) / this.tw;
        const b = (y + 0.5 - this.oy) / this.th;
        const u = (a + b) / 2;
        const v = (b - a) / 2;
        if (u >= u0 && u < u1 && v >= v0 && v < v1) px.set(x, y, rule(u, v, x, y));
      }
  }
  /** A box standing on the ground from (u0, v0) to (u1, v1), h pixels tall: its two near faces and its top.
   *  `left` is the face that looks down the picture to the left, `right` the one to the right. `lift` stands
   *  it that many pixels above the ground (a plant room on a roof), or below it (the model's own side). */
  box(px: Px, u0: number, v0: number, u1: number, v1: number, h: number, look: { left: Paint; right: Paint; top?: Paint; rim?: Col }, lift = 0) {
    const [xf, y0] = this.at(u1, v1);
    const yf = y0 - lift;
    const wl = Math.round((u1 - u0) * this.tw);
    const wr = Math.round((v1 - v0) * this.tw);
    for (let a = 0; a < wl; a++) for (let z = 0; z < h; z++) px.set(xf - 1 - a, yf - 1 - (a >> 1) - z, paintAt(look.left, a, z, wl, h));
    for (let a = 0; a < wr; a++) for (let z = 0; z < h; z++) px.set(xf + a, yf - 1 - (a >> 1) - z, paintAt(look.right, a, z, wr, h));
    if (look.top === undefined) return;
    /* the top: column by column, from its far edges down to its near ones */
    for (let x = xf - wl; x < xf + wr; x++) {
      const near = x < xf ? yf - 1 - ((xf - 1 - x) >> 1) - h : yf - 1 - ((x - xf) >> 1) - h;
      const fromLeft = x - (xf - wl);
      const fromRight = xf + wr - 1 - x;
      const far = Math.max(yf - 1 - ((wl - 1) >> 1) - h - (fromLeft >> 1), yf - 1 - ((wr - 1) >> 1) - h - (fromRight >> 1));
      for (let y = far; y <= near; y++) px.set(x, y, look.rim && (y === far || y === near) ? look.rim : paintAt(look.top, x - (xf - wl), near - y, wl + wr, near - far + 1));
    }
  }
  /** A pitched roof over such a box, its walls h tall: the ridge runs along the left face (`along` "u") or the
   *  right one ("v"), `rise` pixels above the eaves. The near slope, the gable end, and the far slope where
   *  the pitch is low enough to show it. */
  roof(px: Px, u0: number, v0: number, u1: number, v1: number, h: number, rise: number, along: "u" | "v", look: { slope: Col; far: Col; gable: Paint; ridge?: Col }) {
    const [xf, y0] = this.at(u1, v1);
    const top = y0 - h;
    const wl = Math.round((u1 - u0) * this.tw);
    const wr = Math.round((v1 - v0) * this.tw);
    /* the eaves' corners: near, left, right, far */
    const near: Pt = [xf, top];
    const left: Pt = [xf - wl, top - wl / 2];
    const right: Pt = [xf + wr, top - wr / 2];
    const far: Pt = [xf + wr - wl, top - (wl + wr) / 2];
    const mid = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - rise];
    if (along === "u") {
      const [r0, r1] = [mid(near, right), mid(left, far)];
      px.poly([right, far, r1, r0], look.far);
      px.poly([near, left, r1, r0], look.slope);
      px.poly([near, right, r0], (x, y) => paintAt(look.gable, x - xf, top - y, wr, rise));
      if (look.ridge) px.line(Math.round(r0[0]) - 1, Math.round(r0[1]), Math.round(r1[0]), Math.round(r1[1]), look.ridge);
    } else {
      const [r0, r1] = [mid(near, left), mid(right, far)];
      px.poly([left, far, r1, r0], look.far);
      px.poly([near, right, r1, r0], look.slope);
      px.poly([near, left, r0], (x, y) => paintAt(look.gable, xf - x, top - y, wl, rise));
      if (look.ridge) px.line(Math.round(r0[0]), Math.round(r0[1]), Math.round(r1[0]) - 1, Math.round(r1[1]), look.ridge);
    }
  }
}

/** things to paint on a ground, each with how near the eye it stands: painted far to near */
export class Stack {
  private items: { z: number; n: number; paint: () => void }[] = [];
  add(z: number, paint: () => void) {
    this.items.push({ z, n: this.items.length, paint });
  }
  paint() {
    this.items.sort((a, b) => a.z - b.z || a.n - b.n).forEach((i) => i.paint());
    this.items = [];
  }
}

/* ---------- letters and digits ---------- */

/** the digits, three pixels by five, and the capitals the letter tiles carry, five by seven */
export const GLYPHS: Record<string, readonly string[]> = {
  "0": ["###", "#.#", "#.#", "#.#", "###"],
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "2": ["###", "..#", "###", "#..", "###"],
  "3": ["###", "..#", "###", "..#", "###"],
  "4": ["#.#", "#.#", "###", "..#", "..#"],
  "5": ["###", "#..", "###", "..#", "###"],
  "6": ["###", "#..", "###", "#.#", "###"],
  "7": ["###", "..#", "..#", "..#", "..#"],
  "8": ["###", "#.#", "###", "#.#", "###"],
  "9": ["###", "#.#", "###", "..#", "###"],
  A: [".###.", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
  B: ["####.", "#...#", "#...#", "####.", "#...#", "#...#", "####."],
  C: [".###.", "#...#", "#....", "#....", "#....", "#...#", ".###."],
  E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
  F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
  I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
  K: ["#...#", "#..#.", "#.#..", "##...", "#.#..", "#..#.", "#...#"],
  L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
  M: ["#...#", "##.##", "#.#.#", "#.#.#", "#...#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
  O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
  P: ["####.", "#...#", "#...#", "####.", "#....", "#....", "#...."],
  R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
  S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
  T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
};
