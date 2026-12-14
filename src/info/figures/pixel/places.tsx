import { useMemo, useState } from "react";
import { C, Fig, Key, Read, T, hot } from "../kit";
import { ADMIN_KEY, ADMIN_SAYS, LINEUP, METRO_KEY, METRO_SAYS, NEAR } from "../places";
import { PixelStage } from "./PixelStage";
import { COIN, HEAD, HEAD_OFF, P, along, block, distTo, hash, house, inside, tower, tree, walker, type House, type Pt } from "./art";
import { Iso, PX_W, Px, Stack, mix, type Col } from "./px";

/* Places and People, as pixel maps: the metro area, the admin area, the
   peers and the closest peers. A map is drawn the way pixel maps are, from
   above and to one side, every edge a two-to-one stair.

   They say what the illustrations say (../places.tsx) and read out the
   same lines: no city named, no figure made up, a strip or a row only
   showing more or fewer. */

/* ---------- Metro area ---------- */

/* A region 24 steps square: nine counties of eight, a city of towers in the middle one, six places round it and
   one farther off, a river, the roads. The counties whose places send workers to the core are the green ones
   inside the dashed line; the far place sends almost no one and its county, with the farmland south of it, is
   left outside. */
const N = 24;
const MH = 176;
const MAP = new Iso(PX_W / 2, 20, 6);
type TownId = "a" | "b" | "c" | "d" | "e" | "f" | "far";
type PlaceId = TownId | "core";
const IN_METRO = (i: number, j: number) => !(i === 2 && j <= 1);
const countyOf = (u: number, v: number): [number, number] => [Math.min(2, Math.floor(u / 8)), Math.min(2, Math.floor(v / 8))];

interface Town {
  id: TownId;
  at: Pt;
  /** of five of its workers, the ones who travel to the core: only ever more or fewer */
  go: number;
  /** its houses run along u, or along v */
  turn?: boolean;
  road: Pt[];
}
const TOWNS: Town[] = [
  { id: "a", at: [3.4, 3.4], go: 2, road: [[4.6, 4.6], [6.4, 6.0], [8.2, 8.2]] },
  { id: "b", at: [12, 3.2], go: 3, turn: true, road: [[12, 4.8], [11.6, 6.4], [12, 8.2]] },
  { id: "c", at: [3.2, 12], go: 4, road: [[4.8, 12], [6.4, 12.4], [8.2, 12]] },
  { id: "d", at: [3.6, 20.4], go: 3, road: [[4.8, 19.4], [6.2, 17.6], [8.2, 15.8]] },
  { id: "e", at: [12, 21], go: 4, turn: true, road: [[12, 19.4], [12.4, 17.4], [12, 15.8]] },
  { id: "f", at: [20.4, 20.6], go: 2, road: [[19.2, 19.4], [17.4, 17.6], [15.8, 15.8]] },
  { id: "far", at: [20.6, 3.6], go: 1, road: [[19.4, 4.8], [17.6, 6.6], [15.8, 8.2]] },
];
const townOf = (id: TownId) => TOWNS.find((t) => t.id === id)!;
const COUNTY: Record<PlaceId, [number, number]> = { a: [0, 0], b: [1, 0], c: [0, 1], d: [0, 2], e: [1, 2], f: [2, 2], far: [2, 0], core: [1, 1] };
/** the city: where its streets end */
const CITY = [8.2, 15.8] as const;
const inCity = (u: number, v: number, pad = 0) => u > CITY[0] - pad && u < CITY[1] + pad && v > CITY[0] - pad && v < CITY[1] + pad;
/** roads that join places to one another and run off the map: no one in the drawing travels them */
const LANES: Pt[][] = [
  [[3.4, 5.0], [3.0, 8.4], [3.2, 10.4]],
  [[3.2, 13.6], [2.8, 17], [3.4, 19]],
  [[5.4, 20.8], [8.6, 21.6], [10.4, 21.2]],
  [[13.6, 21.2], [16.8, 21.6], [18.8, 20.8]],
  [[5.2, 3.2], [8.4, 2.8], [10.4, 3.2]],
  [[13.6, 3.2], [16.6, 2.8], [19, 3.4]],
  [[15.8, 12], [19, 12.4], [24, 12]],
  [[20.6, 5.4], [21, 9], [20.4, 12.2]],
];
const RIVER: Pt[] = [[-1, 14.6], [2.4, 15.2], [5.2, 16.6], [7.6, 17.4], [10.6, 17.8], [14, 17.4], [16.2, 18.4], [17.2, 21], [17.6, 25]];
/** ploughed fields: a patch of the ground and which way its furrows run */
const FIELDS: [number, number, number, number, boolean][] = [
  [17.2, 9.4, 19.6, 11.2, false],
  [21.6, 9.6, 23.4, 11.4, true],
  [17.4, 13.2, 19.4, 15.2, true],
  [20.2, 13.4, 23, 15, false],
  [6, 1.2, 8, 2.4, false],
  [0.8, 7.6, 2.4, 9.6, true],
  [8.2, 22.4, 10, 23.6, false],
  [14.6, 0.8, 16.8, 2.2, true],
  [21.8, 6.4, 23.4, 8, false],
];
const fieldAt = (u: number, v: number) => FIELDS.find(([u0, v0, u1, v1]) => u >= u0 && u < u1 && v >= v0 && v < v1);

