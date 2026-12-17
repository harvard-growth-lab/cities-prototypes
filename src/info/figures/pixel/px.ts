/* The pixel art's drawing board (2026-12-14, the user's calls: "for all
   terms in glossary, add a pixel art variant that uses high density, small
   pixel art (isometric if relevant i.e. depicting a map)", and after the
   first round, "revise the visual style and fidelity to be more granular,
   like examples of isometric cities ... as an idea for the density i'm
   looking for (then clearly annotated to help communicate concepts)").

   A drawing of this kind is a fine grid of pixels, PX_W wide, painted one
   pixel at a time: no picture files, no data, nothing built. At the card's
   usual width one of its pixels is about one pixel of a dense screen, so a
   scene can hold a whole city: hundreds of buildings a few pixels across.
   This file is what a scene is painted with:

   - Px: the grid. Every pixel also remembers how near the eye it is, so
     things can be painted in any order and the nearer one stays in front
     (a tower among its neighbours, a tree behind a house), and whether a
     building stands there, so a line drawn on the ground can pass behind
     the buildings in front of it;
   - sprite(): a bitmap written out in rows of letters, each a colour;
   - Iso: a ground seen from above and to one side, the way such maps are
     drawn: one step along either ground axis goes two pixels across for
     one down, so every edge is the classic two-to-one stair. It paints
     the ground pixel by pixel from a rule (what is at this point of it),
     and boxes and pitched roofs standing on it, face by face.

   What a city is and how one is grown is ./city.ts; a thing drawn as itself
   (a restaurant, a farm, a toaster) is ./things.ts; the frame that puts a
   grid on the page, under its labels, is ./PixelStage.tsx. */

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

/** the page a drawing lies on: what a thing stepped back fades toward */
export const PAPER = col("#f4f5f3");
/** How much of its colour a thing stepped back gives up. What lies outside the area a drawing is about goes
 *  most of the way to grey and part of the way to the paper, so the area itself, in full colour, is what the
 *  eye finds (the user's call, 2026-12-17: the dense map made "metro/admin areas blend together"). */
const GREYED = 0.82;
/** a colour stepped back by `t`: greyed, then paled that far toward the paper */
export const stepBack = (c: Col, t: number): Col => {
  const y = Math.round((c & 255) * 0.3 + ((c >>> 8) & 255) * 0.59 + ((c >>> 16) & 255) * 0.11);
  return mix(mix(c, ((255 << 24) | (y << 16) | (y << 8) | y) >>> 0, GREYED), PAPER, t);
};

