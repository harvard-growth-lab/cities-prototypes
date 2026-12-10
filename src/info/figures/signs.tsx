import type { ReactNode } from "react";
import { C } from "./kit";

/* A sign for every term (2026-12-09): the term's idea with no words and
   nothing to press, drawn on a 48 by 48 square so it still reads at the
   22px of a row in the term list. It is the least a graphic can be, at the
   far end from the card's drawings (./look.ts sets which is shown).

   One hand throughout: the teal is the thing the term is about, the greys
   are everything else, orange is the one thing aimed at or newly arrived.
   Terms that the card draws with one engine share a sign's frame here too
   (the three commuting circles, the grid read across and down, the four
   approaches' square, the three trees), so a family reads as one. */

const line = { fill: "none", strokeWidth: 2.5, strokeLinecap: "round", strokeLinejoin: "round" } as const;
/** what a sign is built on: an axis, an outline, a link */
const k = { ...line, stroke: C.edge, strokeWidth: 2 };
/** the term's own line */
const t = { ...line, stroke: C.teal };
const ring = (stroke: string, w = 2.5) => ({ fill: C.white, stroke, strokeWidth: w });

/** A city standing on y = base, w wide from x: a sloped roof, a tower with a mast, a block. The same city in
 *  both of the signs below. `lit` cuts windows into it, where it is drawn large enough to show them (painted by
 *  the even-odd rule); without them three plain buildings side by side read as a bar chart. */
const city = (x: number, base: number, w: number, lit = false) => {
  const u = w / 34;
  const X = (v: number) => +(x + v * u).toFixed(2);
  const Y = (v: number) => +(base - v * u).toFixed(2);
  const box = (l: number, bottom: number, bw: number, bh: number) => `M${X(l)} ${Y(bottom)}V${Y(bottom + bh)}H${X(l + bw)}V${Y(bottom)}Z`;
  const walls = `M${X(0)} ${Y(0)}V${Y(14)}L${X(10)} ${Y(19)}V${Y(0)}Z` + box(12, 0, 10, 29) + box(16.1, 29, 1.8, 5) + box(24, 0, 10, 21);
  if (!lit) return walls;
  const panes = [
    [2.6, 4.5], [2.6, 9.5], [6, 4.5], [6, 9.5],
    [14.2, 5], [14.2, 12], [14.2, 19], [17.8, 5], [17.8, 12], [17.8, 19],
    [26.2, 5], [26.2, 11.5], [29.8, 5], [29.8, 11.5],
  ];
  return walls + panes.map(([l, bottom]) => box(l, bottom, 2.2, 3.6)).join("");
};