/** what is at a point of the ground. `lit`: the county under the pointer's place */
function groundAt(u: number, v: number, x: number, y: number, lit: [number, number] | null): Col {
  const [i, j] = countyOf(u, v);
  const metro = IN_METRO(i, j);
  const speck = hash(x, y);
  let c = metro ? (speck > 0.9 ? P.grassDeep : speck < 0.07 ? P.grassPale : P.grass) : speck > 0.9 ? P.dryDeep : P.dry;
  const f = fieldAt(u, v);
  if (f) {
    const stripe = Math.floor((f[4] ? u : v) * 3) % 2 === 0;
    c = metro ? (stripe ? P.straw : P.strawDeep) : stripe ? mix(P.straw, P.dry, 0.45) : mix(P.strawDeep, P.dry, 0.45);
  }
  if (inCity(u, v)) {
    /* the city's ground is paved, with a street every two steps */
    const [su, sv] = [Math.abs(((u - 8) % 2) - 1), Math.abs(((v - 8) % 2) - 1)];
    c = su > 0.74 || sv > 0.74 ? P.road : P.tintDeep;
  }
  /* a county's line: a row of dots */
  if ((Math.abs(u - 8) < 0.09 || Math.abs(u - 16) < 0.09) && Math.floor(v * 3) % 2 === 0) c = mix(c, P.slate, 0.5);
  if ((Math.abs(v - 8) < 0.09 || Math.abs(v - 16) < 0.09) && Math.floor(u * 3) % 2 === 0) c = mix(c, P.slate, 0.5);
  if (lit && lit[0] === i && lit[1] === j) c = mix(c, P.white, 0.42);
  const wet = distTo(RIVER, u, v);
  if (wet < 0.62) c = wet > 0.46 ? P.waterDeep : P.water;
  const lane = Math.min(...LANES.map((r) => distTo(r, u, v)));
  if (lane < 0.2) c = wet < 0.62 ? P.kerb : mix(P.road, c, 0.25);
  const road = Math.min(...TOWNS.map((t) => distTo(t.road, u, v)));
  if (road < 0.44) c = road > 0.29 ? P.kerb : P.road;
  return c;
}

/** a place's houses, two rows on a street, from a list that is always the same for the same place */
function housesOf(t: Town): House[] {
  const spots: Pt[] = [[-1.5, -0.85], [0, -0.9], [1.5, -0.8], [-1.4, 0.9], [0.1, 0.95], [1.6, 0.9]];
  return spots.map(([a, b], k): House => {
    const [du, dv] = t.turn ? [b, a] : [a, b];
    return { u: t.at[0] + du, v: t.at[1] + dv, w: t.turn ? 1.05 : 1.25, d: t.turn ? 1.25 : 1.05, along: t.turn ? "v" : "u", red: hash(t.at[0] + k, t.at[1]) > 0.62 };
  });
}
/** the city's buildings: where each stands, how tall, and what kind */
const TOWERS: [number, number, number, boolean, (0 | 1 | 2)?][] = [
  [9, 9, 13, false],
  [11, 9, 20, false, 1],
  [13, 9, 16, false],
  [15, 9, 9, false],
  [9, 11, 18, false, 1],
  [11, 11, 52, true, 2],
  [13, 11, 38, true, 1],
  [15, 11, 13, false],
  [9, 13, 12, false],
  [11, 13, 43, true, 1],
  [13, 13, 27, false, 1],
  [15, 13, 10, false],
  [9, 15, 8, false],
  [11, 15, 11, false],
  [13, 15, 9, false],
  [15, 15, 7, false],
];
/** where the trees stand: scattered, clear of the roads, the water, the city and the places */
const TREES_AT: Pt[] = Array.from({ length: 150 }, (_, k): Pt => [hash(k, 1) * N, hash(k, 2) * N]).filter(
  ([u, v]) =>
    u > 0.5 &&
    v > 0.5 &&
    u < N - 0.4 &&
    v < N - 0.4 &&
    !inCity(u, v, 0.6) &&
    !fieldAt(u, v) &&
    distTo(RIVER, u, v) > 1 &&
    TOWNS.every((t) => distTo(t.road, u, v) > 0.8 && Math.hypot(u - t.at[0], v - t.at[1]) > 2.7) &&
    LANES.every((r) => distTo(r, u, v) > 0.5),
);
const TEAL_WALK = walker(P.teal);

