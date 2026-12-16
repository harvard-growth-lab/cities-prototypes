import { useState, useSyncExternalStore } from "react";
import { C, Fig, Key, People, Pick, Read, Seg, Svg, T, W, big, hot, pct, times } from "./kit";
import { CITIES, CITY_SOURCE, METROS_RANKED, type CityData } from "./cities";
import { metroPoints, nearest, toolPeers } from "./data";
import type { FigureOption } from "./index";

/* KEPT, NOT SHOWN since 2026-12-16 (the user's call: "remove variants other
   than pixel art, illustration, sketch ... but keep in background the
   content for pick a city in case we restore"). Nothing imports this file,
   so the page does not load it and the build leaves it out; the snapshot
   (./cities.ts), its script (scripts/build-glossary-cities.mjs) and the
   live reader (./data.ts) are kept with it. To bring it back: add
   { id: "city", label: "Pick A City", param: "pick-a-city" } to KINDS in
   ./look.ts, have TermFigure.tsx read CITY_FIGURES (below) for that kind,
   and fall back to the illustration on a term not listed here.

   The "Pick A City" graphics (2026-12-10, the user's calls: "make another
   variant that allows the user to select a city to explore a certain
   concept (within limited, reasonable scope) for relevant terms"; removed
   the same day, then "add pick a city back in, after review data fetching
   should be fine, but limit to a small list of example cities").

   In this set the six terms part one measures for a place (metro area,
   peer metros, closest peers, specialization, tradability, complexity)
   each open on a graphic with a city menu, and draw the idea
   with that city's own figures. The scope is kept small on purpose: four
   example metros (./cities.ts says which, and why), one plain chart a
   term, no maps.

   The city chosen is one choice for the whole page: pick Houston under
   Specialization and Tradability opens on Houston too.

   What is real: every figure, from the reference tool's own files
   (./cities.ts, a snapshot), except the peers, which come from the sizes
   and pay main's page has loaded (./data.ts): the tool's own for Boston, a
   simpler match for the rest. Each graphic says so where it applies. */

/* ---------- the city, chosen once for the page ---------- */

let chosen = CITIES[0].id;
const watchers = new Set<() => void>();
const watch = (fn: () => void) => {
  watchers.add(fn);
  return () => {
    watchers.delete(fn);
  };
};
function useCity(): [CityData, (id: string) => void] {
  const id = useSyncExternalStore(watch, () => chosen);
  const pick = (next: string) => {
    chosen = next;
    watchers.forEach((fn) => fn());
  };
  return [CITIES.find((c) => c.id === id) ?? CITIES[0], pick];
}
const MENU = CITIES.map((c) => [c.id, c.name] as const);
function CityPick() {
  const [city, pick] = useCity();
  return <Pick label="City" value={city.id} options={MENU} onChange={pick} />;
}

const ordinal = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));
const list = (names: string[]) => (names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : (names[0] ?? ""));
/** "Scientific research" inside a sentence */
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/* ---------- Metro area ---------- */

/** how much of its metro area the city itself is, in people */
export function CityInMetro() {
  const [c] = useCity();
  const n = Math.round((c.cityPop / c.metroPop) * 100);
  return (
    <Fig>
      <CityPick />
      <Svg h={74} label={`Of every hundred people in the ${c.name} metro area, about ${n} live in the city of ${c.city}`}>
        <T x={0} y={13} b>
          {c.name} metro area: {big(c.metroPop)} people
        </T>
        <People x={6.8} y={29} n={100} on={n} per={25} dx={13.6} dy={12.2} k={0.8} color={C.teal} off={C.tealSoft} />
      </Svg>
      <Key
        items={[
          [C.teal, `Live in the city of ${c.city}: ${big(c.cityPop)}`],
          [C.tealSoft, "Live elsewhere in the metro"],
        ]}
      />
      <Read>
        About {n} of every 100 people in the {c.name} metro area live in the city of {c.city} itself. The metro takes in {c.places} places.
      </Read>
    </Fig>
  );
}

/* ---------- Peer metros, and Closest peers ---------- */