export const SIGNS: Record<string, ReactNode> = {
  /* ---------- places and people ---------- */
  /* A pair (2026-12-10, the user's call: "for metro area, have a city within a circle and for admin, have just
     the city"): the metro is the city and the smaller places around it inside one ring, the admin area is the
     city alone, on its own ground. Until then both were a map outline with a filled shape inside it, small for
     the metro and large for the city, and read as two blobs. The ring is these two signs' only: the card's
     drawings still give a place the boundary a map does. */
  msa: (
    <>
      <circle cx={24} cy={24} r={20.5} fill={C.tint} stroke={C.edge} strokeWidth={2} />
      <path d="M6 33V28.5L9.5 25.5L13 28.5V33ZM35 33V28.5L38.5 25.5L42 28.5V33Z" fill={C.tealSoft} />
      <path d={city(14.5, 33, 19)} fill={C.teal} />
    </>
  ),
  admin: (
    <>
      <path d={city(7, 40, 34, true)} fill={C.teal} fillRule="evenodd" />
      <path d="M4 43.5H44" {...k} />
    </>
  ),
  peers: (
    <>
      {[[41, 8], [43, 37], [6, 43], [42, 23], [7, 6]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={2.6} fill={C.mark} />
      ))}
      <circle cx={21} cy={26} r={14.5} fill="none" stroke={C.tealSoft} strokeWidth={1.75} strokeDasharray="3 3.2" />
      {[[29, 19], [12, 22], [25, 35]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r={3.4} {...ring(C.teal, 2.2)} />
      ))}
      <circle cx={21} cy={26} r={4.6} fill={C.teal} />
    </>
  ),
  "who-peers-admin": (
    <>
      <polyline points="5,11 15,38 25,8 35,40 43,34" {...line} stroke={C.mark} strokeWidth={2} />
      <polyline points="5,34 15,21 25,30 35,17 43,24" {...line} stroke={C.tealMid} strokeWidth={2.2} strokeDasharray="0.1 4.4" />
      <polyline points="5,30 15,17 25,26 35,13 43,20" {...t} />
    </>
  ),

  /* ---------- industries ---------- */
  /* a code's six digits: the first two held, or all six */
  naics2: (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => (i < 2 ? <rect key={i} x={3 + i * 7.2} y={17} width={5.8} height={14} rx={1.4} fill={C.teal} /> : <rect key={i} x={3.7 + i * 7.2} y={17.7} width={4.4} height={12.6} rx={1.2} {...ring(C.mark, 1.5)} />))}
    </>
  ),
  naics6: (
    <>
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} x={3 + i * 7.2} y={17} width={5.8} height={14} rx={1.4} fill={C.teal} />
      ))}
    </>
  ),
  specialization: (
    <>
      <rect x={8} y={20} width={13} height={21} rx={2} fill={C.teal} />
      <rect x={8} y={7} width={13} height={34} rx={2} {...k} />
      <rect x={27} y={34} width={13} height={7} rx={2} fill={C.tealSoft} />
      <rect x={27} y={7} width={13} height={34} rx={2} {...k} />
    </>
  ),
  tradability: (
    <>
      <rect x={5} y={8} width={22} height={8} rx={2} fill={C.teal} />
      <path d="M30 12H43M39 8l4 4-4 4" {...t} />
      <rect x={5} y={20} width={22} height={8} rx={2} fill={C.tealSoft} />
      <path d="M30 24H36" {...line} stroke={C.tealSoft} />
      <rect x={5} y={32} width={22} height={8} rx={2} fill={C.mark} />
    </>
  ),
  rca: (
    <>
      <rect x={6} y={9} width={7} height={33} rx={1.5} fill={C.teal} />
      <rect x={16} y={30} width={7} height={12} rx={1.5} fill={C.mark} />
      <rect x={26} y={15} width={7} height={27} rx={1.5} fill={C.teal} />
      <rect x={36} y={34} width={7} height={8} rx={1.5} fill={C.mark} />
      <path d="M3 24H45" fill="none" stroke={C.soft} strokeWidth={2} strokeDasharray="3 3" />
    </>
  ),

  /* ---------- complexity ---------- */
  complexity: (
    <>
      {[6, 19, 32].map((x) => (
        <rect key={x} x={x} y={33} width={10.5} height={10} rx={2} fill={C.mark} />
      ))}
      {[12.5, 25.5].map((x) => (
        <rect key={x} x={x} y={20.5} width={10.5} height={10} rx={2} fill={C.tealSoft} />
      ))}
      <rect x={19} y={8} width={10.5} height={10} rx={2} fill={C.teal} />
    </>
  ),
  coi: (
    <>
      <path d="M15 27L31 11M15 27H38M15 27L29 41" {...k} />
      <circle cx={15} cy={27} r={5.6} fill={C.teal} />
      <circle cx={31} cy={11} r={5.6} {...ring(C.orange)} />
      <circle cx={31} cy={11} r={2.2} fill={C.orange} />
      <circle cx={38.5} cy={27} r={4} {...ring(C.orange, 2.2)} />
      <circle cx={29} cy={41} r={3} {...ring(C.orange, 2)} />
    </>
  ),
  feasibility: (
    <>
      {[0, 1, 2, 3, 4].map((i) =>
        i < 3 ? (
          <rect key={i} x={5 + i * 8} y={14} width={6.4} height={20} rx={1.6} fill={C.teal} />
        ) : (
          <rect key={i} x={5.8 + i * 8} y={14.8} width={4.8} height={18.4} rx={1.4} {...ring(C.mark, 1.75)} />
        ),
      )}
    </>
  ),
};

/** a term's sign, at any size; it says nothing a screen reader needs (the term's name is beside it) */
export function Sign({ id, size = 48 }: { id: string; size?: number }) {
  const draw = SIGNS[id];
  if (!draw) return null;
  return (
    <svg className="gf-sign" viewBox="0 0 48 48" width={size} height={size} aria-hidden="true" focusable="false">
      {draw}
    </svg>
  );
}