/** the ground and the model's side: painted once for each county that can be lit */
function paintGround(lit: [number, number] | null) {
  const px = new Px(PX_W, MH);
  MAP.box(px, 0, 0, N, N, 5, { left: (_a, z) => (z === 0 ? P.mid : P.soft), right: (a, z) => (a < 48 ? (z === 0 ? P.teal : P.mid) : z === 0 ? P.edge : P.mark) }, -5);
  MAP.ground(px, 0, 0, N, N, (u, v, x, y) => groundAt(u, v, x, y, lit));
  /* the metro area's line, round its counties: heavy dashes */
  const rim: Pt[] = [[0, 0], [16, 0], [16, 16], [N, 16], [N, N], [0, N], [0, 0]];
  rim.slice(0, -1).forEach((p, k) => {
    const [x0, y0] = MAP.at(p[0], p[1]);
    const [x1, y1] = MAP.at(rim[k + 1][0], rim[k + 1][1]);
    for (const dy of [0, 1]) px.line(x0, y0 + dy - 1, x1, y1 + dy - 1, P.deep, 4, 1);
  });
  return px;
}

/** the strip over a place: five of its workers, the ones who travel to the core filled */
function strip(px: Px, x: number, y: number, go: number, lit: boolean) {
  px.pill(x - 12, y, 25, 9, P.white, lit ? P.ink : P.edge);
  px.rect(x - 1, y + 8, 3, 1, P.white);
  px.set(x - 1, y + 9, lit ? P.ink : P.edge);
  px.set(x + 1, y + 9, lit ? P.ink : P.edge);
  px.set(x, y + 9, P.white);
  px.set(x, y + 10, lit ? P.ink : P.edge);
  for (let k = 0; k < 5; k++) px.blit(k < go ? HEAD : HEAD_OFF, x - 9 + k * 4, y + 3);
}

