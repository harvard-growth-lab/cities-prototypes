import { useId, type CSSProperties, type ReactNode } from "react";
import { C, personPath } from "./kit";

/* The region: the one scene Metro area and Admin area are both drawn from
   (2026-12-11, the user's call: "use a more high fidelity graphic, perhaps
   one that shows commuting in a more meaningful way. advance from the
   simple abstraction that is currently shown to a much more detailed
   representation that also prioritizes visual appeal").

   Until then the two terms shared five houses with an arrow each to three
   towers. Now they share a piece of country seen from above and to one
   side, as a model on a table: nine counties as tiles, a river, the roads,
   a city of towers with its own neighbourhoods, six places round it and
   one farther off. Commuting is what moves in it. Workers are the
   glossary's flat silhouettes, travelling the roads:

   - the metro area's drawing has every place send workers to the core, a
     place with a stronger tie sending more of them, and a strip over each
     place says how many of its workers make the trip against how many
     work elsewhere. The counties whose places are tied to the core are
     the ones tinted and ringed: the line is drawn county by county, as the
     term's own "How It's Measured" says. One place sends almost no one,
     and its county is left out.
   - the admin area's drawing looks closer at the city's own limits and at
     who crosses them: people who live outside and come in to work, people
     who live and work inside, people who live inside and leave to work.

   Under the illustrations' rules: no data read, no city named, no made-up
   figure (a strip or a stream only shows more or fewer), no shadows, a
   person a flat silhouette, and a boundary drawn as a map has it: here it
   follows county lines, which is why it steps.

   HOW IT IS DRAWN. The ground is vector, laid out on an isometric grid
   (iso() below: one step along either ground axis goes A across and B
   down), so it takes the site's colours, the Sketch style and the scroll
   explainer's step-by-step changes. What stands on it is sixteen small
   pictures (./sprites/region/*.webp): each a cluster of buildings and
   trees from Kenney's City Kits (CC0, the kits the other buildings are
   from), rendered together from that same isometric angle, so the
   buildings in a cluster hide one another as they should. A picture is
   placed by the pixel its own ground origin falls on (PICS), and pictures
   are painted back to front. Like the other pictures they are plain
   files: nothing in the repo builds them.

   The scene is drawn in its own 340 by 244 frame and takes no words:
   the two places it is used (./places.tsx) scale it and write their own
   labels over it, with spot() to find a place in it. (A third, the
   Scroll Explainer's wide stage, was taken out on 2026-12-16.) */

const urls = import.meta.glob<string>("./sprites/region/*.webp", { eager: true, query: "?url", import: "default" });

/** each picture's pixels, then the pixel its ground origin falls on */
const PICS = {
  downtown: [474, 455, 237.2, 347.6],
  blocks_a: [234, 208, 121.5, 139.6],
  blocks_b: [225, 191, 113.5, 109],
  blocks_c: [196, 196, 98, 138.3],
  town_a: [336, 211, 165.9, 118.2],
  town_b: [301, 220, 155.9, 125.2],
  town_c: [276, 182, 127.2, 107.5],
  town_d: [291, 215, 147.9, 131.4],
  town_e: [255, 179, 134.3, 107.5],
  town_far: [317, 227, 169.9, 130.8],
  hamlet_a: [202, 141, 101.8, 84.4],
  hamlet_b: [163, 138, 76.9, 63.3],
  farm: [176, 111, 81.3, 79.4],
  woods_a: [132, 104, 59.1, 72.9],
  woods_b: [121, 91, 61.5, 65.5],
  woods_c: [73, 84, 49, 56],
} as const satisfies Record<string, readonly [number, number, number, number]>;
type Pic = keyof typeof PICS;
/** the scene's pictures, for the other drawings that stand a town or a downtown on a ground of their own
 *  (./iso.tsx): each one's pixels and origin, and its file. They were rendered at 56 pixels to a model unit. */
export const REGION_PICS = PICS;
export const regionPicUrl = (name: Pic) => urls[`./sprites/region/${name}.webp`];

