import { Children, type ReactNode } from "react";
import { Icon, type IconName } from "../icons";
import { C, personPath } from "../kit";
import { NOTE } from "./PixelStage";
import type { Iso } from "./px";

/* What is written over a pixel drawing (2026-12-14, the user's call: the
   city dense, "then clearly annotated to help communicate concepts"). The
   city under it is busy on purpose, so every mark here is made to read on
   any ground: a line lies on a white casing, a word wears a white rim, a
   mark is a white plate with an edge. They are SVG in the units of the
   stage's notes (./PixelStage.tsx), in the site's colours: the teal for the
   thing in question, the accent for the other party, the ink for names.

   Nothing here is see-through (the user's call the same day, on a veil
   that lay over all but the area a drawing was about: "this makes the
   whole thing look too faded. experiment with no transparency"). A limit
   is its line; a thing picked out is under a sign. */

export type XY = readonly [number, number];
/** where a point of a scene's ground falls, in the notes' units */
export const spot = (iso: Iso, u: number, v: number, z = 0): XY => {
  const [x, y] = iso.at(u, v, z);
  return [x / NOTE, y / NOTE];
};
const f1 = (n: number) => n.toFixed(1);
/** a run through points, closed where it is a shape */
const run = (pts: readonly XY[], close = false) => "M" + pts.map(([x, y]) => `${f1(x)} ${f1(y)}`).join("L") + (close ? "Z" : "");
/** a shape on a scene's ground, from its corners there */
export const shape = (iso: Iso, corners: readonly XY[]) => run(corners.map(([u, v]) => spot(iso, u, v)), true);

/** a line that reads on any ground: the colour over a white casing */
export function Cased({ d, color = C.teal, w = 1.1, dash, opacity = 1, fill = "none" }: { d: string; color?: string; w?: number; dash?: string; opacity?: number; fill?: string }) {
  return (
    <g opacity={opacity} fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={d} stroke={C.white} strokeWidth={w + 1.5} opacity={0.92} />
      <path d={d} stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinecap={dash ? "butt" : "round"} fill={fill} />
    </g>
  );
}

/** a thin line from a word to the thing it names, a dot on the thing */
export function Leader({ from, to, color = C.ink }: { from: XY; to: XY; color?: string }) {
  const d = `M${f1(from[0])} ${f1(from[1])}L${f1(to[0])} ${f1(to[1])}`;
  return (
    <g fill="none">
      <path d={d} stroke={C.white} strokeWidth={1.7} strokeLinecap="round" opacity={0.9} />
      <path d={d} stroke={color} strokeWidth={0.6} />
      <circle cx={to[0]} cy={to[1]} r={1.3} fill={C.white} stroke={color} strokeWidth={0.6} />
    </g>
  );
}

/** A movement from one place to another: a bowed line with an arrow's head, its dashes running toward the head
 *  (the stylesheet's .gp-run; they stand still under prefers-reduced-motion). `w` says more or fewer. */
export function Flow({ from, to, bow = 0.16, color = C.teal, w = 1.4, opacity = 1 }: { from: XY; to: XY; bow?: number; color?: string; w?: number; opacity?: number }) {
  const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
  const len = Math.hypot(dx, dy) || 1;
  /* the line stops short of where it is going, and its head stands there */
  const short = 2.4 + w;
  const end: XY = [to[0] - (dx / len) * short, to[1] - (dy / len) * short];
  const mid: XY = [(from[0] + end[0]) / 2 - dy * bow, (from[1] + end[1]) / 2 + dx * bow];
  const d = `M${f1(from[0])} ${f1(from[1])}Q${f1(mid[0])} ${f1(mid[1])} ${f1(end[0])} ${f1(end[1])}`;
  const deg = (Math.atan2(end[1] - mid[1], end[0] - mid[0]) * 180) / Math.PI;
  const s = 1.6 + w * 0.9;
  return (
    <g opacity={opacity} fill="none" strokeLinecap="round">
      {/* a wide line no one sees: a thin one is hard to point at */}
      <path d={d} stroke="transparent" strokeWidth={w + 7} pointerEvents="stroke" />
      <path d={d} stroke={C.white} strokeWidth={w + 1.5} opacity={0.9} />
      <path className="gp-run" d={d} stroke={color} strokeWidth={w} strokeLinecap="butt" />
      <path d={`M${-s} ${-s * 0.72}L${s * 0.55} 0L${-s} ${s * 0.72}Z`} transform={`translate(${f1(end[0])} ${f1(end[1])}) rotate(${f1(deg)})`} fill={color} stroke={C.white} strokeWidth={0.5} strokeLinejoin="round" />
    </g>
  );
}

/** A white plate over the city, pinned to a point of it by a small nib under its middle. `aside`: the plate
 *  stands so far to one side of the point (a place whose plate would lie across what is drawn over it); its
 *  nib is still over the point where the plate reaches that far, else at its near corner, leaning to it. */