export function PxMetro() {
  const [at, setAt] = useState<PlaceId | null>(null);
  const grounds = useMemo(() => new Map<string, Px>(), []);
  const paint = (px: Px, t: number) => {
    const key = at ?? "";
    if (!grounds.has(key)) grounds.set(key, paintGround(at ? COUNTY[at] : null));
    px.d.set(grounds.get(key)!.d);
    /* the river's light: a few pixels that move with the water */
    for (let k = 0; k < 14; k++) {
      const [u, v] = along(RIVER, (k / 14 + t * 0.03) % 1);
      const [x, y] = MAP.at(u, v);
      if (px.get(x, y) === P.water) px.rect(x, y, 2, 1, P.waterPale);
    }
    const stack = new Stack();
    TOWERS.forEach(([u, v, h, glass, cap]) => stack.add(u + v + 0.7, () => (h > 22 ? tower(px, MAP, { u, v, s: 1.5, h, glass, cap }) : block(px, MAP, u - 0.75, v - 0.75, u + 0.75, v + 0.75, h))));
    TOWNS.forEach((town) => {
      housesOf(town).forEach((h, k) => {
        /* the far place has work of its own: a works with a chimney where two of its houses would be */
        if (town.id === "far" && k < 2) return;
        stack.add(h.u + h.v + 0.5, () => house(px, MAP, h));
      });
      /* workers on their way to the core: a place with a stronger tie has more of them on the road */
      for (let k = 0; k < town.go; k++) {
        const share = (t / (town.id === "far" ? 22 : 16) + (k + 0.5) / town.go) % 1;
        const [u, v] = along(town.road, share);
        stack.add(u + v, () => {
          const [x, y] = MAP.at(u, v);
          px.stand(TEAL_WALK[Math.floor(t * 4 + k) % 2], x, y, false, at && at !== town.id && at !== "core" ? () => P.soft : undefined);
        });
      }
    });
    const far = townOf("far").at;
    stack.add(far[0] + far[1] - 0.9, () => {
      block(px, MAP, far[0] - 2.1, far[1] - 1.5, far[0] + 0.5, far[1] - 0.3, 6, { top: P.roofDeep, left: (a, z) => (z === 3 && a % 3 === 1 ? P.glassDeep : P.wall), right: P.wallShade });
      const [x, y] = MAP.at(far[0] - 1.6, far[1] - 0.9, 6);
      px.rect(x, y - 9, 2, 9, P.wallDeep);
      px.rect(x, y - 10, 2, 1, P.orange);
      /* its smoke */
      for (let k = 0; k < 4; k++) {
        const up = (t * 2.2 + k * 2.6) % 10;
        px.rect(x + Math.round(up * 0.5), y - 12 - Math.round(up), 2, up > 5 ? 1 : 2, up > 6 ? P.track : P.mark);
      }
    });
    /* a farm in the county left outside */
    stack.add(20 + 12.6, () => house(px, MAP, { u: 20.2, v: 11.9, w: 1.9, d: 1.3, red: true, h: 5 }));
    TREES_AT.forEach(([u, v], k) => stack.add(u + v, () => tree(px, MAP, u, v, k)));
    stack.paint();
    TOWNS.forEach((town) => {
      const [x, y] = MAP.at(town.at[0], town.at[1]);
      strip(px, x, y - 27, town.go, at === town.id);
    });
  };
  const core = MAP.at(11, 11, 62);
  const farAt = MAP.at(20.6, 3.6);
  return (
    <Fig>
      <PixelStage
        h={MH}
        play
        paint={paint}
        label="A pixel map of a region seen from above: a city of towers on a river, six places round it and the roads between, with workers walking in from each place. The counties whose workers make the trip are inside one dashed line, the metro area; a seventh place, which sends almost no one, is in a county outside it"
      >
        <path d={`M${core[0] + 34} 12L${core[0] + 1} ${core[1] + 1}`} stroke={C.soft} strokeWidth={0.7} />
        <T x={core[0] + 30} y={9} b>
          The core
        </T>
        <path d="M33 11L72 53" stroke={C.edge} strokeWidth={0.7} />
        <T x={0} y={8} b>
          The metro area
        </T>
        <path d={`M${farAt[0] + 2} ${farAt[1] + 7}L${farAt[0] + 14} 138`} stroke={C.edge} strokeWidth={0.7} />
        <T x={PX_W} y={147} a="end" soft>
          Few of its workers
        </T>
        <T x={PX_W} y={157} a="end" soft>
          make the trip:
        </T>
        <T x={PX_W} y={167} a="end" soft>
          left outside
        </T>
        <ellipse cx={PX_W / 2} cy={MAP.at(12, 12)[1] - 16} rx={34} ry={34} fill="transparent" {...hot(setAt, "core" as PlaceId)} aria-label={METRO_SAYS.core} />
        {TOWNS.map((town) => {
          const [x, y] = MAP.at(town.at[0], town.at[1]);
          return <ellipse key={town.id} cx={x} cy={y - 8} rx={22} ry={20} fill="transparent" {...hot(setAt, town.id as PlaceId)} aria-label={METRO_SAYS[town.id]} />;
        })}
      </PixelStage>
      <Key items={METRO_KEY} />
      <Read>{at ? METRO_SAYS[at] : "Each morning workers travel to the core from the places round it. A metro area is the core’s county and every county tied to it by that trip."}</Read>
    </Fig>
  );
}

/* ---------- Admin area ---------- */

/* The city seen closer, twelve steps square: its towers on their streets, the line of its own limits round them,
   and outside the line the houses and the roads in. Who crosses the line is what moves: people who live
   outside come in (the accent), people who live inside go out or stay in (the teal). */
