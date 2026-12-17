import { useState } from "react";
import { C, Fig, Key, Read, T, hot } from "../kit";
import { ADMIN_KEY, ADMIN_SAYS, LINEUP, METRO_KEY, METRO_SAYS, NEAR as NEAR_PLACES } from "../places";
import { NOTE, NW, PixelStage } from "./PixelStage";
import { growCity, paintSea, paintTile } from "./city";
import { COUNTY, LAND_H, METRO, MID, NEAR, TOWNS, WIDE, limits as cityLimits, off, painted, type TownId } from "./land";
import { Cased, Flow, Leader, Ticket, shape, spot, type XY } from "./note";
import { PX_W, Px, type Iso } from "./px";

/* Places and People, as pixel maps: the metro area, the admin area, the
   peers and the closest peers. Each is a dense made-up city seen from
   above and to one side (./city.ts), with what the term says written over
   it in the site's own lines and type (./note.tsx).

   They say what the illustrations say (../places.tsx) and read out the
   same lines: no city named, no figure made up, a strip or a line only
   showing more or fewer.

   Nothing see-through lies over a city (the user's call, 2026-12-14: what
   lay outside a limit was under a veil, and "this makes the whole thing
   look too faded. experiment with no transparency"). A limit is its line,
   which lies on the ground and passes behind the buildings in front of it
   (2026-12-15: "make it so the boundary lines are hidden behind the
   buildings"). In Metro area and Admin area what stands outside the line
   is also stepped back, in the painting itself: greyed and paled, so the
   area is the one part of the map in colour (2026-12-15, "slightly reduce
   the opacity of things outside"; 2026-12-17, the areas still "blend
   together - revise to be more distinct"; `painted` in ./land.ts). */

const H = LAND_H / NOTE;
/** a point given from the city's middle, where a view shows it */
const on = (view: Iso, du: number, dv: number, z = 0): XY => spot(view, MID + du, MID + dv, z);
const land = (view: Iso, corners: readonly XY[]) => shape(view, corners.map(([du, dv]) => off(du, dv)));

/* ---------- Metro area ---------- */

/* The region from far off: the city, the six places round it and the seventh that keeps to itself. Nine
   counties are in the picture; the metro area is the eight whose places send workers to the core, and the
   line round them steps because it follows county lines. */
type PlaceId = TownId | "core";
const HALF = COUNTY / 2;
/** the lines between its counties */
const SEAMS: XY[][] = [
  [[-HALF, -3 * HALF], [-HALF, 3 * HALF]],
  [[HALF, -HALF], [HALF, 3 * HALF]],
  [[-3 * HALF, -HALF], [HALF, -HALF]],
  [[-3 * HALF, HALF], [3 * HALF, HALF]],
];
/** a place's county, as a shape on the ground */
const countyOf = (at: XY): XY[] => {
  const [i, j] = [Math.round(at[0] / COUNTY), Math.round(at[1] / COUNTY)];
  return [[(2 * i - 1) * HALF, (2 * j - 1) * HALF], [(2 * i + 1) * HALF, (2 * j - 1) * HALF], [(2 * i + 1) * HALF, (2 * j + 1) * HALF], [(2 * i - 1) * HALF, (2 * j + 1) * HALF]];
};

/** The core as the picture shows it, its towers standing over its ground: a round in the notes' units, about
 *  a point so far over the city's middle. A pointer finds the core by it, and the workers' lines stop at it,
 *  so none runs on over the towers. */
const CORE = { up: 8, rx: 31, ry: 25 };
/** a worker's line leaves a place this many steps from its middle, on the side the core is */
const LEAVE = 5;
/** the two places under the core in the picture: their plates stand to one side, clear of their lines */
const ASIDE: Partial<Record<TownId, number>> = { e: -5, f: -21.5 };

