import { C } from "./kit";
import { REGION_PICS, regionPicUrl } from "./region";

/* The isometric kit (2026-12-14): rendered models standing on a vector ground, seen from above and to one
   side, the way the Metro area scene (./region.tsx) is drawn. The Complexity term's illustrations use it: What
   It Takes (./complexity.tsx) and Few Places Can (./letters.tsx).

   That day the user asked for "a similar quality revision for all illustrations + sketches for the rest of the
   terms in glossary"; every term was redrawn on this kit, and she then had all of it undone but the Complexity
   term's. So:

   - its pictures (./sprites/iso/*.webp, plain files; nothing in the repo builds them) are eight: two cities
     and six everyday objects seen larger (the toaster and what stands for the know-how it takes). It also
     takes the Metro scene's own sixteen (REGION_PICS). All were rendered from that scene's camera, a true
     isometric one, so any of them can stand on the same ground;
   - where a point of the ground falls (isoAt), so a vector lot can be drawn exactly under a picture;
   - a lot, a slab with a side, square or round. The side is the model's edge, not a shadow.

   The buildings are Kenney's City Kits (kenney.nl, CC0), their colours turned to the site's slate teal and
   calmed as the metro scene's are; the objects are the NVIDIA SimReady models (CC BY 4.0) the page already
   credits. */

const urls = import.meta.glob<string>("./sprites/iso/*.webp", { eager: true, query: "?url", import: "default" });

/** each picture's pixels, the pixel its ground origin falls on, and how many pixels it gives a model unit */
const OWN = {
  city_a: [307, 275, 155.2, 194.1, 56],
  city_l: [341, 400, 161.9, 290, 56],
  toaster: [330, 281, 174.6, 217.9, 330],
  alarm: [88, 175, 45.5, 148.2, 170],
  multimeter: [177, 112, 71.7, 63.4, 170],
  forklift: [212, 266, 128.6, 161.1, 170],
  bucket: [172, 184, 72.9, 152, 170],
  nut: [165, 159, 82.8, 110.7, 170],
} as const satisfies Record<string, readonly [number, number, number, number, number]>;

type RegionName = keyof typeof REGION_PICS;
export type IsoName = keyof typeof OWN | RegionName;

/** the metro scene's pictures were rendered at this many pixels to a model unit */
const REGION_PX = 56;
const isRegion = (name: IsoName): name is RegionName => name in REGION_PICS;
/** a picture's pixels (w, h), its origin (ox, oy), its pixels to a model unit, and its file */
export const picOf = (name: IsoName) => {
  if (isRegion(name)) {
    const [w, h, ox, oy] = REGION_PICS[name];
    return { w, h, ox, oy, px: REGION_PX, url: regionPicUrl(name) };
  }
  const [w, h, ox, oy, px] = OWN[name];
  return { w, h, ox, oy, px, url: urls[`./sprites/iso/${name}.webp`] };
};

/* one model unit along the ground's two axes and straight up, as the camera sees it (45 degrees round, 35.264
   up): x runs right and down the picture, z left and down */
const EX = 0.70711;
const EY = 0.40825;
const UP = 0.8165;
/** a circle on the ground is an ellipse this much flatter than it is wide */
export const FLAT = EY / EX;

export type Pt = readonly [number, number];
/** where a point of the ground falls, for a ground whose origin is at (x0, y0) and that gives a model unit u of
 *  the drawing's own units: (x, z) on the ground, `up` above it */
export const isoAt =
  (x0: number, y0: number, u: number) =>
  (x: number, z: number, up = 0): [number, number] => [x0 + (x - z) * EX * u, y0 + (x + z) * EY * u - up * UP * u];

const path = (pts: readonly Pt[]) => "M" + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L") + "Z";

/** A picture standing with its ground origin at (x, y), u of the drawing's units to a model unit. `ghost` is the
 *  thing not there (grey and faint, as a rendered prop is); `flip` mirrors it about its origin. A picture casts
 *  no shadow. */
export function Pic({ name, x, y, u, ghost, flip, opacity }: { name: IsoName; x: number; y: number; u: number; ghost?: boolean; flip?: boolean; opacity?: number }) {
  const p = picOf(name);
  const k = u / p.px;
  return (
    <g className={"gf-sprite" + (ghost ? " is-ghost" : "")} opacity={opacity} transform={flip ? `translate(${2 * x} 0) scale(-1 1)` : undefined}>
      <image className="gf-pic" href={p.url} x={x - p.ox * k} y={y - p.oy * k} width={p.w * k} height={p.h * k} preserveAspectRatio="none" />
    </g>
  );
}
interface SlabLook {
  /** the top's colour, and the side's */
  top?: string;
  side?: string;
  /** a line round the top, and its weight and dashes */
  edge?: string;
  edgeW?: number;
  dash?: string;
  /** how thick the slab is, in the drawing's units; 0: a flat patch of ground */
  t?: number;
}

/** A lot: a slab of ground about (x, y), reaching a model units either way along x and b along z. Its side is
 *  the left face in the colour and the right face a shade darker, as the pictures are lit. */
export function Lot({ x, y, u, a, b = a, t = 3, top = C.tintDeep, side = C.mark, edge, edgeW = 1.5, dash }: { x: number; y: number; u: number; a: number; b?: number } & SlabLook) {
  const at = isoAt(x, y, u);
  const [back, right, front, left] = [at(-a, -b), at(a, -b), at(a, b), at(-a, b)];
  const down = ([px, py]: Pt): Pt => [px, py + t];
  return (
    <g>
      {t > 0 && (
        <>
          <path d={path([left, front, down(front), down(left)])} fill={side} />
          <path d={path([front, right, down(right), down(front)])} fill={side} />
          <path d={path([front, right, down(right), down(front)])} fill="#000" opacity={0.16} />
        </>
      )}
      <path d={path([back, right, front, left])} fill={top} stroke={edge} strokeWidth={edge ? edgeW : 0} strokeLinejoin="round" strokeDasharray={dash} />
    </g>
  );
}
/** A round lot about (x, y): r across in the drawing's units, seen flat as the ground is */
export function Disc({ x, y, r, t = 3, top = C.tintDeep, side = C.mark, edge, edgeW = 1.5, dash }: { x: number; y: number; r: number } & SlabLook) {
  const ry = r * FLAT;
  return (
    <g>
      {t > 0 && <path d={`M${x - r} ${y}A${r} ${ry} 0 0 0 ${x + r} ${y}V${y + t}A${r} ${ry} 0 0 1 ${x - r} ${y + t}Z`} fill={side} />}
      <ellipse cx={x} cy={y} rx={r} ry={ry} fill={top} stroke={edge} strokeWidth={edge ? edgeW : 0} strokeDasharray={dash} />
    </g>
  );
}