const AH = 172;
const TOWN = new Iso(PX_W / 2, 16, 12);
const LIMITS: Pt[] = [[2.5, 2.5], [6.9, 2.5], [6.9, 1.8], [9.8, 1.8], [9.8, 6.3], [10.6, 6.3], [10.6, 9.8], [4.2, 9.8], [4.2, 9.2], [2.5, 9.2]];
const LIMITS_RUN: Pt[] = [...LIMITS, LIMITS[0]];
/** where the city's buildings stand, row by row from the far side, and how tall each is */
const CELL = [3.45, 5.15, 6.85, 8.55];
const TALL = [
  [16, 24, 30, 18],
  [22, 64, 50, 20],
  [18, 56, 36, 16],
  [12, 16, 14, 10],
];
const onPad = (u: number, v: number) => CELL.some((c) => Math.abs(u - c) < 0.76) && CELL.some((c) => Math.abs(v - c) < 0.76);
type AdminPart = "in" | "out" | "within";
/** the trips: where each runs, and who makes it */
const TRIPS: { part: AdminPart; run: Pt[]; n: number }[] = [
  { part: "in", run: [[0, 6], [2.5, 6], [3.1, 6]], n: 3 },
  { part: "in", run: [[6, 12], [6, 9.8], [6, 9.45], [7.6, 9.45]], n: 3 },
  { part: "out", run: [[9.5, 4.3], [9.8, 4.3], [12, 4.3]], n: 2 },
  { part: "out", run: [[6, 1.5], [6, 0]], n: 1 },
  { part: "within", run: [[4.6, 9.5], [5.6, 9.5]], n: 1 },
  { part: "within", run: [[9.45, 2.4], [9.45, 5.9]], n: 2 },
];
const OUT_ROADS: Pt[][] = [
  [[0, 6], [2.5, 6]],
  [[6, 12], [6, 9.8]],
  [[9.8, 4.3], [12, 4.3]],
  [[6, 2.5], [6, 0]],
];
const POND: Pt[] = [[-0.5, 9.6], [1.2, 10.2], [2.2, 11.2], [2.6, 12.5]];
const HOMES: House[] = [
  { u: 0.9, v: 4.7, w: 1.1, d: 0.9 },
  { u: 1.5, v: 7.3, w: 1.1, d: 0.9, red: true },
  { u: 0.9, v: 2.2, w: 1.1, d: 0.9, red: true },
  { u: 3.3, v: 1.0, w: 1.1, d: 0.9 },
  { u: 1.2, v: 0.9, w: 0.9, d: 1.1, along: "v" },
  { u: 8.6, v: 0.8, w: 1.1, d: 0.9, red: true },
  { u: 11.1, v: 3.1, w: 0.9, d: 1.1, along: "v" },
  { u: 11.1, v: 1.2, w: 1.1, d: 0.9 },
  { u: 11.2, v: 5.6, w: 0.9, d: 1.1, along: "v", red: true },
  { u: 4.7, v: 10.9, w: 1.1, d: 0.9 },
  { u: 7.5, v: 11.1, w: 1.1, d: 0.9, red: true },
  { u: 9.4, v: 11.0, w: 0.9, d: 1.1, along: "v" },
  { u: 11.3, v: 11.0, w: 1.1, d: 0.9 },
  { u: 3.2, v: 10.6, w: 0.9, d: 1.0, along: "v", red: true },
  { u: 11.4, v: 7.6, w: 0.9, d: 1.1, along: "v" },
];
const GREEN_AT: Pt[] = Array.from({ length: 70 }, (_, k): Pt => [hash(k, 5) * 12, hash(k, 9) * 12]).filter(
  ([u, v]) =>
    u > 0.3 &&
    v > 0.3 &&
    u < 11.8 &&
    v < 11.8 &&
    (!inside(LIMITS, u, v) || (u > 9.9 && v > 6.5)) &&
    distTo(LIMITS_RUN, u, v) > 0.3 &&
    OUT_ROADS.every((r) => distTo(r, u, v) > 0.6) &&
    distTo(POND, u, v) > 1 &&
    HOMES.every((h) => Math.hypot(u - h.u, v - h.v) > 0.95),
);
function paintTown() {
  const px = new Px(PX_W, AH);
  TOWN.box(px, 0, 0, 12, 12, 5, { left: (_a, z) => (z === 0 ? P.edge : P.mark), right: (_a, z) => (z === 0 ? P.slate : P.edge) }, -5);
  TOWN.ground(px, 0, 0, 12, 12, (u, v, x, y) => {
    const speck = hash(x, y);
    const line = distTo(LIMITS_RUN, u, v);
    if (inside(LIMITS, u, v)) {
      if (u > 9.85 && v > 6.35) return line < 0.07 ? P.teal : speck > 0.9 ? P.grassDeep : P.grass;
      const c = onPad(u, v) ? P.mark : P.road;
      /* a band of the teal along the inside of the line */
      return line < 0.07 ? P.teal : line < 0.3 ? mix(c, P.mid, 0.3) : c;
    }
    if (line < 0.07) return P.teal;
    let c: Col = speck > 0.9 ? P.grassDeep : speck < 0.07 ? P.grassPale : P.grass;
    const wet = distTo(POND, u, v);
    if (wet < 0.6) c = wet > 0.48 ? P.waterDeep : P.water;
    const road = Math.min(...OUT_ROADS.map((r) => distTo(r, u, v)));
    if (road < 0.3) c = road > 0.22 ? P.kerb : P.road;
    return c;
  });
  return px;
}
const WALK = { in: walker(P.orange), out: walker(P.teal), within: walker(P.teal) };
const WALK_OFF = { in: walker(P.orangePale), out: walker(P.soft), within: walker(P.soft) };

