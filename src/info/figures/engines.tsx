import type { ReactNode } from "react";
import { C, People, Sprite, Svg, T, W, hot, press } from "./kit";
import { Icon, type IconName } from "./icons";
import type { SpriteName } from "./sprites";

/* ================= a mark that is a thing ================= */

/** something a graphic names and draws: a rendered object where there is one, a flat pictogram where there is not */
export interface Thing {
  name: string;
  icon?: IconName;
  sprite?: SpriteName;
}
/** what the graphics call each rendered object they name: as a heading, and inside a sentence */
const NAMES: Partial<Record<SpriteName, readonly [string, string]>> = {
  soap: ["Soap", "bars of soap"],
  mask: ["Face masks", "face masks"],
  box: ["Cardboard boxes", "cardboard boxes"],
  bucket: ["Plastic buckets", "plastic buckets"],
  chair: ["Office chairs", "office chairs"],
  shelving: ["Steel shelving", "steel shelving"],
  nut: ["Steel nuts", "steel nuts"],
  tire: ["Car tires", "car tires"],
  fridge: ["Refrigerators", "refrigerators"],
  battery: ["Car batteries", "car batteries"],
  toaster: ["Toasters", "toasters"],
  camera: ["Security cameras", "security cameras"],
  robot: ["Industrial robots", "industrial robots"],
  clock: ["Alarm clocks", "alarm clocks"],
  fork: ["Forks", "forks"],
  lamp: ["Table lamps", "table lamps"],
  xray: ["X-ray tables", "X-ray tables"],
  compressor: ["Air compressors", "air compressors"],
  medicine: ["Packaged medicine", "packaged medicine"],
  forklift: ["Forklifts", "forklifts"],
  glucose: ["Glucose meters", "glucose meters"],
  corn: ["Corn", "corn"],
};
export const thingName = (key: SpriteName) => NAMES[key]?.[0] ?? key;
export const thingPlural = (key: SpriteName) => NAMES[key]?.[1] ?? key;
const thingOf = (key: SpriteName): Thing => ({ name: thingName(key), sprite: key });
/** a tint of one of the site's colours, for the ground an object stands on */
const tint = (color: string, pct = 22) => `color-mix(in srgb, ${color} ${pct}%, white)`;

/** a thing on a disc: a product in the network, on a scale, in a tree. A pictogram lies white on a filled disc; an
 *  object stands on a pale disc ringed in the colour, and is grey and faint where it is the thing not there. */
export function Chip({
  x,
  y,
  r = 11,
  icon,
  sprite,
  fill = C.teal,
  stroke,
  ink,
  ring,
  ghost,
  halo = true,
}: {
  x: number;
  y: number;
  r?: number;
  icon?: IconName;
  sprite?: SpriteName;
  fill?: string;
  stroke?: string;
  /** the pictogram's colour: white on a filled disc, grey on a hollow one, unless told */
  ink?: string;
  /** a second ring round it */
  ring?: string;
  /** an object that is not there */
  ghost?: boolean;
  /** a rim in the panel's colour, where the disc lies over lines */
  halo?: boolean;
}) {
  const solid = fill !== C.white;
  return (
    <>
      {ring && <circle cx={x} cy={y} r={r + 4} fill="none" stroke={ring} strokeWidth={2} />}
      {halo && <circle cx={x} cy={y} r={r + 2} fill={C.ground} />}
      {sprite ? (
        <>
          <circle cx={x} cy={y} r={r} fill={C.white} stroke={solid ? fill : (stroke ?? C.mark)} strokeWidth={solid ? 2 : 1.5} style={solid ? { fill: tint(fill) } : undefined} />
          <Sprite name={sprite} x={x} base={y + r * 0.64} h={r * 1.42} w={r * 1.5} ghost={ghost} />
        </>
      ) : (
        <>
          <circle cx={x} cy={y} r={r} fill={fill} stroke={stroke} strokeWidth={stroke ? 1.5 : 0} />
          {icon && r >= 7 && <Icon name={icon} x={x} y={y} size={r * 1.36} color={ink ?? (solid ? C.white : C.soft)} />}
        </>
      )}
    </>
  );
}

/* ================= a small product space ================= */

/* Sixteen everyday objects and the links between them. All of it is an illustration written here: the links
   are made up, and which objects count as complex is set by hand (the eight that sit highest in the Atlas's
   ranking of products, as the Growth Lab's Complexity Ladder explainer lists them). */
export interface PNode extends Thing {
  x: number;
  y: number;
  /** one of the more complex products */
  complex: boolean;
  /** its cluster */
  k: 0 | 1 | 2;
}
const node = (key: SpriteName, x: number, y: number, k: 0 | 1 | 2, complex = false): PNode => ({ ...thingOf(key), x, y, k, complex });
export const NODES: PNode[] = [
  node("soap", 26, 38, 0),
  node("mask", 60, 68, 0),
  node("box", 24, 98, 0),
  node("bucket", 72, 120, 0),
  node("chair", 98, 36, 0),
  node("shelving", 138, 60, 1),
  node("nut", 170, 98, 1, true),
  node("tire", 126, 124, 1),
  node("fridge", 192, 40, 1),
  node("battery", 214, 122, 1, true),
  node("toaster", 252, 34, 2, true),
  node("camera", 280, 76, 2, true),
  node("robot", 258, 118, 2, true),
  node("clock", 314, 40, 2, true),
  node("xray", 316, 110, 2, true),
  node("compressor", 226, 78, 2, true),
];
export const isComplex = (i: number) => NODES[i].complex;
export const LINKS: [number, number][] = [
  [0, 1], [1, 2], [1, 3], [1, 4], [0, 4], [2, 3],
  [4, 5], [3, 7],
  [5, 6], [5, 8], [6, 7], [6, 9], [5, 7], [8, 15], [6, 15],
  [8, 10], [9, 12], [15, 11], [15, 10],
  [10, 11], [11, 12], [10, 13], [11, 13], [11, 14], [12, 14], [13, 14],
];
export const near = (i: number) => LINKS.filter(([a, b]) => a === i || b === i).map(([a, b]) => (a === i ? b : a));
/** the products one step from what the country makes */
export const withinReach = (have: ReadonlySet<number>) =>
  NODES.map((_, i) => i).filter((i) => !have.has(i) && near(i).some((j) => have.has(j)));

