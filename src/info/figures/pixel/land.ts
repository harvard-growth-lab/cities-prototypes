import { growCity, paintCity, type City, type CitySpec, type Pt } from "./city";
import { Iso, PX_W, Px } from "./px";

/* The one made-up region the pixel drawings of a place share: a city of
   towers on a river, six places round it and a seventh that keeps to
   itself, and the country between and beyond. Metro area draws all of it;
   Admin area looks closer at its city; Tradability draws the metro area
   again and asks where a firm's buyers are. So a reader meets one place, and
   each term says something else about it.

   It is grown once (./city.ts) and painted once for each of the two
   distances it is seen from; a scene copies the painting and writes its
   notes over it. Far more ground is grown than is shown, so the drawing is
   map from edge to edge. */

/** the city's middle, on a ground 243 steps square */
export const MID = 121.5;
/** a point given by how far it is from the city's middle */
export const off = (du: number, dv: number): Pt => [MID + du, MID + dv];
/** a county is this many steps square; the city's own county is centred on it */
export const COUNTY = 35.5;

export type TownId = "a" | "b" | "c" | "d" | "e" | "f" | "far";
/** the places round the city: where each is, and of five of its workers how many travel to the core (only
 *  ever more or fewer). The far one sends almost no one: its county is the one left out of the metro area. */
export const TOWNS: readonly { id: TownId; at: Pt; go: number }[] = [
  { id: "a", at: [-37, -37], go: 2 },
  { id: "b", at: [0, -40], go: 3 },
  { id: "c", at: [-40, 0], go: 4 },
  { id: "d", at: [-36, 38], go: 3 },
  { id: "e", at: [1, 42], go: 4 },
  { id: "f", at: [38, 37], go: 2 },
  { id: "far", at: [39, -36], go: 1 },
];

const H = COUNTY / 2;
/** the metro area, as far from the city's middle: the nine counties less the far place's, at the right of the picture */
export const METRO: readonly Pt[] = [
  [-3 * H, -3 * H],
  [H, -3 * H],
  [H, -H],
  [3 * H, -H],
  [3 * H, 3 * H],
  [-3 * H, 3 * H],
];
/** The city's own limits, as far from its middle: each side is then moved onto the street nearest it, so the
 *  line runs down streets. The line lies on the ground and the buildings in front of it hide it (the user's
 *  call, 2026-12-15), so it is laid on the streets where most of it is still in sight: round the towers and
 *  the blocks about them, among the lower rows. Nearer the towers all of it is hidden. The city goes on past. */
const LIMITS_NEAR: readonly Pt[] = [[-29, -26], [13, -26], [13, -18], [26, -18], [26, 17], [20, 17], [20, 25], [-17, 25], [-17, 17], [-29, 17]];
const nearest = (lines: readonly number[], at: number) => lines.reduce((best, s) => (Math.abs(s - at) < Math.abs(best - at) ? s : best));
/** the limits on the ground a city has laid these streets on */
const limitsOn = (us: readonly number[], vs: readonly number[]): Pt[] => LIMITS_NEAR.map(([du, dv]) => [nearest(us, MID + du), nearest(vs, MID + dv)]);