export function PxAdmin() {
  const [at, setAt] = useState<AdminPart | null>(null);
  const ground = useMemo(paintTown, []);
  const paint = (px: Px, t: number) => {
    px.d.set(ground.d);
    const stack = new Stack();
    CELL.forEach((v, j) =>
      CELL.forEach((u, i) => {
        const h = TALL[j][i];
        stack.add(u + v + 0.62, () => (h > 34 ? tower(px, TOWN, { u, v, s: 1.25, h, glass: true, cap: h > 60 ? 2 : 1 }) : block(px, TOWN, u - 0.62, v - 0.62, u + 0.62, v + 0.62, h, { top: (i + j) % 2 ? P.roof : P.roofPale, rim: P.wallShade })));
      }),
    );
    HOMES.forEach((h) => stack.add(h.u + h.v + 0.5, () => house(px, TOWN, { ...h, h: 6 })));
    GREEN_AT.forEach(([u, v], k) => stack.add(u + v, () => tree(px, TOWN, u, v, k % 2)));
    TRIPS.forEach((trip, n) => {
      for (let k = 0; k < trip.n; k++) {
        const [u, v] = along(trip.run, (t / 9 + (k + 0.5) / trip.n + n * 0.17) % 1);
        stack.add(u + v, () => {
          const [x, y] = TOWN.at(u, v);
          px.stand((at && at !== trip.part ? WALK_OFF : WALK)[trip.part][Math.floor(t * 4 + k) % 2], x, y);
        });
      }
    });
    stack.paint();
  };
  const tip = TOWN.at(2.5, 9.2);
  const into = TOWN.at(6, 11.2);
  const out = TOWN.at(11.3, 4.3);
  return (
    <Fig>
      <PixelStage
        h={AH}
        play
        paint={paint}
        label="A pixel map of a city seen closer: the line of its own limits drawn round its towers and streets, with houses and roads outside it. People who live outside walk in to work, people who live in the city walk out, and others walk inside the line"
      >
        <path d={`M30 12L${tip[0] + 1} ${tip[1] - 1}`} stroke={C.teal} strokeWidth={0.7} />
        <T x={0} y={8} b>
          The admin area
        </T>
        <T x={into[0] - 8} y={into[1] + 18} a="end" halo={C.ground}>
          In to work
        </T>
        <T x={out[0] + 10} y={out[1] + 30} a="middle" halo={C.ground}>
          Out to work
        </T>
        <g fill="none" stroke="transparent" strokeWidth={12} strokeLinecap="round" pointerEvents="stroke">
          {TRIPS.map((trip, k) => (
            <path key={k} d={"M" + trip.run.map(([u, v]) => TOWN.at(u, v).join(" ")).join("L")} {...hot(setAt, trip.part)} aria-label={ADMIN_SAYS[trip.part]} />
          ))}
        </g>
      </PixelStage>
      <Key items={ADMIN_KEY} />
      <Read>{at ? ADMIN_SAYS[at] : "Each morning people cross the city’s limits both ways, and others live and work inside them. The admin area counts only what is inside the line."}</Read>
    </Fig>
  );
}

/* ---------- Peer metros ---------- */

/* Nine metros as nine small islands, from the smallest on the left to the largest on the right: each island and
   what is built on it are drawn to the metro's size, and its pay is the coins under it. The ones close to this
   metro on both are its peers. They stand in two staggered rows only so each has room to be seen. */