/** the scene's own height; it is as wide as the kit's W (340) */
export const RH = 244;

/* ---------- the ground's grid ---------- */

/** one step along a ground axis, across and down the picture (B / A is the isometric angle's) */
const A = 7.5;
const B = A * 0.57735;
/** where the core stands */
const O: readonly [number, number] = [165, 133];
type Pt = readonly [number, number];
/** a point on the ground, x to the right and down the picture, z to the left and down */
const iso = (x: number, z: number): Pt => [O[0] + (x - z) * A, O[1] + (x + z) * B];
/** how large a picture is drawn: its buildings are far larger than the ground's scale, as on any picture map */
const PIC = 0.17;

const line = (pts: readonly Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
/** a smooth run through points (a road, a river): Catmull-Rom, as cubic curves */
const curve = (pts: readonly Pt[], t = 0.5) => {
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    const c1 = [p1[0] + ((p2[0] - p0[0]) * t) / 3, p1[1] + ((p2[1] - p0[1]) * t) / 3];
    const c2 = [p2[0] - ((p3[0] - p1[0]) * t) / 3, p2[1] - ((p3[1] - p1[1]) * t) / 3];
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
};

/* ---------- the counties ---------- */

/* Nine counties on a three by three lattice of sixteen corners, each corner nudged off the grid and some edges
   given a step, the way surveyed lines meet. A county is named by its column and row: "11" is the core's. */
const XS = [-12.4, -6.0, 6.0, 12.8];
const ZS = [-12.2, -6.0, 6.2, 11.8];
/** how far each corner is nudged, by column then row */
const NUDGE: Pt[][] = [
  [[1.6, 1.4], [0.5, -0.4], [-0.3, 0.6], [1.5, -1.3]],
  [[0.4, 0.7], [-0.3, 0.3], [0.4, -0.2], [-0.6, 0.5]],
  [[-0.6, 0.4], [0.3, -0.3], [-0.2, 0.4], [0.5, -0.4]],
  [[-1.2, 1.7], [-0.2, 0.5], [0.4, -0.5], [-1.6, -1.2]],
];
const corner = (i: number, j: number): Pt => [XS[i] + NUDGE[i][j][0], ZS[j] + NUDGE[i][j][1]];
/** the corners a line takes between two lattice corners, on the ground: "h" runs along x from (i, j), "v" along z */
const STEPS: Record<string, Pt[]> = {
  h01: [[-9.4, -6.4], [-9.4, -5.5]],
  h12: [[-0.4, 6.0], [-0.4, 6.9]],
  h21: [[9.6, -6.3], [9.6, -5.4]],
  v10: [[-5.6, -9.4], [-6.5, -9.4]],
  v21: [[6.3, 1.2], [5.5, 1.2]],
  v12: [[-5.6, 9.2], [-6.6, 9.2]],
  h03: [[-8.2, 10.5], [-8.2, 12.3]],
  v30: [[11.6, -8.0], [13.0, -8.0]],
};
const edge = (kind: "h" | "v", i: number, j: number): Pt[] => [corner(i, j), ...(STEPS[`${kind}${i}${j}`] ?? []), kind === "h" ? corner(i + 1, j) : corner(i, j + 1)];
const back = (pts: Pt[]) => [...pts].reverse();
/** a county's four sides in order, each with a name two counties share */
const sides = (i: number, j: number): { key: string; pts: Pt[] }[] => [
  { key: `h${i}${j}`, pts: edge("h", i, j) },
  { key: `v${i + 1}${j}`, pts: edge("v", i + 1, j) },
  { key: `h${i}${j + 1}`, pts: back(edge("h", i, j + 1)) },
  { key: `v${i}${j}`, pts: back(edge("v", i, j)) },
];
const ALL = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => [i, j] as const));
/** the counties tied to the core by commuting: every one but the two on the east side, where the far place is */
const IN_METRO = (i: number, j: number) => !(i === 2 && j <= 1);
const groundPath = (pts: Pt[]) => line(pts.map(([x, z]) => iso(x, z))) + "Z";
const COUNTIES = ALL.map(([i, j]) => ({ id: `${i}${j}`, metro: IN_METRO(i, j), d: groundPath(sides(i, j).flatMap((s) => s.pts.slice(0, -1))) }));
/** the line round a set of counties: the sides only one of them has, end to end */
function outline(cells: readonly (readonly [number, number])[]) {
  const all = cells.flatMap(([i, j]) => sides(i, j));
  const once = all.filter((s) => all.filter((o) => o.key === s.key).length === 1);
  const same = (a: Pt, b: Pt) => Math.abs(a[0] - b[0]) < 1e-6 && Math.abs(a[1] - b[1]) < 1e-6;
  const loop = [...once[0].pts];
  const left = once.slice(1);
  while (left.length) {
    const k = left.findIndex((s) => same(s.pts[0], loop[loop.length - 1]));
    if (k < 0) break;
    loop.push(...left.splice(k, 1)[0].pts.slice(1));
  }
  return groundPath(loop.slice(0, -1));
}
const METRO_D = outline(ALL.filter(([i, j]) => IN_METRO(i, j)));
/** the whole of the ground: what the river is cut to */
const LAND_D = outline([...ALL]);
/** how far the ground's own side shows under its near edges */
const SIDE = 3.4;