/** every drawing of this kind is this many pixels wide */
export const PX_W = 864;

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
  /** how near the eye each pixel's surface is: larger is nearer */
  readonly near: Float32Array;
  /** 1 where a building stands in the way of the ground behind it: a line that lies on the ground passes
   *  behind these pixels (./PixelStage.tsx) */
  readonly tall: Uint8Array;
  /** while this is set, whatever is painted is a building's */
  building = false;
  /** while this is over 0, whatever is painted is stepped back that far toward the paper: what stands outside
   *  the area a scene is about (`back` in ./city.ts) */
  back = 0;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.d = new Uint32Array(w * h);
    this.near = new Float32Array(w * h).fill(-1e9);
    this.tall = new Uint8Array(w * h);
  }
  /** a painting made before, taken whole */
  take(from: Px) {
    this.d.set(from.d);
    this.near.set(from.near);
    this.tall.set(from.tall);
  }
  /** a pixel of a surface this near the eye: painted unless something nearer is there already */
  put(x: number, y: number, c: Col, near: number) {
    if (!c || x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (near < this.near[i]) return;
    this.near[i] = near;
    this.d[i] = this.back ? stepBack(c, this.back) : c;
    if (this.building) this.tall[i] = 1;
  }
  rect(x: number, y: number, w: number, h: number, c: Col, near: number) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c, near);
  }
  /** a filled shape through corners, by its pixels' middles, all of it as near the eye as `near` (or each pixel
   *  as near as a rule says, and in the colour a rule gives it) */
  poly(pts: readonly Pt[], c: Col | ((x: number, y: number) => Col), near: number | ((x: number, y: number) => number)) {
    const ys = pts.map((p) => p[1]);
    for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(this.h - 1, Math.ceil(Math.max(...ys))); y++) {
      const at = y + 0.5;
      const xs: number[] = [];
      pts.forEach(([ax, ay], i) => {
        const [bx, by] = pts[(i + 1) % pts.length];
        if (ay <= at !== by <= at) xs.push(ax + ((at - ay) / (by - ay)) * (bx - ax));
      });
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - 0.5); x < Math.ceil(xs[k + 1] - 0.5); x++) this.put(x, y, typeof c === "number" ? c : c(x, y), typeof near === "number" ? near : near(x, y));
    }
  }
  /** a filled oval about (cx, cy), in one colour or by a rule from where in it (each way from -1 to 1) */
  oval(cx: number, cy: number, rx: number, ry: number, c: Col | ((dx: number, dy: number) => Col), near: number) {
    for (let y = Math.ceil(cy - ry); y <= cy + ry; y++)
      for (let x = Math.ceil(cx - rx); x <= cx + rx; x++) {
        const [dx, dy] = [(x - cx) / (rx + 0.35), (y - cy) / (ry + 0.35)];
        if (dx * dx + dy * dy <= 1) this.put(x, y, typeof c === "number" ? c : c(dx, dy), near);
      }
  }
  /** a straight run of pixels from one point to another, `wide` thick */
  line(x0: number, y0: number, x1: number, y1: number, c: Col, near: number, wide = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), wide, wide, c, near);
  }
  /** another painting laid over this one, its corner at (x, y), whatever is under it; `as` recolours it */
  lay(from: Sprite, x: number, y: number, as?: (c: Col) => Col) {
    for (let j = 0; j < from.h; j++)
      for (let i = 0; i < from.w; i++) {
        const c = from.d[j * from.w + i];
        const [X, Y] = [x + i, y + j];
        if (c && X >= 0 && Y >= 0 && X < this.w && Y < this.h) this.d[Y * this.w + X] = as ? as(c) : c;
      }
  }
  /** a bitmap standing on (x, y), held by the middle of its foot, as near the eye as `near` */
  stand(s: Sprite, x: number, y: number, near: number) {
    const x0 = x - (s.w >> 1);
    const y0 = y - s.h + 1;
    for (let j = 0; j < s.h; j++)
      for (let i = 0; i < s.w; i++) {
        const c = s.d[j * s.w + i];
        if (c) this.put(x0 + i, y0 + j, c, near);
      }
  }
}

/* ---------- a ground seen from above and to one side ---------- */