const PH = 164;
const ISLE_TW = 8;
/** the foot of the far row and of the near one */
const ROWS = [80, 140];
/** how many steps square each island is, and what stands on it: [u, v, height] for a tower or a block, [u, v] for a house */
const ISLES: { n: number; built: number[][] }[] = [
  { n: 1.6, built: [[0.55, 0.6], [1.1, 1.05]] },
  { n: 1.8, built: [[0.5, 0.6], [1.25, 0.65], [0.85, 1.3]] },
  { n: 2.2, built: [[0.6, 0.6, 11], [1.55, 0.65], [0.7, 1.6], [1.6, 1.55]] },
  { n: 2.3, built: [[0.65, 0.65, 16], [1.6, 0.6, 9], [0.7, 1.65], [1.7, 1.6]] },
  { n: 2.35, built: [[0.65, 0.65, 18], [1.65, 0.7, 11], [0.7, 1.7], [1.7, 1.65]] },
  { n: 2.4, built: [[0.7, 0.65, 15], [1.7, 0.65, 12], [0.7, 1.7, 7], [1.75, 1.7]] },
  { n: 2.45, built: [[0.7, 0.7, 19], [1.7, 0.7, 10], [0.75, 1.75], [1.8, 1.7, 7]] },
  { n: 2.9, built: [[0.7, 0.7, 20], [1.75, 0.75, 30], [0.8, 1.8, 14], [1.9, 1.85, 9], [2.45, 0.6], [0.55, 2.45]] },
  { n: 3.3, built: [[0.7, 0.7, 26], [1.8, 0.75, 42], [0.8, 1.85, 33], [1.95, 1.95, 20], [2.8, 0.7, 12], [0.7, 2.8, 10], [2.75, 2.0], [2.0, 2.8]] },
];
const ISLE_AT = ISLES.map((_, k) => 15 + k * 31);
const baseOf = (k: number) => ROWS[k % 2];
const SLAB = { here: [P.mid, P.teal], peer: [P.wood, P.brown], other: [P.mark, P.edge] } as const;
/** one island: its ground, its side in its kind's colour, what is built on it */
function isle(px: Px, x: number, base: number, n: number, built: readonly number[][], kind: keyof typeof SLAB, lit: boolean, tw = ISLE_TW) {
  const iso = new Iso(x, base - n * tw, tw);
  const [l, r] = SLAB[kind];
  iso.box(px, 0, 0, n, n, 4, { left: l, right: r }, -4);
  iso.ground(px, 0, 0, n, n, (_u, _v, gx, gy) => (hash(gx, gy) > 0.88 ? P.grassDeep : P.grass));
  if (lit) {
    const c = [iso.at(0, 0), iso.at(n, 0), iso.at(n, n), iso.at(0, n)];
    c.forEach((p, k) => px.line(p[0], p[1], c[(k + 1) % 4][0], c[(k + 1) % 4][1], P.ink));
  }
  [...built]
    .sort((a, b) => a[0] + a[1] - b[0] - b[1])
    .forEach(([u, v, h], k) => {
      if (!h) house(px, iso, { u, v, w: 0.8, d: 0.66, along: k % 2 ? "v" : "u", red: hash(u * 7 + n, v) > 0.55, h: 4 });
      else if (h > 17) tower(px, iso, { u, v, s: 0.85, h: Math.round(h * 1.15), glass: true, cap: h > 30 ? 2 : 0 });
      else block(px, iso, u - 0.42, v - 0.42, u + 0.42, v + 0.42, Math.round(h * 1.15), { top: P.roofPale, rim: P.wallShade });
    });
}

export function PxPeers() {
  const [at, setAt] = useState<number | null>(null);
  const paint = (px: Px) => {
    /* the far row, then the near one over it */
    [0, 1].forEach((row) =>
      LINEUP.forEach((m, i) => {
        if (i % 2 !== row) return;
        isle(px, ISLE_AT[i], baseOf(i), ISLES[i].n, ISLES[i].built, m.kind, at === i);
        for (let k = 0; k < m.pay; k++) px.blit(COIN, Math.round(ISLE_AT[i] - m.pay * 2.5) + k * 5, baseOf(i) + 7);
      }),
    );
  };
  const here = LINEUP.findIndex((m) => m.kind === "here");
  return (
    <Fig>
      <PixelStage h={PH} paint={paint} label="Nine metros drawn as small islands from the smallest to the largest, with pay under each as one to three coins; the three closest to this metro in both size and pay are its peers">
        <T x={ISLE_AT[here]} y={9} a="middle" b>
          This metro
        </T>
        <path d={`M${ISLE_AT[here]} 12V${baseOf(here) - ISLES[here].n * ISLE_TW - 20}`} stroke={C.edge} strokeWidth={0.7} />
        <T x={0} y={PH - 3} soft>
          ← smaller metros
        </T>
        <T x={PX_W} y={PH - 3} a="end" soft>
          larger →
        </T>
        {LINEUP.map((m, i) => (
          <rect key={i} x={ISLE_AT[i] - ISLES[i].n * ISLE_TW} y={baseOf(i) - ISLES[i].n * ISLE_TW - 30} width={ISLES[i].n * ISLE_TW * 2} height={ISLES[i].n * ISLE_TW + 44} fill="transparent" {...hot(setAt, i)} aria-label={m.why} />
        ))}
      </PixelStage>
      <Key
        items={[
          [C.teal, "This metro"],
          [C.brown, "Its peers"],
          [C.mark, "Other metros"],
        ]}
      />
      <Read>{at == null ? "Each island is a metro, drawn to its size, with its pay under it: more coins, higher pay. Peers are the ones close on both." : LINEUP[at].why}</Read>
    </Fig>
  );
}

/* ---------- Closest peers ---------- */

/* The match as a map of water: every place an island, set as far from this one as it is different on all the
   measures together. The few inside the ring are its closest peers. What stands on an island follows what its
   line says of it (far smaller, far larger, different on nearly everything). */