/* ---------- the city's own limits ---------- */

/** the city proper: round the towers and the city's own neighbourhoods, inside the core's county */
const LIMITS: Pt[] = [
  [-4.1, -4.0], [-1.2, -4.0], [-1.2, -4.7], [2.2, -4.7], [2.2, -3.6], [5.2, -3.6], [5.2, 0.9], [4.4, 0.9], [4.4, 2.6], [3.4, 2.6], [3.4, 5.5], [0.6, 5.5],
  [0.6, 5.9], [-4.6, 5.9], [-4.6, 2.6], [-3.6, 2.6], [-3.6, -1.6], [-4.1, -1.6],
];
const LIMITS_D = groundPath(LIMITS);

/* ---------- what stands on the ground ---------- */

type PlaceId = "core" | "a" | "b" | "c" | "d" | "e" | "f" | "far";
/** a place round the city: where it stands, its picture, and how many of five of its workers travel to the core */
interface Place {
  id: PlaceId;
  at: Pt;
  pic: Pic;
  /** of five workers, the ones who travel to the core: only ever more or fewer */
  go: number;
}
const PLACES: Place[] = [
  { id: "a", at: [-9.9, -9.5], pic: "town_e", go: 2 },
  { id: "b", at: [0.2, -9.2], pic: "town_c", go: 3 },
  { id: "c", at: [-9.4, -0.2], pic: "town_b", go: 4 },
  { id: "d", at: [-9.3, 9.1], pic: "town_d", go: 3 },
  { id: "e", at: [-0.2, 9.3], pic: "town_a", go: 4 },
  { id: "f", at: [9.5, 9.2], pic: "town_e", go: 2 },
  { id: "far", at: [10.0, -8.7], pic: "town_far", go: 1 },
];
const placeOf = (id: PlaceId) => PLACES.find((p) => p.id === id)!;
/** where the towers stand */
const CORE: Pt = [0.6, 0.2];
/** everything else that stands: the core, the city's neighbourhoods, and the country's woods and farms */
const STANDS: { at: Pt; pic: Pic }[] = [
  { at: CORE, pic: "downtown" },
  { at: [-2.6, 4.2], pic: "blocks_a" },
  { at: [3.6, -1.5], pic: "blocks_b" },
  { at: [1.5, 4.0], pic: "blocks_c" },
  { at: [9.6, 0.9], pic: "farm" },
  { at: [11.3, -3.4], pic: "woods_b" },
  { at: [7.4, -3.0], pic: "woods_c" },
  { at: [10.9, 4.3], pic: "woods_a" },
  { at: [-10.9, -5.2], pic: "woods_a" },
  { at: [-7.2, -11.0], pic: "woods_c" },
  { at: [5.0, -10.6], pic: "hamlet_b" },
  { at: [-11.2, 5.0], pic: "woods_c" },
  { at: [-5.0, 10.6], pic: "woods_b" },
  { at: [4.6, 10.4], pic: "hamlet_a" },
  { at: [-7.4, 3.6], pic: "woods_c" },
  { at: [-7.0, -3.4], pic: "woods_c" },
  { at: [12.2, 6.6], pic: "woods_c" },
];