export function PxMetro() {
  const [at, setAt] = useState<PlaceId | null>(null);
  const [cx, cy] = on(WIDE, 0, 0);
  const core: XY = [cx, cy - CORE.up];
  const far = TOWNS.find((t) => t.id === "far")!;
  const county = at ? countyOf(at === "core" ? [0, 0] : TOWNS.find((t) => t.id === at)!.at) : null;
  return (
    <Fig>
      <PixelStage
        h={LAND_H}
        paint={(px: Px) => px.take(painted(WIDE, "metro"))}
        label="A map of a region seen from above: a city of towers on a river, six places round it and the roads between, with workers travelling in from each place. The counties whose workers make the trip are inside one stepped line, the metro area; a seventh place, which sends almost no one, is in a county outside it"
        under={
          /* the lines lie on the ground: the buildings in front of them stand in front of them */
          <>
            {SEAMS.map((s, k) => (
              <Cased key={k} d={land(WIDE, s).slice(0, -1)} color={C.soft} w={0.5} dash="1 1.6" opacity={0.9} />
            ))}
            <Cased d={land(WIDE, METRO)} color={C.teal} w={1.7} dash="4.5 2.5" />
            {county && <Cased d={land(WIDE, county)} color={C.ink} w={1} />}
          </>
        }
      >
        {/* workers on their way to the core, from the side of their place that faces it to the edge of the core as
            it is seen: a place with a stronger tie sends a heavier line */}
        {TOWNS.map((t) => {
          const d = Math.hypot(t.at[0], t.at[1]);
          const from = on(WIDE, t.at[0] * (1 - LEAVE / d), t.at[1] * (1 - LEAVE / d));
          const [dx, dy] = [from[0] - core[0], from[1] - core[1]];
          const k = 1 / Math.hypot(dx / CORE.rx, dy / CORE.ry);
          return (
            <Flow
              key={t.id}
              from={from}
              to={[core[0] + dx * k, core[1] + dy * k]}
              bow={0.08}
              color={t.id === "far" ? C.edge : C.teal}
              w={0.7 + t.go * 0.42}
              opacity={at && at !== "core" && at !== t.id ? 0.3 : 1}
            />
          );
        })}
        {TOWNS.map((t) => (
          <Ticket key={t.id} at={on(WIDE, t.at[0], t.at[1])} go={t.go} lit={at === t.id} up={9} aside={ASIDE[t.id]} />
        ))}
        {/* named from the open ground at its foot: the workers' lines come in from every other side */}
        <Leader from={[core[0] + 34, core[1] + 39]} to={[core[0] + 10, core[1] + 8]} />
        <T x={core[0] + 35} y={core[1] + 42} b halo={C.white}>
          The core
        </T>
        <Leader from={[30, 11]} to={on(WIDE, -3 * HALF, -1.85 * HALF)} color={C.teal} />
        <T x={1} y={9} b halo={C.white}>
          The metro area
        </T>
        <Leader from={[NW - 30, H - 22]} to={on(WIDE, far.at[0] + 3, far.at[1] + 5)} color={C.soft} />
        <T x={NW - 1} y={H - 13} a="end" halo={C.white}>
          Few of its workers make the trip:
        </T>
        <T x={NW - 1} y={H - 3} a="end" halo={C.white}>
          its county is left outside
        </T>
        <ellipse cx={core[0]} cy={core[1]} rx={CORE.rx} ry={CORE.ry} fill="transparent" {...hot(setAt, "core" as PlaceId)} aria-label={METRO_SAYS.core} />
        {TOWNS.map((t) => {
          const [x, y] = on(WIDE, t.at[0], t.at[1]);
          return <ellipse key={t.id} cx={x} cy={y - 6} rx={19} ry={16} fill="transparent" {...hot(setAt, t.id as PlaceId)} aria-label={METRO_SAYS[t.id]} />;
        })}
      </PixelStage>
      <Key items={METRO_KEY} />
      <Read>{at ? METRO_SAYS[at] : "Each morning workers travel to the core from the places round it. A metro area is the core’s county and every county tied to it by that trip."}</Read>
    </Fig>
  );
}