const SPEC: CitySpec = {
  size: 243,
  seed: 7,
  centres: [
    { at: off(0, 0), w: 1, r: 24 },
    { at: off(-37, -37), w: 0.52, r: 8 },
    { at: off(0, -40), w: 0.54, r: 8.4 },
    { at: off(-40, 0), w: 0.58, r: 9 },
    { at: off(-36, 38), w: 0.52, r: 8 },
    { at: off(1, 42), w: 0.58, r: 8.6 },
    { at: off(38, 37), w: 0.52, r: 8 },
    { at: off(39, -36), w: 0.5, r: 8.2, works: true },
    /* places beyond the picture's own counties */
    { at: off(-78, -10), w: 0.46, r: 7 },
    { at: off(10, -80), w: 0.44, r: 7 },
    { at: off(80, 8), w: 0.46, r: 7.4 },
    { at: off(-12, 82), w: 0.44, r: 7 },
    { at: off(74, -74), w: 0.42, r: 6.4 },
    { at: off(-72, 72), w: 0.42, r: 6.4 },
    { at: off(-76, -72), w: 0.4, r: 6 },
    { at: off(78, 74), w: 0.4, r: 6 },
  ],
  river: [off(-122, 18), off(-86, 28), off(-58, 34), off(-38, 37), off(-16, 39), off(6, 37), off(20, 42), off(27, 58), off(31, 84), off(42, 122)],
  riverW: 3.4,
  roads: [
    [off(-37, -37), off(-31, -30), off(-25, -25)],
    [off(0, -40), off(-0.5, -36), off(0, -32)],
    [off(-40, 0), off(-36, -0.5), off(-32, 0)],
    [off(-36, 38), off(-30, 31), off(-24, 25)],
    [off(1, 42), off(1, 38), off(0, 34)],
    [off(38, 37), off(31, 31), off(25, 25)],
    [off(39, -36), off(31, -30), off(25, -25)],
    [off(-78, -10), off(-60, -5), off(-48, 0)],
    [off(10, -80), off(5, -62), off(0, -48)],
    [off(80, 8), off(56, 3), off(34, 0)],
    [off(-12, 82), off(-5, 64), off(1, 50)],
    [off(74, -74), off(58, -56), off(46, -43)],
    [off(-72, 72), off(-56, 57), off(-43, 45)],
    [off(-76, -72), off(-58, -56), off(-44, -44)],
    [off(78, 74), off(58, 56), off(45, 44)],
  ],
};
let grown: City | null = null;
export const land = (): City => (grown ??= growCity(SPEC));

/** every drawing of the region is this tall */
export const LAND_H = 540;
/** the region from far off, the whole metro area in sight; and its city from nearer. In both the city's middle
 *  falls a little under the canvas's, so its towers rise over it. */
export const WIDE = new Iso(PX_W / 2, LAND_H / 2 + 16 - MID * 4, 4);
export const NEAR = new Iso(PX_W / 2, LAND_H / 2 + 30 - MID * 8, 8);
/** the area a drawing of the region is about: the metro area, or the city inside its own limits */
export type About = "metro" | "admin";
/** What stands outside that area is stepped back: greyed (./px.ts, stepBack) and paled this far toward the
 *  paper, so the area itself is the only part of the map in colour. The user's calls: 2026-12-15, "slightly
 *  reduce the opacity of things outside the metro (for metro term) and outside admin (for admin term)", when
 *  it was a quarter of the way to the paper and kept its colour; 2026-12-17, the dense map "is making
 *  metro/admin areas blend together - revise to be more distinct, whether by reducing opacity of parts that
 *  aren't the focus on the term or something else". It is in the painting, not a veil over it: the area
 *  itself is untouched, and a veil over the outside had made "the whole thing look too faded" (2026-12-14). */
const BACK = 0.4;
/** whether a point, given from the city's middle, is inside a shape whose sides run along the ground's axes */
const inside = (shape: readonly Pt[], du: number, dv: number) => {
  let odd = false;
  shape.forEach(([au, av], e) => {
    const [bu, bv] = shape[(e + 1) % shape.length];
    if (av > dv !== bv > dv && du < au + ((dv - av) / (bv - av)) * (bu - au)) odd = !odd;
  });
  return odd;
};
const done = new Map<string, Px>();
/** The region as painted from one of the two distances, for a drawing about one area of it or about none:
 *  painted once, then kept. */
export function painted(view: Iso, about?: About): Px {
  const key = `${view.tw} ${about}`;
  let px = done.get(key);
  if (!px) {
    px = new Px(PX_W, LAND_H);
    const area = about && (about === "metro" ? METRO : limits());
    paintCity(px, view, land(), area ? { back: (u, v) => (inside(area, u - MID, v - MID) ? 0 : BACK) } : {});
    done.set(key, px);
  }
  return px;
}

/** the city's own limits, as far from its middle */
export const limits = (): Pt[] => limitsOn(land().us, land().vs).map(([u, v]) => [u - MID, v - MID]);