const NH = 168;
const SEA: readonly [number, number] = [PX_W / 2, 82];
const RING = 60;
/** where each of the places round this one lies on the water, in the order of NEAR: the first four inside the ring */
const LIES: [number, number][] = [[-42, -22], [44, -18], [-30, 30], [40, 32], [-78, 50], [-92, -40], [100, 46], [-118, 16], [118, -32]];
/** what each of the places round this one looks like, in the order of NEAR */
const ROUND: { n: number; built: number[][] }[] = [
  { n: 1.8, built: [[0.55, 0.55, 14], [1.3, 0.55], [0.6, 1.3], [1.35, 1.3, 8]] },
  { n: 1.8, built: [[0.55, 0.55, 12], [1.3, 0.6, 9], [0.6, 1.3], [1.35, 1.3]] },
  { n: 1.8, built: [[0.6, 0.55, 15], [1.3, 0.55], [0.55, 1.3, 8], [1.35, 1.35]] },
  { n: 1.8, built: [[0.55, 0.6, 13], [1.35, 0.55, 8], [0.6, 1.35], [1.35, 1.3]] },
  { n: 1.8, built: [[0.55, 0.55, 16], [1.3, 0.55, 9], [0.6, 1.3], [1.35, 1.3]] },
  { n: 1.8, built: [[0.55, 0.55], [1.3, 0.55], [0.55, 1.3], [1.3, 1.3]] },
  { n: 1.2, built: [[0.6, 0.6, 12]] },
  { n: 2.6, built: [[0.65, 0.65, 22], [1.6, 0.7, 30], [0.75, 1.65, 18], [1.75, 1.75, 11], [2.2, 0.55, 9], [0.55, 2.15]] },
  { n: 1.7, built: [[0.6, 0.65], [1.2, 1.15]] },
];
const isleAt = (k: number): [number, number] => [SEA[0] + LIES[k][0], SEA[1] + LIES[k][1]];

export function PxNearest() {
  const [at, setAt] = useState<number | null>(null);
  const paint = (px: Px, t: number) => {
    /* the water, with its light moving across it */
    px.pill(0, 12, PX_W, NH - 24, P.water);
    px.pill(0, 12, PX_W, 1, P.water);
    for (let k = 0; k < 90; k++) {
      const x = Math.floor(hash(k, 3) * PX_W);
      const y = 14 + Math.floor(hash(k, 7) * (NH - 30));
      const on = (Math.floor(t * 1.5 + hash(k, 1) * 6) % 6) < 2;
      px.rect(x + (on ? 1 : 0), y, 3, 1, on ? P.waterPale : P.waterDeep);
    }
    /* the ring the nearest few are inside */
    for (let a = 0; a < 150; a++) if (a % 3 < 2) px.set(Math.round(SEA[0] + Math.cos((a / 150) * Math.PI * 2) * RING), Math.round(SEA[1] + 4 + Math.sin((a / 150) * Math.PI * 2) * RING * 0.72), P.white);
    const order = NEAR.map((_, k) => k).sort((a, b) => isleAt(a)[1] - isleAt(b)[1]);
    const stack = new Stack();
    order.forEach((k) => {
      const [x, y] = isleAt(k);
      stack.add(y, () => isle(px, x, y + ROUND[k].n * 4, ROUND[k].n, ROUND[k].built, NEAR[k].peer ? "peer" : "other", at === k));
    });
    stack.add(SEA[1], () => isle(px, SEA[0], SEA[1] + 9, 2.0, [[0.6, 0.6, 22], [1.45, 0.6, 10], [0.65, 1.45], [1.5, 1.45, 8]], "here", false));
    stack.paint();
  };
  return (
    <Fig>
      <PixelStage h={NH} play paint={paint} label="A place on an island at the centre and nine others on islands round it, each as far away as it is different on all the measures together; the four nearest, inside a ring, are its closest peers">
        <T x={0} y={8} b>
          Its closest peers
        </T>
        <path d={`M40 11L${SEA[0] - 50} ${SEA[1] - 20}`} stroke={C.edge} strokeWidth={0.7} />
        <T x={SEA[0]} y={SEA[1] - 30} a="middle" b halo="#a4ccd6">
          This place
        </T>
        <T x={PX_W} y={NH - 3} a="end" soft>
          farther away: less like it →
        </T>
        {NEAR.map((p, k) => {
          const [x, y] = isleAt(k);
          return <circle key={k} cx={x} cy={y - 4} r={17} fill="transparent" {...hot(setAt, k)} aria-label={p.why} />;
        })}
      </PixelStage>
      <Key
        items={[
          [C.teal, "This place"],
          [C.brown, "Its closest peers"],
          [C.mark, "Other places"],
        ]}
      />
      <Read>{at == null ? "Each island is a place, set as far from this one as it is different on all the measures together. The few nearest are its closest peers." : NEAR[at].why}</Read>
    </Fig>
  );
}