export function Plate({ at, w, h, lit, up = 6, aside = 0, children }: { at: XY; w: number; h: number; lit?: boolean; up?: number; aside?: number; children: ReactNode }) {
  const [x, y] = [at[0], at[1] - up];
  const left = x + aside - w / 2;
  const nib = Math.max(left + 4, Math.min(left + w - 4, x));
  const lean = Math.max(-2.4, Math.min(2.4, x - nib));
  const edge = lit ? C.ink : C.edge;
  return (
    <g>
      <path d={`M${nib - 2} ${y - 0.4}L${nib + lean} ${y + 2.6}L${nib + 2} ${y - 0.4}Z`} fill={C.white} stroke={edge} strokeWidth={lit ? 0.8 : 0.5} strokeLinejoin="round" />
      <rect x={left} y={y - h} width={w} height={h} rx={2} fill={C.white} stroke={edge} strokeWidth={lit ? 0.8 : 0.5} />
      <path d={`M${nib - 1.6} ${y - 0.5}L${nib + lean * 0.72} ${y + 1.9}L${nib + 1.6} ${y - 0.5}Z`} fill={C.white} />
      <g transform={`translate(${left} ${y - h})`}>{children}</g>
    </g>
  );
}

/** A plate of words over the city, its foot's middle on a point: a line of text to each child. It is sized in
 *  the words' own size (em), not the drawing's, so it fits them at any width of the panel. `ch`: its longest
 *  line, in characters. `stripe`: a band of a group's colour down its left. `hang`: it hangs from the point
 *  instead, so many lines down (a second row of plates under a first). */
export function Tag({ at, ch, stripe, lit, hang, children }: { at: XY; ch: number; stripe?: string; lit?: boolean; hang?: number; children: ReactNode }) {
  const rows = Children.count(children);
  const w = ch * 0.53 + (stripe ? 1.5 : 1.1);
  const h = rows * 1.2 + 0.5;
  const edge = lit ? C.ink : C.edge;
  return (
    <svg className="gp-tag" x={at[0]} y={at[1]} overflow="visible">
      <g style={{ transform: `translate(${-w / 2}em, ${hang === undefined ? -h : hang * (h + 0.25)}em)` }}>
        <rect width={`${w}em`} height={`${h}em`} rx="0.24em" fill={C.white} stroke={edge} strokeWidth={lit ? 0.8 : 0.5} />
        {stripe && <rect x="0.1em" y="0.1em" width="0.36em" height={`${h - 0.2}em`} rx="0.16em" fill={stripe} />}
        {Children.map(children, (line, i) => (
          <text x={stripe ? "0.8em" : "0.55em"} y={`${1.08 + i * 1.2}em`} fill={C.ink}>
            {line}
          </text>
        ))}
      </g>
    </svg>
  );
}

/** A round sign standing on a thing in the city, its point on `at`: a pictogram in white on a group's colour.
 *  Things under the same sign are of the same group. Like a Tag it is sized in the words' own size, so the
 *  pictogram is as large on a narrow panel as on a wide one. */
export function Sign({ at, icon, color, lit }: { at: XY; icon: IconName; color: string; lit?: boolean }) {
  const edge = lit ? C.ink : C.white;
  return (
    <svg className="gp-tag" x={at[0]} y={at[1]} overflow="visible">
      <svg x="-0.9em" y="-2.25em" width="1.8em" height="2.25em" viewBox="-10 -10 20 25" overflow="visible">
        <path d="M-5.2 6.6L0 14.4L5.2 6.6Z" fill={color} stroke={edge} strokeWidth={1.5} strokeLinejoin="round" />
        <circle r={8.9} fill={color} stroke={edge} strokeWidth={1.5} />
        <path d="M-4.6 7L0 13.6L4.6 7Z" fill={color} />
        <Icon name={icon} x={0} y={0} size={12.4} color={C.white} />
      </svg>
    </svg>
  );
}

/** five of a place's workers on a plate over it: the ones who make the trip filled, the others outlines */
export function Ticket({ at, go, lit, up, aside }: { at: XY; go: number; lit?: boolean; up?: number; aside?: number }) {
  return (
    <Plate at={at} w={27} h={9.5} lit={lit} up={up} aside={aside}>
      {Array.from({ length: 5 }, (_, k) => {
        const d = personPath(4.3 + k * 4.6, 4.9, 0.52);
        return k < go ? <path key={k} d={d} fill={C.teal} /> : <path key={k} d={d} fill={C.white} stroke={C.edge} strokeWidth={0.55} />;
      })}
    </Plate>
  );
}

/** a small round mark on a thing in the city: filled for the thing in question, a ring for the rest */
export function Pin({ at, color = C.teal, r = 2.2, hollow }: { at: XY; color?: string; r?: number; hollow?: boolean }) {
  return <circle cx={at[0]} cy={at[1]} r={r} fill={hollow ? C.white : color} stroke={hollow ? color : C.white} strokeWidth={hollow ? 0.9 : 0.7} />;
}