/* ---------- Admin area ---------- */

/* The city from nearer: the line of its own limits, along its streets, with the city going on past it. Who
   crosses the line is what is drawn over it: people who live outside coming in (the accent), people who live
   inside going out or staying in (the teal). */
type AdminPart = "in" | "out" | "within";
/** Each trip that crosses the limits does so where the line is in sight, about half way along, its ends on
 *  either side of it. A trip inside runs from the blocks round the towers to the towers, clear of the line. No
 *  two trips meet. */
const TRIPS: { part: AdminPart; from: XY; to: XY; bow?: number }[] = [
  { part: "in", from: [3, 41], to: [0, 17], bow: -0.12 },
  { part: "in", from: [40, 10], to: [19, 8], bow: 0.12 },
  { part: "out", from: [2, -16], to: [-3, -38], bow: -0.12 },
  { part: "out", from: [13, -9], to: [27, -23], bow: 0.1 },
  { part: "within", from: [-23, 3], to: [-10, -1], bow: 0.25 },
  { part: "within", from: [9, 18], to: [5, 7], bow: -0.25 },
];

export function PxAdmin() {
  const [at, setAt] = useState<AdminPart | null>(null);
  const limits = cityLimits();
  const d = land(NEAR, limits);
  return (
    <Fig>
      <PixelStage
        h={LAND_H}
        paint={(px: Px) => px.take(painted(NEAR, "admin"))}
        label="A map of a city seen from nearer: the line of its own limits drawn along its streets, with the city going on past it. People who live outside travel in to work, people who live in the city travel out, and others travel inside the line"
        under={<Cased d={d} color={C.teal} w={1.4} />}
      >
        {TRIPS.map((t, k) => (
          <g key={k} {...hot(setAt, t.part)} aria-label={ADMIN_SAYS[t.part]}>
            <Flow from={on(NEAR, t.from[0], t.from[1])} to={on(NEAR, t.to[0], t.to[1])} bow={t.bow ?? 0.14} color={t.part === "in" ? C.orange : C.teal} w={t.part === "within" ? 1.2 : 1.8} opacity={at && at !== t.part ? 0.3 : 1} />
          </g>
        ))}
        <Leader from={[30, 11]} to={on(NEAR, limits[0][0], limits[0][1] + 6)} color={C.teal} />
        <T x={1} y={9} b halo={C.white}>
          The admin area
        </T>
        {/* a word stands clear of its line at any width of the panel: over it, or under its foot */}
        <T x={on(NEAR, 3, 41)[0] + 6} y={on(NEAR, 3, 41)[1] + 9} halo={C.white}>
          In to work
        </T>
        <T x={NW - 1} y={on(NEAR, 27, -23)[1] - 4} a="end" halo={C.white}>
          Out to work
        </T>
      </PixelStage>
      <Key items={ADMIN_KEY} />
      <Read>{at ? ADMIN_SAYS[at] : "Each morning people cross the city’s limits both ways, and others live and work inside them. The admin area counts only what is inside the line."}</Read>
    </Fig>
  );
}

/* ---------- Peer metros ---------- */

/* Nine metros as nine small cities, each a model on its own table, from the smallest on the left to the largest
   on the right: how large the table is and how much is built on it are the metro's size, and its pay is the
   signs under it. The ones close to this metro on both are its peers. They stand in two staggered rows only so
   each has room to be seen. */