function Stand({ at, pic, o = 1 }: { at: Pt; pic: Pic; o?: number }) {
  const [w, h, ox, oy] = PICS[pic];
  const [x, y] = iso(at[0], at[1]);
  return <image className="gf-pic" href={urls[`./sprites/region/${pic}.webp`]} x={x - ox * PIC} y={y - oy * PIC} width={w * PIC} height={h * PIC} preserveAspectRatio="none" opacity={o} />;
}

/* ---------- the open country ---------- */

/** a ploughed field: a patch of ground from (x, z), so many furrows running along x */
const FIELDS: { at: Pt; w: number; d: number; n: number; metro?: boolean }[] = [
  { at: [7.0, 2.6], w: 2.6, d: 2.0, n: 4 },
  { at: [10.4, 3.2], w: 2.0, d: 2.4, n: 5 },
  { at: [7.2, -1.0], w: 2.2, d: 1.6, n: 3 },
  { at: [10.6, -6.0], w: 1.8, d: 2.2, n: 4 },
  { at: [6.6, -11.4], w: 2.4, d: 1.6, n: 3, metro: true },
  { at: [-12.0, -9.6], w: 1.8, d: 2.0, n: 4, metro: true },
  { at: [-11.6, 6.6], w: 1.8, d: 1.8, n: 4, metro: true },
  { at: [10.2, 6.0], w: 1.8, d: 1.6, n: 3, metro: true },
];
const fieldD = (f: (typeof FIELDS)[number]) =>
  Array.from({ length: f.n + 1 }, (_, k) => {
    const z = f.at[1] + (f.d * k) / f.n;
    return line([iso(f.at[0], z), iso(f.at[0] + f.w, z)]);
  }).join("");

/* ---------- the roads, and who travels them ---------- */

/** a road from a place to the core, as corners on the ground from the place's end; the trip ends where the towers begin */
const ROADS: Record<Exclude<PlaceId, "core">, Pt[]> = {
  a: [[-8.8, -8.0], [-7.6, -5.2], [-6.0, -2.6], [-4.4, -1.4], [-3.3, -1.0]],
  b: [[1.6, -7.6], [3.4, -6.0], [4.6, -4.4], [4.6, -3.0]],
  c: [[-7.4, 0.6], [-6.2, 1.6], [-5.0, 1.8], [-3.6, 1.2]],
  d: [[-7.8, 8.2], [-6.2, 7.2], [-5.4, 6.2], [-4.2, 5.2]],
  e: [[-0.6, 7.8], [-0.9, 7.0], [-0.8, 6.2], [-0.4, 5.6]],
  f: [[8.0, 8.4], [6.4, 7.4], [5.0, 6.0], [3.8, 5.0]],
  far: [[8.2, -7.6], [7.4, -5.4], [6.6, -3.6], [5.4, -2.2]],
};
const roadD = (id: Exclude<PlaceId, "core">) => curve(ROADS[id].map(([x, z]) => iso(x, z)));
/** roads that only join places to one another: no one in the drawing travels them */
const LANES: Pt[][] = [
  [[-8.9, -8.4], [-9.6, -4.4], [-9.2, -1.6]],
  [[-9.4, 1.4], [-9.8, 5.0], [-9.2, 7.8]],
  [[-7.8, 9.6], [-4.2, 10.0], [-1.6, 9.6]],
  [[1.4, 9.6], [5.0, 9.8], [8.2, 9.4]],
  [[1.8, -8.8], [5.4, -9.4], [8.2, -9.0]],
  [[9.9, -7.4], [10.2, -3.4], [9.8, -0.2]],
];
const RIVER: Pt[] = [[-14.6, 2.6], [-11.6, 4.0], [-8.6, 4.6], [-6.4, 6.4], [-3.4, 7.3], [0.4, 6.9], [3.2, 7.2], [5.0, 8.8], [5.6, 11.6], [7.2, 14.4]];
const RIVER_D = curve(RIVER.map(([x, z]) => iso(x, z)));
/** the river's own colours: a water of the pictures' family, bluer than the site's teals so it is not a road
 *  or a tinted county, and a darker bank */