const PEERS = 4;
const RULE = "[matched here on population, pay and home value as of 2014; the tool also uses density: to confirm]";
/** a city's closest peers: the tool's own where main's page carries them (Boston's), else the nearest by the simpler
 *  match worked out here */
function peersOf(c: CityData) {
  const ranked = nearest(metroPoints(), c.id);
  const own = toolPeers(c.id);
  if (!ranked) return null;
  const peers = own ? ranked.filter((r) => own.includes(r.place.id)) : ranked.slice(0, PEERS);
  return { ranked, peers, own: !!own };
}

/** every US metro by size and pay, the chosen one and the ones most like it picked out */
export function CityPeers() {
  const [c] = useCity();
  const [at, setAt] = useState<string | null>(null);
  const all = metroPoints();
  const match = peersOf(c);
  const me = all?.find((m) => m.id === c.id);
  if (!all || !match || !me) return <Missing />;
  const near = match.peers;
  const peers = new Set(near.map((p) => p.place.id));
  const x0 = 8;
  const y0 = 8;
  const pw = W - 16;
  const ph = 112;
  const lx = all.map((m) => Math.log(m.pop));
  const [xa, xb] = [Math.min(...lx), Math.max(...lx)];
  const [ya, yb] = [Math.min(...all.map((m) => m.wage)), Math.max(...all.map((m) => m.wage))];
  const px = (pop: number) => x0 + ((Math.log(pop) - xa) / (xb - xa)) * pw;
  const py = (wage: number) => y0 + (1 - (wage - ya) / (yb - ya)) * ph;
  const said = at ? all.find((m) => m.id === at) : null;
  return (
    <Fig>
      <CityPick />
      <Svg h={y0 + ph + 22} label={`Every US metro by size and pay; ${c.name} and the metros most like it are picked out: ${list(near.map((p) => p.place.name))}`}>
        <path d={`M${x0} ${y0 + ph + 4}H${x0 + pw}`} stroke={C.edge} />
        {all.map((m) => (m.id === c.id || peers.has(m.id) ? null : <circle key={m.id} cx={px(m.pop)} cy={py(m.wage)} r={2} fill={C.mark} />))}
        {near.map(({ place: m }) => (
          <g key={m.id} {...hot(setAt, m.id)} aria-label={m.name}>
            <circle cx={px(m.pop)} cy={py(m.wage)} r={9} fill="transparent" />
            <circle cx={px(m.pop)} cy={py(m.wage)} r={4.5} fill={C.brown} stroke={C.ground} strokeWidth={1.5} />
          </g>
        ))}
        <circle cx={px(me.pop)} cy={py(me.wage)} r={5.5} fill={C.teal} stroke={C.ground} strokeWidth={1.5} />
        <T x={x0} y={y0 + ph + 19} soft>
          ← smaller metros
        </T>
        <T x={x0 + pw} y={y0 + ph + 19} a="end" soft>
          larger →
        </T>
        <T x={x0} y={y0 + 10} soft>
          ↑ higher pay
        </T>
      </Svg>
      <Key
        items={[
          [C.teal, c.name],
          [C.brown, "Its closest peers"],
          [C.mark, "Every other US metro"],
        ]}
      />
      <Read>
        {said ? `${said.name}: ${big(said.pop)} people, $${Math.round(said.wage / 1000)}K average pay.` : `${c.name}’s closest peers: ${list(near.map((p) => p.place.name))}.`}{" "}
        {match.own ? "They are the tool’s own match for it." : <span className="ph">{RULE}</span>}
      </Read>
    </Fig>
  );
}