const PEER_H = 440;
/** how many steps square each metro's table is, by its size */
const tableOf = (size: number) => Math.round((9 + 19 * Math.sqrt(size)) * 2) / 2;
const PEER_CITIES = LINEUP.map((m, k) => {
  const n = tableOf(m.size);
  return growCity({ size: n, seed: 20 + k, bare: true, centres: [{ at: [n / 2, n / 2], w: 0.3 + 0.7 * Math.sqrt(m.size), r: n * 0.4 }] });
});
/** where each stands: the far row, then the near one between */
const PEER_AT: XY[] = [[58, 196], [150, 372], [232, 196], [330, 372], [412, 196], [506, 372], [578, 196], [680, 372], [752, 196]];
const KIND = { here: C.teal, peer: C.brown, other: C.edge } as const;
let peersDone: { px: Px; isos: Iso[] } | null = null;
function peersPainted() {
  if (!peersDone) {
    const px = new Px(PX_W, PEER_H);
    /* the far row first, the near row over it */
    const isos: Iso[] = [];
    for (const row of [0, 1]) PEER_CITIES.forEach((city, k) => k % 2 === row && (isos[k] = paintTile(px, city, PEER_AT[k][0], PEER_AT[k][1], 4)));
    peersDone = { px, isos };
  }
  return peersDone;
}

export function PxPeers() {
  const [at, setAt] = useState<number | null>(null);
  const { isos } = peersPainted();
  const here = LINEUP.findIndex((m) => m.kind === "here");
  const table = (k: number) => {
    const n = PEER_CITIES[k].spec.size;
    return shape(isos[k], [[0, 0], [n, 0], [n, n], [0, n]]);
  };
  const foot = (k: number): XY => [PEER_AT[k][0] / NOTE, PEER_AT[k][1] / NOTE];
  return (
    <Fig>
      <PixelStage
        h={PEER_H}
        paint={(px: Px) => px.take(peersPainted().px)}
        label="Nine metros drawn as small cities from the smallest to the largest, with pay under each as one to three dollar signs; the three closest to this metro in both size and pay are its peers"
        /* each table's edge lies on the table: the city on it stands in front of its far corner */
        under={LINEUP.map((m, k) => (
          <Cased key={k} d={table(k)} color={at === k ? C.ink : KIND[m.kind]} w={m.kind === "other" && at !== k ? 0.6 : 1.4} />
        ))}
      >
        {LINEUP.map((m, k) => (
          <g key={k} {...hot(setAt, k)} aria-label={m.why}>
            <path d={table(k)} fill="transparent" />
            <T x={foot(k)[0]} y={foot(k)[1] + 12} a="middle" b={m.kind === "here"} soft={m.kind === "other"}>
              {"$".repeat(m.pay)}
            </T>
          </g>
        ))}
        <Leader from={[foot(here)[0], 12]} to={[foot(here)[0], foot(here)[1] - (PEER_CITIES[here].spec.size * 4) / NOTE - 9]} />
        <T x={foot(here)[0]} y={9} a="middle" b>
          This metro
        </T>
        <T x={0} y={PEER_H / NOTE - 2} soft>
          ← smaller metros
        </T>
        <T x={NW} y={PEER_H / NOTE - 2} a="end" soft>
          larger →
        </T>
      </PixelStage>
      <Key
        items={[
          [C.teal, "This metro"],
          [C.brown, "Its peers"],
          [C.edge, "Other metros"],
        ]}
      />
      <Read>{at == null ? "Each small city is a metro, drawn to its size, with its pay under it: more signs, higher pay. Peers are the ones close on both." : LINEUP[at].why}</Read>
    </Fig>
  );
}

/* ---------- Closest peers ---------- */

/* The match as a map of water: every place a small city on its own island, set as far from this one as it is
   different on all the measures together. The few inside the ring are its closest peers. What an island looks
   like follows what its line says of it (far smaller, far larger, different on nearly everything). */
