import { useState } from "react";
import { C, Fig, Head, Key, Read, Seg, Sprite, Svg, T, W, hot } from "./kit";
import { Icon, type IconName } from "./icons";

/* Places and People: the metro area, the peers, net migration, GDP per
   capita. Each term opens on a general diagram in made-up numbers (a city
   and the places round it, a line-up of metros, people moving in and out),
   drawn with rendered buildings and figures; the real figures (the metro's
   outline, its places' commuting, every US metro, Boston's yearly
   migration) are the tabs after it. */

/* ---------- Metro area ---------- */

/* A boundary is drawn the way one looks on a map, not as a circle (the user's call, 2026-12-10: "use a more
   natural looking jagged boundary shape instead of circles"): long straight runs, a few square steps and a
   stretch that wanders, as county lines and city limits do. Not an even zig-zag, which reads as a cloud. Each
   is a list of corners, written by hand round what it has to hold. */
export const boundary = (corners: readonly (readonly [number, number])[]) => "M" + corners.map(([x, y]) => `${x} ${y}`).join("L") + "Z";
/** the metro's line: round the city and the five places tied to it, and clear of the sixth */
const METRO_LINE = boundary([
  [40, 58], [40, 40], [70, 40], [70, 26], [118, 26], [126, 18], [168, 18], [176, 30], [206, 24], [222, 34], [258, 34], [258, 56],
  [270, 62], [264, 84], [274, 100], [266, 118], [266, 150], [244, 150], [244, 172], [196, 172], [186, 182], [128, 182], [120, 174],
  [92, 178], [80, 166], [50, 166], [50, 146], [32, 140], [36, 118], [24, 104], [30, 84], [26, 70],
]);
/** the city's own limits, round its buildings */
const CITY_LINE = boundary([
  [120, 80], [120, 66], [140, 66], [146, 60], [170, 60], [178, 70], [188, 74], [188, 96], [180, 104], [190, 112], [186, 130], [166, 130],
  [160, 138], [134, 138], [128, 128], [112, 124], [116, 104], [108, 96], [112, 82],
]);
const CITY: [number, number] = [150, 98];
const SUBURBS: [number, number][] = [[80, 62], [58, 118], [122, 158], [212, 150], [234, 74]];
const FAR: [number, number] = [312, 100];
type MetroPart = "city" | "suburb" | "far";
const METRO_SAYS: Record<MetroPart, string> = {
  city: "The city at the core: where most of the area’s jobs are.",
  suburb: "A place in the metro area: enough of its workers make the daily trip into the city.",
  far: "Too few of its workers commute to the city: it is left outside the metro area.",
};
/** The drawing: a city, the places whose workers commute to it, and the line drawn round them all. `at` and
 *  `setAt` make its parts say what they are under the pointer. `outline` draws the metro's line and names the
 *  place left outside it; `proper` rings the city itself, a small part of the whole (a scroll explainer turns
 *  the two on step by step). */