const WATER = { water: "#a4ccd6", bank: "#86b5c1" };

/** one traveller, as the glossary draws a person, standing on a point of the road */
const WALKER = personPath(0, -3.6, 0.68);

/** people on their way along a road, a new one setting out as the last arrives. They travel by CSS (the
 *  stylesheet's .gr-go, along offset-path); where motion is turned off they stand spread along the road. */
function Travellers({ d, n, color, secs = 11, o = 1 }: { d: string; n: number; color: string; secs?: number; o?: number }) {
  return (
    <g data-solid="" opacity={o}>
      <g className="gf-ic">
        {Array.from({ length: n }, (_, k) => {
          const part = (k + 0.5) / n;
          return (
            <path
              key={k}
              className="gr-go"
              d={WALKER}
              fill={color}
              stroke={C.white}
              strokeWidth={0.5}
              style={{ offsetPath: `path("${d}")`, "--gr-at": `${part * 100}%`, animationDuration: `${secs}s`, animationDelay: `${-part * secs}s` } as CSSProperties}
            />
          );
        })}
      </g>
    </g>
  );
}

/* ---------- the strip over a place ---------- */

const STRIP_K = 0.6;
const STRIP_DX = 5.6;
/** of five of a place's workers, the ones who travel to the core, on a small ticket over the place */
function Strip({ place, o = 1, lit }: { place: Place; o?: number; lit?: boolean }) {
  const [x, y] = iso(place.at[0], place.at[1]);
  const top = y - PICS[place.pic][3] * PIC - 11;
  const w = 5 * STRIP_DX + 4;
  return (
    <g opacity={o}>
      <rect x={x - w / 2} y={top - 1} width={w} height={11} rx={3} fill={C.white} stroke={lit ? C.ink : C.mark} strokeWidth={lit ? 1 : 0.6} />
      {/* pictograms the Sketch style leaves as drawn: the filled against the hollow is the point */}
      <g data-solid="">
        <g className="gf-ic">
          {Array.from({ length: 5 }, (_, k) => {
            const d = personPath(x - 2 * STRIP_DX + k * STRIP_DX, top + 4.4, STRIP_K);
            return k < place.go ? <path key={k} d={d} fill={C.teal} /> : <path key={k} d={d} fill={C.white} stroke={C.edge} strokeWidth={0.7} />;
          })}
        </g>
      </g>
    </g>
  );
}

/* ---------- the scene ---------- */

/** what a part of the scene is, for whoever writes its words */
export type RegionPart = PlaceId | "in" | "out" | "within";

export interface RegionProps {
  /** the metro area's tint and line: 0 to 1 */
  metro?: number;
  /** the city's own limits */
  limits?: number;
  /** the strip of workers over each place */
  strips?: number;
  /** who is on the roads: workers bound for the core from every place, or the people who cross the city's limits */
  roads?: "core" | "cross";
  /** the part under the pointer, and how a part reports it */
  at?: RegionPart | null;
  mark?: (part: RegionPart) => object;
  /** stroke widths are multiplied by this: under 1 where the scene is drawn much larger than its own frame */
  thin?: number;
}

