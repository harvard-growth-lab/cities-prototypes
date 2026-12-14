import { useId, useState } from "react";
import { C, Fig, Key, Read, Seg, Sprite, Svg, T, W, hot } from "./kit";
import { RH, Region, ground, spot, type RegionPart } from "./region";
import { Icon, type IconName } from "./icons";

/* Places and People: the metro area, the admin area, the peers and the
   closest peers. Each is a general illustration, drawn with rendered
   buildings and flat figures and no number: the metro and the admin area
   from one detailed scene of a region and its commuters (./region.tsx,
   since 2026-12-11), the peers as a line-up of metros and as the nearest
   few on a map. */

/* ---------- Metro area ---------- */

/* Both terms are drawn from one scene (./region.tsx, 2026-12-11): a piece of country seen from above and to one
   side, with its counties, a river, the roads, a city of towers and the places round it, and workers travelling
   the roads. This file gives the scene its words. */

type MetroPart = Extract<RegionPart, "core" | "a" | "b" | "c" | "d" | "e" | "f" | "far">;
const MOST = "Most of its workers travel to the core each day: its county is part of the metro area.";
const MANY = "Many of its workers travel to the core each day: its county is part of the metro area.";
const SOME = "Fewer of its workers make the trip, but enough of them: its county is part of the metro area.";
export const METRO_SAYS: Record<MetroPart, string> = {
  core: "The core: where most of the area’s jobs are, and where the roads lead each morning.",
  a: SOME,
  b: MANY,
  c: MOST,
  d: MANY,
  e: MOST,
  f: SOME,
  far: "Nearly all of its workers work elsewhere, and few travel to the core: its county is left outside the metro area.",
};
export const METRO_KEY = [
  [C.teal, "Travels to the core"],
  [C.edge, "Works elsewhere from the core", "hollow"],
] as const;

/** The metro area's drawing. `at` and `setAt` make its places say what they are under the pointer. `outline`
 *  draws the metro's tint and line and names the place left outside; `strips` shows, over each place, how many
 *  of its workers make the trip; `proper` draws the city's own limits, a small part of the whole (a scroll
 *  explainer turns the three on step by step). */
export function MetroDrawing({
  at = null,
  setAt,
  outline = true,
  strips = true,
  proper = false,
}: {
  at?: MetroPart | null;
  setAt?: (v: MetroPart | null) => void;
  outline?: boolean;
  strips?: boolean;
  proper?: boolean;
}) {
  const core = spot("core");
  const far = spot("far");
  const o = outline ? 1 : 0;
  return (
    <Svg h={RH} label="A region seen from above: a city of towers on a river, six places round it and the roads between, with workers travelling in from each place. The counties whose workers make the trip are inside one stepped line, the metro area; a seventh place, which sends almost no one, is in a county outside it">
      <Region
        metro={o}
        strips={strips ? 1 : 0}
        limits={proper ? 1 : 0}
        at={at}
        mark={setAt ? (part) => ({ ...hot(setAt, part as MetroPart), "aria-label": METRO_SAYS[part as MetroPart] }) : undefined}
      />
      <T x={core.x + 4} y={core.top - 3} a="middle" b halo={C.tintDeep}>
        {proper ? "The city proper" : "The core"}
      </T>
      <g opacity={o}>
        <T x={0} y={13} b>
          The metro area
        </T>
        <path d="M40 18L58 84" stroke={C.edge} strokeWidth={1} />
        <path d={`M${far.x + 4} ${far.y + 14}L${far.x + 10} 196`} stroke={C.edge} strokeWidth={1} />
        <T x={W} y={209} a="end" soft>
          Few of its workers
        </T>
        <T x={W} y={224} a="end" soft>
          make the trip:
        </T>
        <T x={W} y={239} a="end" soft>
          left outside
        </T>
      </g>
    </Svg>
  );
}

/** the idea of it: a city, the places whose workers travel to it, and the line drawn round their counties */
export function MetroIdea() {
  const [at, setAt] = useState<MetroPart | null>(null);
  return (
    <Fig>
      <MetroDrawing at={at} setAt={setAt} />
      <Key items={METRO_KEY} />
      <Read>{at ? METRO_SAYS[at] : "Each morning workers travel to the core from the places round it. A metro area is the core’s county and every county tied to it by that trip."}</Read>
    </Fig>
  );
}

/* ---------- Admin area ---------- */