const SEA_H = 500;
const SEA_MID: XY = [PX_W / 2, 268];
/** where each of the places round this one lies, in the order of NEAR_PLACES: the first four inside the ring */
const LIES: XY[] = [[-128, -70], [132, -58], [-96, 96], [124, 104], [-250, 150], [-286, -128], [308, 150], [-322, 36], [340, -112]];
/** each island's table and how built-up it is; the last is all but country */
const ISLES: { n: number; w: number; bare: boolean }[] = [
  { n: 15, w: 0.62, bare: true },
  { n: 15, w: 0.6, bare: true },
  { n: 15, w: 0.64, bare: true },
  { n: 15, w: 0.6, bare: true },
  { n: 15, w: 0.66, bare: true },
  { n: 15, w: 0.42, bare: true },
  { n: 9, w: 0.7, bare: true },
  { n: 25, w: 0.98, bare: true },
  { n: 15, w: 0.14, bare: false },
];
const ISLE_CITIES = ISLES.map((o, k) => growCity({ size: o.n, seed: 60 + k, bare: o.bare, centres: [{ at: [o.n / 2, o.n / 2], w: o.w, r: o.n * 0.4 }] }));
const HERE_CITY = growCity({ size: 16, seed: 59, bare: true, centres: [{ at: [8, 8], w: 0.64, r: 6.4 }] });
const isleAt = (k: number): XY => [SEA_MID[0] + LIES[k][0], SEA_MID[1] + LIES[k][1]];
let seaDone: { px: Px; isos: Iso[]; here: Iso } | null = null;
function seaPainted() {
  if (!seaDone) {
    const px = new Px(PX_W, SEA_H);
    paintSea(px);
    const isos: Iso[] = [];
    /* far to near */
    const order = [...LIES.keys()].sort((a, b) => LIES[a][1] - LIES[b][1]);
    let here: Iso | null = null;
    for (const k of order) {
      if (!here && LIES[k][1] > 0) here = paintTile(px, HERE_CITY, SEA_MID[0], SEA_MID[1] + 32, 4);
      isos[k] = paintTile(px, ISLE_CITIES[k], isleAt(k)[0], isleAt(k)[1] + ISLES[k].n * 2, 4);
    }
    seaDone = { px, isos, here: here! };
  }
  return seaDone;
}

export function PxNearest() {
  const [at, setAt] = useState<number | null>(null);
  const { isos, here } = seaPainted();
  const table = (iso: Iso, n: number) => shape(iso, [[0, 0], [n, 0], [n, n], [0, n]]);
  const [cx, cy] = [SEA_MID[0] / NOTE, SEA_MID[1] / NOTE];
  return (
    <Fig>
      <PixelStage
        h={SEA_H}
        paint={(px: Px) => px.take(seaPainted().px)}
        label="A place on an island at the centre and nine others on islands round it, each as far away as it is different on all the measures together; the four nearest, inside a ring, are its closest peers"
        /* the ring lies on the water and each island's edge on the island: what is built stands in front of them */
        under={
          <>
            <ellipse cx={cx} cy={cy + 4} rx={74} ry={56} fill="none" stroke={C.white} strokeWidth={1.2} strokeDasharray="3 2.4" />
            {NEAR_PLACES.map((p, k) => (
              <Cased key={k} d={table(isos[k], ISLES[k].n)} color={at === k ? C.ink : p.peer ? C.brown : C.edge} w={p.peer || at === k ? 1.4 : 0.6} />
            ))}
            <Cased d={table(here, 16)} color={C.teal} w={1.6} />
          </>
        }
      >
        {NEAR_PLACES.map((p, k) => (
          <path key={k} d={table(isos[k], ISLES[k].n)} fill="transparent" {...hot(setAt, k)} aria-label={p.why} />
        ))}
        <T x={cx} y={cy - 30} a="middle" b halo={C.white}>
          This place
        </T>
        <Leader from={[36, 11]} to={[cx - 62, cy - 26]} color={C.white} />
        <T x={1} y={9} b halo={C.white}>
          Its closest peers
        </T>
        <T x={NW - 2} y={SEA_H / NOTE - 3} a="end" halo={C.white}>
          farther away: less like it →
        </T>
      </PixelStage>
      <Key
        items={[
          [C.teal, "This place"],
          [C.brown, "Its closest peers"],
          [C.edge, "Other places"],
        ]}
      />
      <Read>{at == null ? "Each island is a place, set as far from this one as it is different on all the measures together. The few nearest are its closest peers." : NEAR_PLACES[at].why}</Read>
    </Fig>
  );
}