/** where a place stands in the scene's own frame, and where its picture's top is: for a label or a leader */
export const spot = (id: PlaceId): { x: number; y: number; top: number } => {
  if (id === "core") {
    const [x, y] = iso(CORE[0], CORE[1]);
    return { x, y, top: y - PICS.downtown[3] * PIC };
  }
  const p = placeOf(id);
  const [x, y] = iso(p.at[0], p.at[1]);
  return { x, y, top: y - PICS[p.pic][3] * PIC };
};
/** a point on the ground, for a label's leader */
export const ground = (x: number, z: number) => iso(x, z);

/* the admin drawing's three trips, on the ground: in from outside (the roads from the west), across the city,
   and out to work elsewhere (the roads to the east and south) */
const CROSS_IN: Pt[][] = [ROADS.c, ROADS.d, ROADS.e];
const WITHIN: Pt[][] = [
  [[-2.6, 3.4], [-2.4, 2.6], [-1.6, 2.2]],
  [[3.4, -0.6], [3.0, 0.2], [2.6, 0.9]],
];
const CROSS_OUT: Pt[][] = [back(ROADS.b), back(ROADS.f)];
const toD = (pts: Pt[]) => curve(pts.map(([x, z]) => iso(x, z)));

/** The scene, in its own frame (340 by RH), as SVG parts for a caller's own svg: no words. */
export function Region({ metro = 1, limits = 0, strips = 1, roads = "core", at = null, mark, thin = 1 }: RegionProps) {
  const w = (n: number) => n * thin;
  const land = useId();
  const say = (part: RegionPart) => (mark ? mark(part) : {});
  const toCore = roads === "core";
  const cross = roads === "cross";
  /* a trip is painted with what stands: after everything behind its nearest point, so a traveller passes
     behind the buildings in front of the road and is never drawn on a roof */
  const nearest = (pts: Pt[]) => Math.max(...pts.map(([x, z]) => iso(x, z)[1])) + 0.01;
  const trip = (key: string, pts: Pt[], n: number, color: string, secs: number, part: RegionPart) => ({
    y: nearest(pts),
    node: <Travellers key={key} d={toD(pts)} n={n} color={color} secs={secs} o={at && at !== part && at !== "core" ? 0.3 : 1} />,
  });
  const stack: { y: number; node: ReactNode }[] = [
    ...STANDS.map((s, k) => ({ y: iso(s.at[0], s.at[1])[1], node: <Stand key={`s${k}`} at={s.at} pic={s.pic} /> })),
    ...PLACES.map((p) => ({ y: iso(p.at[0], p.at[1])[1], node: <Stand key={p.id} at={p.at} pic={p.pic} /> })),
    /* workers on their way to the core: a place with a stronger tie has more of them on the road */
    ...(toCore ? PLACES.map((p) => trip(`t${p.id}`, ROADS[p.id as Exclude<PlaceId, "core">], p.go, C.teal, p.id === "far" ? 13 : 10, p.id)) : []),
    /* the people who cross the city's limits, and the ones who stay inside them */
    ...(cross
      ? [
          ...CROSS_IN.map((pts, k) => trip(`i${k}`, pts, 3, C.orange, 10, "in")),
          ...WITHIN.map((pts, k) => trip(`w${k}`, pts, 2, C.teal, 6, "within")),
          ...CROSS_OUT.map((pts, k) => trip(`o${k}`, pts, 2, C.teal, 9, "out")),
        ]
      : []),
  ].sort((a, b) => a.y - b.y);
  return (
    <g>
      {/* the ground is a model on a table: under every county its own side, which shows along the near edges */}
      <g transform={`translate(0 ${SIDE})`}>
        {COUNTIES.map((c) => (
          <path key={c.id} d={c.d} fill={C.mark} stroke={C.mark} strokeWidth={w(0.8)} strokeLinejoin="round" />
        ))}
        <g opacity={metro}>
          {COUNTIES.filter((c) => c.metro).map((c) => (
            <path key={c.id} d={c.d} fill={C.tealSoft} stroke={C.tealSoft} strokeWidth={w(0.8)} strokeLinejoin="round" />
          ))}
        </g>
      </g>
      {/* the counties: tiles with a gap between them, the metro's tinted */}
      {COUNTIES.map((c) => (
        <path key={c.id} d={c.d} fill={C.tint} stroke={C.white} strokeWidth={w(1.4)} strokeLinejoin="round" />
      ))}
      <g opacity={metro}>
        {COUNTIES.filter((c) => c.metro).map((c) => (
          <path key={c.id} d={c.d} fill={C.tintDeep} stroke={C.white} strokeWidth={w(1.4)} strokeLinejoin="round" />
        ))}
        {/* a little deeper than the site's deepest tint, so the metro stands off the country round it */}
        <path d={METRO_D} fill={C.tealSoft} opacity={0.2} />
      </g>
      {FIELDS.map((f, k) => (
        <path key={k} d={fieldD(f)} fill="none" stroke={C.mark} strokeWidth={w(0.6)} strokeLinecap="round" />
      ))}
      {/* the river */}
      <clipPath id={land}>
        <path d={LAND_D} />
      </clipPath>
      {/* water between two banks, with no line down its middle: with one (white dashes) it read as a road
          (2026-12-14, the user's call: keep "the river styling to not look like a road") */}
      <g clipPath={`url(#${land})`}>
        <path d={RIVER_D} fill="none" stroke={WATER.bank} strokeWidth={5.7} strokeLinejoin="round" />
        <path d={RIVER_D} fill="none" stroke={WATER.water} strokeWidth={4.6} strokeLinejoin="round" />
      </g>
      {/* the city's own limits */}
      <path d={LIMITS_D} fill={C.white} stroke={C.teal} strokeWidth={w(1.1)} strokeLinejoin="round" opacity={limits} />
      {/* the roads */}
      {LANES.map((pts, k) => (
        <path key={k} d={toD(pts)} fill="none" stroke={C.mark} strokeWidth={w(0.9)} strokeLinecap="round" />
      ))}
      {(Object.keys(ROADS) as Exclude<PlaceId, "core">[]).map((id) => (
        <g key={id}>
          <path d={roadD(id)} fill="none" stroke={C.mark} strokeWidth={w(3)} strokeLinecap="round" />
          <path d={roadD(id)} fill="none" stroke={C.white} strokeWidth={w(1.9)} strokeLinecap="round" />
        </g>
      ))}
      {/* the metro area's line, over the roads that cross it */}
      <path d={METRO_D} fill="none" stroke={C.soft} strokeWidth={w(1.5)} strokeDasharray={`${w(5)} ${w(4)}`} strokeLinejoin="round" opacity={metro} />
      {/* what stands and who travels, back to front */}
      {stack.map((s) => s.node)}
      {/* of each place's workers, how many make the trip */}
      {PLACES.map((p) => (
        <Strip key={p.id} place={p} o={strips} lit={at === p.id} />
      ))}
      {/* what the pointer finds */}
      {mark && cross && (
        <g fill="none" stroke="transparent" strokeWidth={13} strokeLinecap="round" pointerEvents="stroke">
          {CROSS_IN.map((pts, k) => (
            <path key={`i${k}`} d={toD(pts)} {...say("in")} />
          ))}
          {CROSS_OUT.map((pts, k) => (
            <path key={`o${k}`} d={toD(pts)} {...say("out")} />
          ))}
          {WITHIN.map((pts, k) => (
            <path key={`w${k}`} d={toD(pts)} {...say("within")} />
          ))}
        </g>
      )}
      {mark && toCore && (
        <g>
          <ellipse cx={spot("core").x} cy={spot("core").y - 14} rx={34} ry={34} fill="transparent" {...say("core")} />
          {PLACES.map((p) => {
            const s = spot(p.id);
            return <ellipse key={p.id} cx={s.x} cy={s.y - 8} rx={26} ry={22} fill="transparent" {...say(p.id)} />;
          })}
        </g>
      )}
    </g>
  );
}
