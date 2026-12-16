/* The glossary graphics' pictograms (2026-12-09, the user's call on the
   made-up examples: "make it less abstract"). Where a graphic once drew a
   dot, a square or "Product 3", it now draws the thing: a T-shirt, a car,
   a microchip; a worker, a home, a workplace. One hand throughout: a
   24 by 24 box, one colour, solid shapes or a 2px line, nothing finer,
   so each still reads at the 14px a network's node gives it.

   Kept as data (a list of parts, each a path and how it is painted), so
   the same drawing serves inside a graphic's SVG and inside a button. */

type Kind =
  /** filled */
  | "f"
  /** filled, holes cut by the even-odd rule */
  | "e"
  /** a 2px line */
  | "s"
  /** a 1.5px line */
  | "t"
  /** a 2.8px line */
  | "b";
type Part = readonly [Kind, string, string?];

/** a circle as a path */
const c = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const ICONS = {
  hammer: [
    ["f", "M21.4 9.6l-3.5 4.3-9.3-7.5 3.5-4.3Z"],
    ["b", "M14.3 9.6L5.5 20.4"],
  ],

  /* ---------- people and places ---------- */
  person: [
    ["f", c(12, 7, 4.2)],
    ["f", "M4 21.5a8 8 0 0 1 16 0Z"],
  ],
  house: [["f", "M12 3.5l9.5 8.2-1.3 1.5-1.2-1v8.3h-5v-5h-4v5H5v-8.3l-1.2 1-1.3-1.5Z"]],
  skyline: [["f", "M3 21V11.5h5V21ZM9 21V4h6v17ZM16 21V8.5h5V21Z"]],
  /* an open book: the glossary card's Definition, beside the skyline of its Why It Matters to a City */
  book: [["f", "M2.5 5.3c3-.7 6.3-.3 8.7 1.5v13.4c-2.4-1.6-5.7-2-8.7-1.4ZM21.5 5.3c-3-.7-6.3-.3-8.7 1.5v13.4c2.4-1.6 5.7-2 8.7-1.4Z"]],
  pin: [["e", "M12 2.5a7 7 0 0 1 7 7c0 4.6-7 12-7 12s-7-7.4-7-12a7 7 0 0 1 7-7Z" + c(12, 9.5, 2.6)]],
  pie: [
    ["s", c(12, 12, 8.5)],
    ["f", "M12 12V3.5a8.5 8.5 0 0 1 8.5 8.5Z"],
  ],

  /* ---------- kinds of work ---------- */
  fork: [
    ["s", "M7.5 3v5.2a2.4 2.4 0 0 0 4.8 0V3M9.9 3v18"],
    ["s", "M16.8 21V3c-2.2 1.6-3 4.6-2.6 9h2.6"],
  ],
  bag: [
    ["f", "M5.2 8.5h13.6l1 12.5H4.2Z"],
    ["s", "M8.8 8.5V7a3.2 3.2 0 0 1 6.4 0v1.5"],
  ],
  truck: [
    ["f", "M2 6.5h11.5v9H2Z"],
    ["f", "M14.5 9.5h3.7l3.3 3.4v2.6h-7Z"],
    ["f", c(6.3, 18.3, 2.2)],
    ["f", c(17.3, 18.3, 2.2)],
  ],
  bank: [
    ["f", "M12 3.5l9 5V10H3V8.5Z"],
    ["s", "M6 12v5.5M10 12v5.5M14 12v5.5M18 12v5.5M3.5 20.5h17"],
  ],
  code: [["s", "M8.5 7l-5 5 5 5M15.5 7l5 5-5 5"]],
  pulse: [["s", "M2.5 12.5h4.2l2.3-6 3.6 11.5 2.5-5.5h6.4"]],
  flask: [
    ["s", "M9.3 3h5.4M10.3 3v6.2L4.9 18.6c-.6 1.1.2 2.4 1.4 2.4h11.4c1.2 0 2-1.3 1.4-2.4L13.7 9.2V3"],
    ["f", "M7.6 15.5h8.8l1.6 2.9c.3.6-.1 1.3-.8 1.3H6.8c-.7 0-1.1-.7-.8-1.3Z"],
  ],
  /* the six businesses the two industry levels sort (./industries.tsx): the fork above is the restaurant */
  burger: [
    ["f", "M3.5 10.5a8.5 6.5 0 0 1 17 0Z"],
    ["b", "M4.6 13.9h14.8"],
    ["f", "M3.5 17h17v.6a2.9 2.9 0 0 1-2.9 2.9H6.4a2.9 2.9 0 0 1-2.9-2.9Z"],
  ],
  cup: [
    ["f", "M4 9.5h12.5v5.8a4.7 4.7 0 0 1-4.7 4.7H8.7A4.7 4.7 0 0 1 4 15.3Z"],
    ["s", "M16.5 11.3h1.4a2.4 2.4 0 0 1 0 4.8h-1.4"],
    ["s", "M8 3.2v3M12.5 3.2v3"],
  ],
  glass: [
    ["f", "M3.8 4h16.4L12 13.2Z"],
    ["s", "M12 12.5v7.6M7.8 20.3h8.4"],
  ],
  bed: [
    ["s", "M3 5v14.5M21 15.5v4"],
    ["f", c(7.4, 10.6, 2.3)],
    ["f", "M11.3 8.6h6.2a3.5 3.5 0 0 1 3.5 3.5v1.1h-9.7Z"],
    ["f", "M3 14.2h18v2.8H3Z"],
  ],
  cross: [["f", "M9 3.5h6V9h5.5v6H15v5.5H9V15H3.5V9H9Z"]],
  /* a service bell: the sector the first five of them share, accommodation and food services (the pixel
     drawing of the two levels, ./pixel/industries.tsx) */
  bell: [
    ["f", c(12, 5.6, 1.9)],
    ["f", "M4 16.4a8 8 0 0 1 16 0Z"],
    ["b", "M3.6 19.8h16.8"],
  ],
  coin: [
    ["s", c(12, 12, 8.5)],
    ["t", "M14.6 9.6c-.2-1-1.2-1.6-2.6-1.6-1.6 0-2.6.8-2.6 2 0 2.8 5.4 1.4 5.4 4.2 0 1.2-1.1 2-2.8 2-1.5 0-2.6-.7-2.8-1.8M12 6.3v11.4"],
  ],
} as const satisfies Record<string, readonly Part[]>;