type AdminPart = Extract<RegionPart, "in" | "out" | "within">;
export const ADMIN_SAYS: Record<AdminPart, string> = {
  in: "They live outside the city and come in to work: they hold jobs located in the admin area without living there.",
  within: "They live and work inside the city’s limits: counted there both as residents and as workers.",
  out: "They live in the city and leave it to work: its residents, employed somewhere else in the metro area.",
};
export const ADMIN_KEY = [
  [C.teal, "Lives in the city"],
  [C.orange, "Lives outside it"],
] as const;
/** the admin drawing looks closer: this many times the scene's own size, about the city */
const ZOOM = 1.72;
const AH = 232;
const LOOK_AT = [160, 131] as const;
/** a point of the scene, where the admin drawing shows it */
const near = (x: number, y: number) => [W / 2 + (x - LOOK_AT[0]) * ZOOM, AH / 2 + (y - LOOK_AT[1]) * ZOOM] as const;

/** the admin area is the city inside its own limits: the same scene seen closer, the limits drawn, and on the
 *  roads the people who cross that line each morning and the ones who stay inside it */
export function AdminIdea() {
  const [at, setAt] = useState<AdminPart | null>(null);
  const soft = useId();
  const [ox, oy] = near(0, 0);
  const core = spot("core");
  const top = near(core.x, core.top);
  /* beside a road in from the west, and beside the road out to the south */
  const into = near(...ground(-7.0, 2.6));
  const out = near(...ground(6.4, 5.6));
  return (
    <Fig>
      <Svg h={AH} label="The same region seen closer: the city’s own limits drawn round its towers and neighbourhoods, a small part of the metro area. On the roads, people who live outside travel in to work, people who live in the city travel out, and others travel inside the limits">
        <mask id={soft}>
          <rect x={12} y={12} width={W - 24} height={AH - 24} rx={18} fill="#fff" style={{ filter: "blur(9px)" }} />
        </mask>
        <g mask={`url(#${soft})`}>
          <g transform={`translate(${ox} ${oy}) scale(${ZOOM})`}>
            <Region limits={1} strips={0} roads="cross" at={at} thin={0.8} mark={(part) => ({ ...hot(setAt, part as AdminPart), "aria-label": ADMIN_SAYS[part as AdminPart] })} />
          </g>
        </g>
        <T x={top[0] + 6} y={top[1] - 6} a="middle" b halo={C.tintDeep}>
          The admin area
        </T>
        <T x={into[0]} y={into[1]} a="middle" halo={C.tintDeep}>
          In to work
        </T>
        <T x={out[0]} y={out[1]} halo={C.white}>
          Out to work
        </T>
      </Svg>
      <Key items={ADMIN_KEY} />
      <Read>{at ? ADMIN_SAYS[at] : "Each morning people cross the city’s limits both ways, and others live and work inside them. The admin area counts only what is inside the line."}</Read>
    </Fig>
  );
}

/* ---------- Peer metros ---------- */

/* sizes and pay are only an order (small to large, lower to higher): the drawing names no figure */
export const LINEUP: { size: number; pay: 1 | 2 | 3; kind: "here" | "peer" | "other"; why: string }[] = [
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

/* `close`: what the place that is not a peer is close on, as its bars have it */
const MATCH: Record<"admins" | "metros", { rows: [IconName, string][]; here: number[]; peer: number[]; other: number[]; close: string }> = {
  admins: {
    rows: [["person", "Population"], ["skyline", "Density"], ["house", "Home value"], ["pie", "Share of the metro"], ["pin", "Distance to core"]],
    here: [0.55, 0.7, 0.8, 0.35, 0.3],
    peer: [0.5, 0.74, 0.76, 0.38, 0.33],
    other: [0.56, 0.3, 0.4, 0.36, 0.85],
    close: "population and share of the metro",
  },
  metros: {
    rows: [["person", "Population"], ["skyline", "Density"], ["coin", "Pay"], ["house", "Home value"]],
    here: [0.6, 0.5, 0.75, 0.7],
    peer: [0.64, 0.47, 0.72, 0.74],
    other: [0.62, 0.52, 0.4, 0.3],
    close: "population and density",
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
      <Read>The mark on each bar is this place’s own value. The peer is close to it on every measure; the other place is close only on {m.close}.</Read>
    </Fig>
  );
}

/* how far each place stands from this one is only nearer or farther: the drawing names no figure */
export const NEAR: { at: [number, number]; peer?: boolean; why: string }[] = [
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