/** A ground whose point (0, 0) falls on the pixel (ox, oy). A step along u goes `tw` pixels right and half of it
 *  down; a step along v goes as far left and down. `tw` is even, so every edge is a two-to-one stair. How near
 *  the eye a point is is its u + v: what stands nearer hides what stands behind it. */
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
    for (let y = Math.max(0, ys[0]); y <= Math.min(px.h - 1, ys[1]); y++)
      for (let x = Math.max(0, xs[0]); x <= Math.min(px.w - 1, xs[1]); x++) {
        const a = (x + 0.5 - this.ox) / this.tw;
        const b = (y + 0.5 - this.oy) / this.th;
        const u = (a + b) / 2;
        const v = (b - a) / 2;
        if (u >= u0 && u < u1 && v >= v0 && v < v1) px.put(x, y, rule(u, v, x, y), b - 0.001);
      }
  }
  /** A box standing on the ground from (u0, v0) to (u1, v1), h pixels tall: its two near faces and its top.
   *  `left` is the face that looks down the picture to the left, `right` the one to the right. `lift` stands
   *  it that many pixels above the ground (a tower on its podium, a plant room on a roof), or below it (the
   *  model's own side). */
  box(px: Px, u0: number, v0: number, u1: number, v1: number, h: number, look: { left: Paint; right: Paint; top?: Paint; rim?: Col }, lift = 0) {
    const [xf, y0] = this.at(u1, v1);
    const yf = y0 - lift;
    const wl = Math.max(1, Math.round((u1 - u0) * this.tw));
    const wr = Math.max(1, Math.round((v1 - v0) * this.tw));
    const front = u1 + v1;
    for (let a = 0; a < wl; a++) for (let z = 0; z < h; z++) px.put(xf - 1 - a, yf - 1 - (a >> 1) - z, paintAt(look.left, a, z, wl, h), front - (a + 0.5) / this.tw);
    for (let a = 0; a < wr; a++) for (let z = 0; z < h; z++) px.put(xf + a, yf - 1 - (a >> 1) - z, paintAt(look.right, a, z, wr, h), front - (a + 0.5) / this.tw);
    if (look.top === undefined) return;
    /* the top: column by column, from its far edges down to its near ones */
    for (let x = xf - wl; x < xf + wr; x++) {
      const near = x < xf ? yf - 1 - ((xf - 1 - x) >> 1) - h : yf - 1 - ((x - xf) >> 1) - h;
      const fromLeft = x - (xf - wl);
      const fromRight = xf + wr - 1 - x;
      const far = Math.max(yf - 1 - ((wl - 1) >> 1) - h - (fromLeft >> 1), yf - 1 - ((wr - 1) >> 1) - h - (fromRight >> 1));
      /* a point of the top is as near the eye as the ground under it */
      for (let y = far; y <= near; y++) px.put(x, y, look.rim && (y === far || y === near) ? look.rim : paintAt(look.top, x - (xf - wl), near - y, wl + wr, near - far + 1), (y + 0.5 + h + lift - this.oy) / this.th - 0.01);
    }
  }
  /** A flat shape lying on the ground, or z pixels over it (a marking on a roof, the deck of a boat), through
   *  corners given on the ground: in one colour, or by a rule from the point of the ground. Each pixel is as
   *  near the eye as the ground under it, so what stands on the shape stands in front of it. */
  flat(px: Px, corners: readonly Pt[], c: Col | ((u: number, v: number) => Col), z = 0) {
    const where = (x: number, y: number): [number, number] => {
      const [a, b] = [(x + 0.5 - this.ox) / this.tw, (y + 0.5 + z - this.oy) / this.th];
      return [(a + b) / 2, (b - a) / 2];
    };
    px.poly(
      corners.map(([u, v]) => this.at(u, v, z)),
      typeof c === "number" ? c : (x, y) => c(...where(x, y)),
      (_x, y) => (y + 0.5 + z - this.oy) / this.th + 0.004,
    );
  }
  /** A pitched roof over such a box, its walls h tall: the ridge runs along the left face (`along` "u") or the
   *  right one ("v"), `rise` pixels above the eaves. The near slope, the gable end, and the far slope where
   *  the pitch is low enough to show it. */
  roof(px: Px, u0: number, v0: number, u1: number, v1: number, h: number, rise: number, along: "u" | "v", look: { slope: Col; far: Col; gable: Col }) {
    const [xf, y0] = this.at(u1, v1);
    const top = y0 - h;
    const wl = Math.max(1, Math.round((u1 - u0) * this.tw));
    const wr = Math.max(1, Math.round((v1 - v0) * this.tw));
    const front = u1 + v1 - 0.02;
    const back = (u0 + u1 + v0 + v1) / 2;
    /* the eaves' corners: near, left, right, far */
    const near: Pt = [xf, top];
    const left: Pt = [xf - wl, top - wl / 2];
    const right: Pt = [xf + wr, top - wr / 2];
    const far: Pt = [xf + wr - wl, top - (wl + wr) / 2];
    const mid = (p: Pt, q: Pt): Pt => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2 - rise];
    if (along === "u") {
      const [r0, r1] = [mid(near, right), mid(left, far)];
      px.poly([right, far, r1, r0], look.far, back);
      px.poly([near, left, r1, r0], look.slope, front);
      px.poly([near, right, r0], look.gable, front);
    } else {
      const [r0, r1] = [mid(near, left), mid(right, far)];
      px.poly([left, far, r1, r0], look.far, back);
      px.poly([near, right, r1, r0], look.slope, front);
      px.poly([near, left, r0], look.gable, front);
    }
  }
}