export function MetroDrawing({
  at = null,
  setAt,
  outline = true,
  proper = false,
  properName = "The city proper",
}: {
  at?: MetroPart | null;
  setAt?: (v: MetroPart | null) => void;
  outline?: boolean;
  proper?: boolean;
  /** what the ringed city is called */
  properName?: string;
}) {
  const say = (part: MetroPart) => (setAt ? { ...hot(setAt, part), "aria-label": METRO_SAYS[part] } : {});
  const o = outline ? 1 : 0;
  return (
    <Svg h={184} label="A city with five places round it whose workers commute in, all inside one irregular boundary, the metro area; a sixth place, too far to commute, is outside it">
      <path d={METRO_LINE} fill={C.tint} stroke={C.edge} strokeWidth={1.5} strokeDasharray="5 4" strokeLinejoin="round" opacity={o} />
      {SUBURBS.map(([x, y], i) => {
        const a = Math.atan2(CITY[1] - y, CITY[0] - x);
        const [x1, y1] = [x + Math.cos(a) * 20, y + Math.sin(a) * 20];
        const [x2, y2] = [CITY[0] - Math.cos(a) * 40, CITY[1] - Math.sin(a) * 40];
        return (
          <g key={i} {...say("suburb")}>
            <path d={`M${x1} ${y1}L${x2} ${y2}`} stroke={at === "suburb" ? C.orange : C.soft} strokeWidth={1.5} strokeDasharray="4 4" strokeLinecap="round" />
            <Head x={x2} y={y2} deg={(a * 180) / Math.PI} size={4.5} color={at === "suburb" ? C.orange : C.soft} />
            <circle cx={x} cy={y} r={18} fill="transparent" />
            <Sprite name={i % 2 ? "cottage" : "house"} x={x} base={y + 12} h={26} w={30} />
          </g>
        );
      })}
      <path d={CITY_LINE} fill={C.white} stroke={C.teal} strokeWidth={1.1} strokeLinejoin="round" opacity={proper ? 1 : 0} />
      <g {...say("city")}>
        <circle cx={CITY[0]} cy={CITY[1]} r={34} fill="transparent" />
        <Sprite name="tower" x={CITY[0] - 19} base={CITY[1] + 9} h={38} />
        <Sprite name="office" x={CITY[0] + 19} base={CITY[1] + 13} h={40} />
        <Sprite name="office" x={CITY[0] - 2} base={CITY[1] + 29} h={50} />
      </g>
      <T x={CITY[0]} y={CITY[1] - 46} a="middle" b halo={outline ? C.tint : C.ground}>
        {proper ? properName : "The city"}
      </T>
      <g {...say("far")}>
        <circle cx={FAR[0]} cy={FAR[1]} r={18} fill="transparent" />
        <Sprite name="house" x={FAR[0]} base={FAR[1] + 12} h={26} w={30} />
      </g>
      <g opacity={o}>
        <T x={W} y={FAR[1] + 32} a="end" soft>
          Too far:
        </T>
        <T x={W} y={FAR[1] + 48} a="end" soft>
          not in it
        </T>
        <T x={0} y={13} b>
          The metro area
        </T>
        <path d="M46 18L52 40" stroke={C.edge} strokeWidth={1} />
      </g>
    </Svg>
  );
}

/** the idea of it: a city, the places whose workers commute to it, and the line drawn round them all */
export function MetroIdea() {
  const [at, setAt] = useState<MetroPart | null>(null);
  return (
    <Fig>
      <MetroDrawing at={at} setAt={setAt} />
      <Read>{at ? METRO_SAYS[at] : "A metro area is drawn round a city and every place tied to it by the daily trip to work. The arrows are commuters."}</Read>
    </Fig>
  );
}

/* ---------- Admin area ---------- */

/** the admin area is the city inside its own limits: the same drawing, with the city proper ringed */
export function AdminIdea() {
  const [at, setAt] = useState<MetroPart | null>(null);
  return (
    <Fig>
      <MetroDrawing at={at} setAt={setAt} proper properName="The admin area" />
      <Read>{at === "city" ? "The admin area: the city inside its own limits, under one local government." : at ? METRO_SAYS[at] : "The admin area is the city inside its own limits, ringed here. The metro area is drawn round it and every place tied to it by the daily trip to work."}</Read>
    </Fig>
  );
}

/* ---------- Peer metros ---------- */