export type IconName = keyof typeof ICONS;

const WIDTH = { s: 2, t: 1.5, b: 2.8 } as const;

function Parts({ name, color }: { name: IconName; color: string }) {
  return (
    <>
      {(ICONS[name] as readonly Part[]).map(([kind, d, transform], i) =>
        kind === "f" || kind === "e" ? (
          <path key={i} d={d} fill={color} fillRule={kind === "e" ? "evenodd" : undefined} transform={transform} />
        ) : (
          <path key={i} d={d} fill="none" stroke={color} strokeWidth={WIDTH[kind]} strokeLinecap="round" strokeLinejoin="round" transform={transform} />
        ),
      )}
    </>
  );
}

/** a pictogram inside a graphic's drawing, its middle at (x, y). Marked data-solid and .gf-ic: the Sketch
 *  style neither hatches nor wobbles something this small (src/info/info.css). */
export function Icon({ name, x, y, size = 16, color = "var(--ink)", opacity }: { name: IconName; x: number; y: number; size?: number; color?: string; opacity?: number }) {
  return (
    <g className="gf-ic" data-solid="" transform={`translate(${x - size / 2} ${y - size / 2}) scale(${size / 24})`} opacity={opacity} aria-hidden="true">
      <Parts name={name} color={color} />
    </g>
  );
}

/** the same pictogram on its own, for a button or a list */
export function IconSvg({ name, size = 16, color = "currentColor" }: { name: IconName; size?: number; color?: string }) {
  return (
    <svg className="gf-ic" viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <Parts name={name} color={color} />
    </svg>
  );
}