/** the same match as a list: the metros nearest the chosen one, by how different each is */
export function CityClosest() {
  const [c] = useCity();
  const match = peersOf(c);
  if (!match) return <Missing />;
  const near = match.ranked.slice(0, 9);
  const peers = new Set(match.peers.map((p) => p.place.id));
  const x0 = 96;
  const pw = W - x0 - 8;
  const max = near[near.length - 1].gap;
  return (
    <Fig>
      <CityPick />
      <Svg h={near.length * 16 + 22} label={`The metros least different from ${c.name}, nearest first; its closest peers are ${list(match.peers.map((p) => p.place.name))}`}>
        {near.map(({ place, gap }, i) => {
          const w = Math.max(6, (gap / max) * pw);
          const on = peers.has(place.id);
          return (
            <g key={place.id}>
              <T x={x0 - 8} y={15 + i * 16} a="end" soft={!on}>
                {place.name}
              </T>
              <path d={`M${x0} ${6 + i * 16}h${w - 3}a3 3 0 0 1 3 3v4a3 3 0 0 1 -3 3h${-(w - 3)}Z`} fill={on ? C.brown : C.mark} />
            </g>
          );
        })}
        <T x={W} y={near.length * 16 + 18} a="end" soft>
          difference from {c.name} in size, pay and home value →
        </T>
      </Svg>
      <Read>
        {match.own
          ? `In brown: the tool’s own closest peers for ${c.name}. The bars are a simpler match, on population, pay and home value as of 2014; the tool also weighs density, so its four are not exactly the four shortest.`
          : `The ${PEERS} shortest bars are taken as ${c.name}’s closest peers.`}{" "}
        {!match.own && <span className="ph">{RULE}</span>}
      </Read>
    </Fig>
  );
}

/* ---------- Specialization ---------- */

/** the industries the metro does most of, against the nation: and the largest, which are not the same ones */
export function CitySpecial() {
  const [c] = useCity();
  const [by, setBy] = useState<"special" | "largest">("special");
  const rows = by === "special" ? c.special : c.largest;
  const top = c.special[0];
  const max = Math.max(...c.special.map((r) => r.rca));
  const x0 = 172;
  const pw = W - x0 - 44;
  return (
    <Fig>
      <CityPick />
      <Seg
        label="Which industries"
        value={by}
        options={[
          ["special", "Most Specialized"],
          ["largest", "Largest Employers"],
        ]}
        onChange={setBy}
      />
      <Svg h={rows.length * 22 + 2} label={`${c.name} metro: ${rows.map((r) => `${r.name}, ${times(r.rca)} the national share of jobs`).join("; ")}`}>
        {rows.map((r, i) => {
          const w = Math.max(3, (r.rca / max) * pw);
          return (
            <g key={r.name}>
              <T x={0} y={15 + i * 22}>
                {r.name}
              </T>
              <rect x={x0} y={5 + i * 22} width={w} height={12} rx={3} fill={r.rca >= 1.25 ? C.teal : C.mark} />
              <T x={x0 + w + 6} y={15.5 + i * 22} b>
                {times(r.rca)}
              </T>
            </g>
          );
        })}
      </Svg>
      <Read>
        {by === "special"
          ? `${top.name} takes ${times(top.rca).replace("×", " times")} the share of jobs in the ${c.name} metro that it takes across the country.`
          : `The largest employers are not the most specialized: ${lower(c.largest[0].name)}, the largest (${big(c.largest[0].jobs)} jobs), is at ${times(c.largest[0].rca)}.`}
      </Read>
    </Fig>
  );
}

/* ---------- Tradability ---------- */

const TIERS = [
  ["Traded", C.teal],
  ["Partly traded", C.tealSoft],
  ["Local", C.mark],
] as const;
/** the metro's jobs by tier, and the largest industry in each */
export function CityTiers() {
  const [c] = useCity();
  const total = c.tiers.reduce((a, t) => a + t.jobs, 0);
  const pw = W - 4;
  let x = 0;
  return (
    <Fig>
      <CityPick />
      <Svg h={46 + TIERS.length * 20} label={`${c.name} metro's jobs by tier: ${c.tiers.map((t, i) => `${TIERS[i][0].toLowerCase()} ${pct(t.jobs / total)}, largest ${t.largest}`).join("; ")}`}>
        <T x={0} y={13} b>
          {c.name} metro’s jobs, by tier
        </T>
        {c.tiers.map((t, i) => {
          const w = (t.jobs / total) * pw;
          const g = (
            <g key={i}>
              <rect x={x} y={22} width={w - 2} height={18} rx={3} fill={TIERS[i][1]} />
              <rect x={0} y={49 + i * 20} width={11} height={11} rx={2} fill={TIERS[i][1]} />
              <T x={18} y={59 + i * 20}>
                {TIERS[i][0]}, {pct(t.jobs / total)}: mostly {lower(t.largest)}
              </T>
            </g>
          );
          x += w;
          return g;
        })}
      </Svg>
      <Read>
        {pct(c.tiers[0].jobs / total)} of the {c.name} metro’s jobs are in traded industries, the ones whose buyers are mostly outside it.
      </Read>
    </Fig>
  );
}