/* sizes and pay are only an order (small to large, lower to higher): the drawing names no figure */
const LINEUP: { size: number; pay: 1 | 2 | 3; kind: "here" | "peer" | "other"; why: string }[] = [
  { size: 0.04, pay: 1, kind: "other", why: "Far smaller, and lower paid: not a peer." },
  { size: 0.09, pay: 1, kind: "other", why: "Far smaller: not a peer." },
  { size: 0.23, pay: 1, kind: "other", why: "About the same size, but pay is far lower: not a peer." },
  { size: 0.27, pay: 2, kind: "peer", why: "Close in size and in pay: a peer." },
  { size: 0.3, pay: 2, kind: "here", why: "The metro the peers are chosen for." },
  { size: 0.32, pay: 2, kind: "peer", why: "Close in size and in pay: a peer." },
  { size: 0.36, pay: 2, kind: "peer", why: "Close in size and in pay: a peer." },
  { size: 0.65, pay: 2, kind: "other", why: "Pay is close, but it is more than twice the size: not a peer." },
  { size: 1, pay: 3, kind: "other", why: "Far larger, and higher paid: not a peer." },
];
const TONE = { here: C.teal, peer: C.brown, other: C.mark };
/** the idea of it: nine metros in a row, smallest to largest, the ones like this one picked out */
export function PeerLineup() {
  const [at, setAt] = useState<number | null>(null);
  const slot = W / LINEUP.length;
  const base = 70;
  return (
    <Fig>
      <Svg h={112} label="Nine metros drawn as buildings from the smallest to the largest, with pay under each as one to three dollar signs; the three closest to this metro in both size and pay are its peers">
        {LINEUP.map((m, i) => {
          const h = 14 + 33 * Math.sqrt(m.size);
          const rx = Math.min(slot / 2 - 2, 7 + h * 0.26);
          const x = i * slot + slot / 2;
          return (
            <g key={i} {...hot(setAt, i)} aria-label={m.why}>
              <rect x={i * slot} y={20} width={slot} height={72} fill="transparent" />
              <ellipse cx={x} cy={base + 1} rx={rx} ry={5} fill={TONE[m.kind]} />
              {at === i && <ellipse cx={x} cy={base + 1} rx={rx + 3} ry={8} fill="none" stroke={C.ink} strokeWidth={1.5} />}
              <Sprite name="office" x={x} base={base + 1} h={h} />
              <T x={x} y={base + 22} a="middle" soft={m.kind === "other"} b={m.kind === "here"}>
                {"$".repeat(m.pay)}
              </T>
            </g>
          );
        })}
        <T x={4.5 * slot} y={13} a="middle" b>
          This metro
        </T>
        <path d={`M${4.5 * slot} 18V30`} stroke={C.edge} strokeWidth={1} />
        <T x={0} y={108} soft>
          ← smaller metros
        </T>
        <T x={W} y={108} a="end" soft>
          larger →
        </T>
      </Svg>
      <Key
        items={[
          [C.teal, "This metro"],
          [C.brown, "Its peers"],
          [C.mark, "Other metros"],
        ]}
      />
      <Read>{at == null ? "Each building is a metro, drawn to its size, with its pay under it: more signs, higher pay. Peers are the ones close on both." : LINEUP[at].why}</Read>
    </Fig>
  );
}

/* ---------- Closest peers ---------- */

const MATCH: Record<"admins" | "metros", { rows: [IconName, string][]; here: number[]; peer: number[]; other: number[] }> = {
  admins: {
    rows: [["person", "Population"], ["skyline", "Density"], ["house", "Home value"], ["pie", "Share of the metro"], ["pin", "Distance to core"]],
    here: [0.55, 0.7, 0.8, 0.35, 0.3],
    peer: [0.5, 0.74, 0.76, 0.38, 0.33],
    other: [0.56, 0.3, 0.4, 0.36, 0.85],
  },
  metros: {
    rows: [["person", "Population"], ["skyline", "Density"], ["coin", "Pay"], ["house", "Home value"]],
    here: [0.6, 0.5, 0.75, 0.7],
    peer: [0.64, 0.47, 0.72, 0.74],
    other: [0.62, 0.52, 0.4, 0.3],
  },
};
/** what "matched" means: a close peer sits beside the place on every measure, not on one */
export function ProfileBars() {
  const [kind, setKind] = useState<keyof typeof MATCH>("admins");
  const m = MATCH[kind];
  const x0 = 138;
  const cw = 68;
  const cols: [string, number[], string][] = [
    ["This place", m.here, C.teal],
    ["A peer", m.peer, C.brown],
    ["Not a peer", m.other, C.mark],
  ];
  return (
    <Fig>
      <Seg
        label="Matched for"
        value={kind}
        options={[
          ["admins", "Admins"],
          ["metros", "Metros"],
        ]}
        onChange={setKind}
      />
      <Svg h={m.rows.length * 22 + 24} label={`A place, a close peer and a place that is not a peer, compared on the ${m.rows.length} measures ${kind} are matched on: the peer is close on every one`}>
        {cols.map(([name], j) => (
          <T key={name} x={x0 + j * cw} y={13} b={j === 0} soft={j === 2}>
            {name}
          </T>
        ))}
        {m.rows.map(([icon, name], i) => {
          const y = 24 + i * 22;
          return (
            <g key={name}>
              <Icon name={icon} x={8} y={y + 5} size={14} color={C.soft} />
              <T x={22} y={y + 9.5}>
                {name}
              </T>
              {cols.map(([col, vals, color], j) => (
                <g key={col}>
                  <rect x={x0 + j * cw} y={y} width={vals[i] * 60} height={10} rx={3} fill={color} />
                  {j > 0 && <path d={`M${x0 + j * cw + m.here[i] * 60} ${y - 3}v16`} stroke={C.ink} strokeWidth={1.5} />}
                </g>
              ))}
            </g>
          );
        })}
      </Svg>
      <Read>The mark on each bar is this place’s own value. The peer is close to it on every measure; the other place matches on population alone.</Read>
    </Fig>
  );
}