/** where a node's name goes: above, below, right or left of it, whichever covers the fewest other nodes and stays in the drawing */
function placeName(i: number, r: number, h: number): { x: number; y: number; a: "start" | "middle" | "end" } {
  const n = NODES[i];
  const w = n.name.length * 6.9 + 4;
  const tries: { x: number; y: number; a: "start" | "middle" | "end" }[] = [
    { x: Math.min(Math.max(n.x, w / 2 + 2), W - w / 2 - 2), y: n.y - r - 9, a: "middle" },
    { x: Math.min(Math.max(n.x, w / 2 + 2), W - w / 2 - 2), y: n.y + r + 18, a: "middle" },
    { x: n.x + r + 8, y: n.y + 4.5, a: "start" },
    { x: n.x - r - 8, y: n.y + 4.5, a: "end" },
  ];
  const cost = (t: (typeof tries)[number]) => {
    const x0 = t.a === "middle" ? t.x - w / 2 : t.a === "start" ? t.x : t.x - w;
    const [x1, y0, y1] = [x0 + w, t.y - 12, t.y + 4];
    let c = x0 < 0 || x1 > W || y0 < 0 || y1 > h ? 20 : 0;
    NODES.forEach((m, j) => {
      if (j !== i && m.x + 14 > x0 && m.x - 14 < x1 && m.y + 14 > y0 && m.y - 14 < y1) c += 1;
    });
    return c;
  };
  return tries.reduce((best, t) => (cost(t) < cost(best) ? t : best));
}

export interface NodeLook {
  fill: string;
  stroke?: string;
  r?: number;
  /** a second ring round it */
  ring?: string;
  /** the object drawn grey and faint: the thing not made */
  ghost?: boolean;
  dim?: boolean;
}
export function Network({
  label,
  look,
  linkOn,
  onPick,
  onHover,
  names = [],
  h = 158,
  children,
}: {
  label: string;
  look: (i: number) => NodeLook;
  /** the links drawn strong */
  linkOn?: (a: number, b: number) => boolean;
  onPick?: (i: number) => void;
  onHover?: (i: number | null) => void;
  /** the nodes that carry their name */
  names?: number[];
  h?: number;
  /** marks of the graphic's own, drawn over the space */
  children?: ReactNode;
}) {
  return (
    <Svg h={h} label={label}>
      {LINKS.map(([a, b]) => {
        const on = linkOn?.(a, b);
        return (
          <line
            key={`${a}-${b}`}
            x1={NODES[a].x}
            y1={NODES[a].y}
            x2={NODES[b].x}
            y2={NODES[b].y}
            stroke={on ? C.teal : C.mark}
            strokeWidth={on ? 2 : 1.2}
            opacity={linkOn && !on ? 0.6 : 1}
          />
        );
      })}
      {NODES.map((n, i) => {
        const k = look(i);
        return (
          <g key={n.name} opacity={k.dim ? 0.4 : 1}>
            <Chip x={n.x} y={n.y} r={k.r ?? 12} sprite={n.sprite} fill={k.fill} stroke={k.stroke} ring={k.ring} ghost={k.ghost} />
            <circle
              cx={n.x}
              cy={n.y}
              r={16}
              fill="transparent"
              aria-label={n.name}
              {...(onHover ? hot(onHover, i) : {})}
              {...(onPick ? press(() => onPick(i)) : {})}
            >
              <title>{n.name}</title>
            </circle>
          </g>
        );
      })}
      {/* a name stands beside its node on whichever side is clearest of the other nodes, rimmed in the panel's colour */}
      {names.map((i) => {
        const p = placeName(i, look(i).r ?? 12, h);
        return (
          <T key={i} x={p.x} y={p.y} a={p.a} b halo={C.ground}>
            {NODES[i].name}
          </T>
        );
      })}
      {children}
    </Svg>
  );
}

/* ================= a hundred workers here, a hundred there ================= */

/** a share as a count out of a hundred people: of every hundred workers, the ones in the industry */
export function Per100({ rows, label }: { rows: readonly { text: string; n: number; color: string; says?: string }[]; label: string }) {
  const block = 74;
  return (
    <Svg h={rows.length * block - 10} label={label}>
      {rows.map((r, i) => (
        <g key={i}>
          <T x={0} y={i * block + 13}>
            {r.text}
          </T>
          <T x={W} y={i * block + 13} a="end" b>
            {r.says ?? `${r.n} in 100`}
          </T>
          <People x={6.8} y={i * block + 27} n={100} on={r.n} per={25} dx={13.6} dy={12.2} k={0.8} color={r.color} off={C.track} />
        </g>
      ))}
    </Svg>
  );
}

/** "a, b and c" */
export const listed = (names: readonly string[]) => (names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : (names[0] ?? ""));