/* ---------- Complexity ---------- */

/** the menu's metros by complexity rank, the chosen one picked out, each with the share of its jobs in the more complex industries */
export function CityComplexity() {
  const [c] = useCity();
  const rows = [...CITIES].sort((a, b) => a.rank - b.rank);
  const x0 = 124;
  const pw = W - x0 - 44;
  return (
    <Fig>
      <CityPick />
      <Svg h={rows.length * 19 + 20} label={`${c.name} ranks ${ordinal(c.rank)} of ${METROS_RANKED} US metros by complexity; ${pct(c.aboveShare)} of its jobs are in industries more complex than the middle one`}>
        <T x={0} y={12} soft>
          Rank of {METROS_RANKED}
        </T>
        <T x={x0} y={12} soft>
          Jobs in more complex work
        </T>
        {rows.map((r, i) => {
          const on = r.id === c.id;
          const y = 20 + i * 19;
          return (
            <g key={r.id}>
              <T x={0} y={y + 12} b={on} soft={!on}>
                {ordinal(r.rank)}
              </T>
              <T x={38} y={y + 12} b={on} soft={!on}>
                {r.name}
              </T>
              <rect x={x0} y={y + 2} width={r.aboveShare * pw * 1.6} height={11} rx={3} fill={on ? C.teal : C.mark} />
              <T x={x0 + r.aboveShare * pw * 1.6 + 6} y={y + 12} b={on} soft={!on}>
                {pct(r.aboveShare)}
              </T>
            </g>
          );
        })}
      </Svg>
      <Read>
        The {c.name} metro ranks {ordinal(c.rank)} of {METROS_RANKED} US metros by the complexity of its industries. {pct(c.aboveShare)} of its jobs are in industries more complex than the middle one.
      </Read>
    </Fig>
  );
}

function Missing() {
  return (
    <Fig>
      <CityPick />
      <Read>[the metros’ sizes and pay have not loaded]</Read>
    </Fig>
  );
}

/* ---------- the list the card's frame reads ---------- */

const PICK = "Pick A City";
export const CITY_FIGURES: Record<string, FigureOption> = {
  msa: { id: "city", label: PICK, caption: "How much of its metro area the city itself is.", source: `Census population estimates, 2024, from ${CITY_SOURCE}`, Body: CityInMetro },
  admin: { id: "city", label: PICK, caption: "How much of its metro area the city itself is.", source: `Census population estimates, 2024, from ${CITY_SOURCE}`, Body: CityInMetro },
  peers: { id: "city", label: PICK, caption: "The metros most like the one chosen, among every US metro.", source: "US metros, 2024", Body: CityPeers },
  "who-peers-admin": { id: "city", label: PICK, caption: "The nearest metros, by how different each is.", source: "US metros, 2014 values", Body: CityClosest },
  specialization: { id: "city", label: PICK, caption: "An industry’s share of jobs in the metro, over its share nationally.", source: `Industry groups, 2024, from ${CITY_SOURCE}`, Body: CitySpecial },
  tradability: { id: "city", label: PICK, caption: "Every industry sits in one of three tiers.", source: `Industry groups, 2024, from ${CITY_SOURCE}`, Body: CityTiers },
  complexity: { id: "city", label: PICK, caption: "A metro’s complexity, set beside the others in the menu.", source: `Metro complexity, 2024, from ${CITY_SOURCE}`, Body: CityComplexity },
};