/* how far each place stands from this one is only nearer or farther: the drawing names no figure */
const NEAR: { at: [number, number]; peer?: boolean; why: string }[] = [
  { at: [-40, -16], peer: true, why: "Close on every measure at once: one of its closest peers." },
  { at: [40, -16], peer: true, why: "Close on every measure at once: one of its closest peers." },
  { at: [-28, 28], peer: true, why: "Close on every measure at once: one of its closest peers." },
  { at: [36, 24], peer: true, why: "Close on every measure at once: one of its closest peers." },
  { at: [-78, 44], why: "Close, but others are closer: it is not kept." },
  { at: [-100, -26], why: "Alike in size, but far apart on home value: not a peer." },
  { at: [106, 30], why: "Alike in density, but far smaller: not a peer." },
  { at: [-132, 34], why: "Alike in home value, but far larger: not a peer." },
  { at: [138, -26], why: "Different on nearly every measure: not a peer." },
];
/** the same match as a map: every place set as far from this one as it is different, the nearest few kept */
export function PeerNearest() {
  const [at, setAt] = useState<number | null>(null);
  const [cx, cy] = [170, 94];
  return (
    <Fig>
      <Svg h={172} label="A place at the centre and nine others set round it, each as far away as it is different on all the measures together; the four nearest are its closest peers">
        <circle cx={cx} cy={cy} r={58} fill={C.tint} stroke={C.edge} strokeWidth={1.5} strokeDasharray="5 4" />
        <T x={0} y={13} b>
          Its closest peers
        </T>
        <path d={`M96 18L${cx - 43} ${cy - 41}`} stroke={C.edge} strokeWidth={1} />
        {NEAR.map((p, i) => {
          const [x, y] = [cx + p.at[0], cy + p.at[1]];
          return (
            <g key={i} {...hot(setAt, i)} aria-label={p.why}>
              <circle cx={x} cy={y} r={15} fill="transparent" />
              <ellipse cx={x} cy={y + 10} rx={10} ry={4} fill={p.peer ? C.brown : C.mark} />
              {at === i && <ellipse cx={x} cy={y + 10} rx={13} ry={6.5} fill="none" stroke={C.ink} strokeWidth={1.5} />}
              <Sprite name="office" x={x} base={y + 10} h={24} />
            </g>
          );
        })}
        <ellipse cx={cx} cy={cy + 14} rx={12} ry={5} fill={C.teal} />
        <Sprite name="office" x={cx} base={cy + 14} h={34} />
        <T x={cx} y={cy - 28} a="middle" b halo={C.tint}>
          This place
        </T>
        <T x={W} y={168} a="end" soft>
          farther away: less like it →
        </T>
      </Svg>
      <Key
        items={[
          [C.teal, "This place"],
          [C.brown, "Its closest peers"],
          [C.mark, "Other places"],
        ]}
      />
      <Read>{at == null ? "Each building is a place, set as far from this one as it is different on all the measures together. The few nearest are its closest peers." : NEAR[at].why}</Read>
    </Fig>
  );
}

/* ---------- Net migration ---------- */

/* ---------- GDP per capita ---------- */
