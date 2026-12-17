import { useState } from "react";
import { IconSvg, type IconName } from "../icons";
import { C, Fig, Key, Read, Seg, T, hot, useAutoAdvance } from "../kit";
import { BUYERS, DIGITS, FAIR, FAIR_KEY, LEVELS, SHOPS, SPEC_EG, TITLES, groupsAt, type Digits } from "../industries";
import { NOTE, PixelStage, pictureOf } from "./PixelStage";
import { K, growCity, hash, lift, paintTile, shade, standsAt, type Build, type City } from "./city";
import { COUNTY, LAND_H, METRO, MID, WIDE, off, painted } from "./land";
import { Cased, Flow, Leader, Named, Pin, shape, spot, type XY } from "./note";
import { Iso, PAPER, PX_W, Px, col, mix } from "./px";
import { LOT, STEP, objectShown, place, placeAlone, type ObjectName, type PlaceName } from "./things";

/* Industries, in pixels: the two levels of detail as six businesses each
   on its own table, sorted onto trays by the digits read; specialization
   as the same industry's workplaces in a city and across the country;
   tradability as where a firm's buyers are on the region's map; RCA as the
   city's share of the country's workers in an industry against its share
   of all of them.

   Only what is about a place is a map (the user's call, 2026-12-17: a
   dense map "really only makes sense" for the terms about places). The
   two levels are six things drawn as themselves (./things.ts);
   specialization and RCA keep their two small cities (./city.ts) and show
   the industry itself between them; tradability keeps the region's map and
   shows the firm on a card. What a drawing says is written over it
   (./note.tsx). They say what the illustrations say (../industries.tsx)
   and read out the same lines, with the same examples and the same toggles
   (the three that play by themselves there play here too). Nothing is
   counted out in figures: marks only show more, the same or fewer. */

/* ---------- 2-digit and 6-digit industries ---------- */

/* Six businesses, each drawn as itself on its own small table (./things.ts): its name and its six-digit code
   under it. Until 2026-12-17 they were six buildings picked out of a district's map; the user's call that day:
   "separate out locations in 2 digit and 6 digit industries instead of having them blend together on a map".

   The businesses whose codes agree in the digits read are one group, and a group is shown three ways at once:

   - its businesses stand together on ONE tray, a ground in a tint of the group's colour. Read two digits and
     five of the six share a tray while the hospital has its own; read four and the places to eat keep theirs
     while the bar and the hotel are set apart; read six and each stands alone. So reading more digits is
     seen to sort the six more finely;
   - each business's table has the group's colour for its side, and its name is beside the group's pictogram
     (the user's call, 2026-12-14: "add some icons or some other styling to make the categories ... more
     clear");
   - the key under the drawing lists each group by its pictogram and NAICS's name for it.

   A group keeps the colour of the first business in it, so when reading more digits splits a group the first
   part stays as it was and only what left it changes. The term's own level is the one it opens on.

   The six are not a map, so the grid is narrower than a map's (NAICS_W): fewer, larger pixels, and each
   business is seen. */
const NAICS_W = 720;
const NAICS_H = 568;
/** three to a row: how wide a business's cell is, and where each row's cell begins and ends */
const CELL = NAICS_W / 3;
const ROWS: readonly (readonly [number, number])[] = [[4, 246], [250, 564]];
/** how far under a cell's top the far corner of its table falls, by row: room over it for what stands there */
const HEAD = [58, 128];
const SLAB = 9;
/** what is drawn for each business, in the order of SHOPS */
const STANDS: PlaceName[] = ["restaurant", "fastFood", "coffeeShop", "bar", "hotel", "hospital"];
/** each business's own colour, in the order of SHOPS; a group wears its first business's. The first is the
 *  teal and the last the accent, so two digits read as the site's own pair. */
const SHOP_COLOR = ["#255862", "#6b5b95", "#7d4e00", "#a97c1e", "#3f6f9a", "#e76565"];
/** the pictogram of each group that holds more than one kind of business; a six-digit industry's is its business's own */
const GROUP_ICON: Record<string, IconName> = { "72": "bell", "62": "cross", "7225": "fork", "7224": "glass", "7211": "bed", "6221": "cross" };
/** the ground a business's table stands on: its far corner under the head of its cell */
const tableOf = (k: number) => new Iso((k % 3) * CELL + CELL / 2 + (LOT[1] - LOT[0]) * STEP * 0.5, ROWS[Math.floor(k / 3)][0] + HEAD[Math.floor(k / 3)], STEP);
const TABLES = SHOPS.map((_, k) => tableOf(k));
const sorted = new Map<number, Px>();
/** the six as sorted with so many digits read: a tray to each group, the tables on them */
function sortedBy(n: Digits): Px {
  let px = sorted.get(n);
  if (!px) {
    px = new Px(NAICS_W, NAICS_H);
    const board = px;
    const groupOf = (k: number) => groupsAt(n).find((g) => k >= g.from && k < g.from + g.rows)!.from;
    /* the trays: each cell's own, and a bridge to the next cell where both are of one group */
    const INSET = 5;
    const boxes: [number, number, number, number, number][] = [];
    SHOPS.forEach((_, k) => {
      const [c, r] = [k % 3, Math.floor(k / 3)];
      boxes.push([c * CELL + INSET, ROWS[r][0], (c + 1) * CELL - INSET, ROWS[r][1], groupOf(k)]);
      if (c < 2 && groupOf(k + 1) === groupOf(k)) boxes.push([(c + 0.5) * CELL, ROWS[r][0], (c + 1.5) * CELL, ROWS[r][1], groupOf(k)]);
      if (r === 0 && groupOf(k + 3) === groupOf(k)) boxes.push([c * CELL + INSET, ROWS[0][0] + 40, (c + 1) * CELL - INSET, ROWS[1][1] - 40, groupOf(k)]);
      /* and where four cells of one group meet, the place between them */
      if (r === 0 && c < 2 && [k + 1, k + 3, k + 4].every((o) => groupOf(o) === groupOf(k))) boxes.push([(c + 0.5) * CELL, ROWS[0][0] + 40, (c + 1.5) * CELL, ROWS[1][1] - 40, groupOf(k)]);
    });
    /* how far inside the nearest edge of a group's tray a pixel is: its corners rounded */
    const ROUND = 14;
    const depth = (x: number, y: number, g: number) =>
      Math.max(
        ...boxes
          .filter((b) => b[4] === g)
          .map(([x0, y0, x1, y1]) => {
            const [dx, dy] = [Math.max(x0 + ROUND - x, x - (x1 - ROUND), 0), Math.max(y0 + ROUND - y, y - (y1 - ROUND), 0)];
            return dx || dy ? ROUND - Math.hypot(dx, dy) : Math.min(x - x0, x1 - x, y - y0, y1 - y);
          }),
      );
    for (const g of new Set(SHOPS.map((_, k) => groupOf(k)))) {
      const c = col(SHOP_COLOR[g]);
      for (let y = 0; y < NAICS_H; y++)
        for (let x = 0; x < NAICS_W; x++) {
          const d = depth(x + 0.5, y + 0.5, g);
          if (d > 0) board.put(x, y, d < 2 ? mix(c, PAPER, 0.35) : mix(c, PAPER, 0.86), -1e8);
        }
    }
    SHOPS.forEach((_, k) => {
      const [iso, c] = [TABLES[k], col(SHOP_COLOR[groupOf(k)])];
      iso.box(board, 0, 0, LOT[0], LOT[1], SLAB, { left: (_a, z, _w, h) => (z >= h - 2 ? lift(c, 0.5) : c), right: (_a, z, _w, h) => (z >= h - 2 ? lift(c, 0.35) : shade(c, 0.22)) }, -SLAB);
      iso.ground(board, 0, 0, LOT[0], LOT[1], () => K.lot);
      place(board, iso, STANDS[k], 0, 0);
    });
    sorted.set(n, px);
  }
  return px;
}

function PxNaics({ digits }: { digits: Digits }) {
  const [n, setN] = useState<Digits>(digits);
  const [at, setAt] = useState<number | null>(null);
  const groups = groupsAt(n).map((g) => ({ ...g, color: SHOP_COLOR[g.from], icon: GROUP_ICON[g.code] ?? SHOPS[g.from].icon }));
  const groupOf = (k: number) => groups.find((g) => k >= g.from && k < g.from + g.rows)!;
  const level = LEVELS[n];
  const names = (g: { from: number; rows: number }) => SHOPS.slice(g.from, g.from + g.rows).map((s) => s.name.toLowerCase());
  const mine = at == null ? null : groupOf(at);
  return (
    <Fig>
      <Seg label="Digits read" value={String(n)} options={DIGITS.map((d) => [String(d), LEVELS[d].label] as const)} onChange={(v) => setN(+v as Digits)} />
      <PixelStage
        h={NAICS_H}
        w={NAICS_W}
        stamp={n}
        paint={(px: Px) => px.d.set(sortedBy(n).d)}
        label={`Six businesses, each on its own small table with its name and six-digit NAICS code under it. Sorted by the first ${n} digits they stand on ${groups.length} trays: ${groups.map((g) => `${g.code}, ${TITLES[g.code].join(" ")}: ${names(g).join(", ")}`).join("; ")}`}
      >
        {SHOPS.map((s, k) => {
          const g = groupOf(k);
          const [c, r] = [k % 3, Math.floor(k / 3)];
          const foot = spot(TABLES[k], LOT[0], LOT[1]);
          return (
            <g key={s.code} {...hot(setAt, k)} aria-label={`${s.name}, ${s.code}: ${TITLES[g.code].join(" ")}`}>
              {/* the whole cell answers to the pointer; pointing at one business lights every business of its group */}
              <rect x={(c * CELL) / NOTE} y={ROWS[r][0] / NOTE} width={CELL / NOTE} height={(ROWS[r][1] - ROWS[r][0]) / NOTE} fill="transparent" />
              <Named at={[(c + 0.5) * (CELL / NOTE) + 1.5, foot[1] + SLAB / NOTE + 3]} ch={Math.max(s.name.length, 6)} icon={g.icon} color={g.color} lit={mine === g} name={s.name}>
                <tspan fontWeight={700} fill={g.color}>
                  {s.code.slice(0, n)}
                </tspan>
                <tspan fill={C.edge}>{s.code.slice(n)}</tspan>
              </Named>
            </g>
          );
        })}
      </PixelStage>
      {/* the groups, each by its sign */}
      <ul className="gf-key gp-key">
        {groups.map((g) => (
          <li key={g.code}>
            <i style={{ background: g.color }}>
              <IconSvg name={g.icon} size={11} color="#fff" />
            </i>
            {g.code} {TITLES[g.code].join(" ")}
          </li>
        ))}
      </ul>
      <Read>{mine ? `${mine.code}, ${level.head.toLowerCase()}: ${TITLES[mine.code].join(" ")}. Here: the ${names(mine).join(", ")}.` : level.read}</Read>
    </Fig>
  );
}
export const PxTwoDigits = () => <PxNaics digits={2} />;
export const PxSixDigits = () => <PxNaics digits={6} />;

/* ---------- Specialization ---------- */

/* Two models side by side: a city, and the country at large (towns among farmland). In each a dozen
   workplaces are marked; the ones that are the industry's are filled. More of them filled in the city than in
   the country is a specialization. Between the two, over them, the industry itself as a small model of its
   own: a boatyard, a restaurant, a farm (the user's call, 2026-12-17: "keep the map but add a dense pixel icon
   representing the thing being discussed (i.e. boats, restaurants, farms ...)"). */
const SPEC_H = 464;
const CITY_A = growCity({ size: 34, seed: 41, bare: true, centres: [{ at: [17, 17], w: 0.9, r: 14 }] });
const COUNTRY = growCity({ size: 34, seed: 43, centres: [{ at: [9, 10], w: 0.5, r: 5 }, { at: [25, 13], w: 0.44, r: 4.6 }, { at: [14, 26], w: 0.46, r: 4.8 }, { at: [27, 27], w: 0.4, r: 4 }] });
const SPEC_AT: XY[] = [[212, 368], [652, 368]];
/** the industry's own model stands at the head of the drawing, between the two: its foot's middle */
const SHOWN_AT: XY = [PX_W / 2, 152];
/** what is drawn for each industry, in the order of SPEC_EG */
const SPEC_PLACE: PlaceName[] = ["boatyard", "restaurant", "farm"];
/** a dozen workplaces in each, spread over it: the same ones every time */
const marked = (city: City, salt: number) =>
  [...city.builds]
    .filter((b) => b.dense > 0.12)
    .sort((a, b) => hash(standsAt(a).u, standsAt(a).v, salt) - hash(standsAt(b).u, standsAt(b).v, salt))
    .slice(0, 12);
const WORK = [marked(CITY_A, 3), marked(COUNTRY, 5)];
let specDone: { px: Px; isos: Iso[] } | null = null;
function specPainted() {
  if (!specDone) {
    const px = new Px(PX_W, SPEC_H);
    specDone = { px, isos: [paintTile(px, CITY_A, SPEC_AT[0][0], SPEC_AT[0][1], 6), paintTile(px, COUNTRY, SPEC_AT[1][0], SPEC_AT[1][1], 6)] };
  }
  return specDone;
}
/** the two models, and one thing shown at the head of the drawing between them */
const withShown = (models: Px, shown: Px) => (px: Px) => {
  px.d.set(models.d);
  px.lay(shown, SHOWN_AT[0] - (shown.w >> 1), SHOWN_AT[1] - shown.h);
};
/** under each model, what it counts and what comes of it (two lines, set apart by the words' own size, so
 *  they keep clear of each other at any width of the panel); over the two, the name of what is shown */
function Says({ heads, says, shown }: { heads: readonly string[]; says: readonly string[]; shown: string }) {
  return (
    <>
      {heads.map((head, side) => (
        <T key={side} x={SPEC_AT[side][0] / NOTE} y={SPEC_H / NOTE - 2} a="middle" b>
          <tspan x={SPEC_AT[side][0] / NOTE} dy="-1.2em" fill={C.soft} fontWeight={400}>
            {head}
          </tspan>
          <tspan x={SPEC_AT[side][0] / NOTE} dy="1.2em">
            {says[side]}
          </tspan>
        </T>
      ))}
      <T x={SHOWN_AT[0] / NOTE} y={SHOWN_AT[1] / NOTE + 10} a="middle" b>
        {shown}
      </T>
    </>
  );
}

export function PxSpecial() {
  const [i, setI] = useState(0);
  const play = useAutoAdvance(SPEC_EG.length, i, setI);
  const eg = SPEC_EG[i];
  const { isos } = specPainted();
  return (
    <Fig hold={play.hold}>
      <Seg label="Industry" value={String(i)} options={SPEC_EG.map((x, k) => [String(k), x.name] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <PixelStage h={SPEC_H} stamp={i} paint={withShown(specPainted().px, placeAlone(SPEC_PLACE[i]))} label={`${eg.name}: ${eg.says[0]} of the workers in the city, ${eg.says[1]} of the workers in the country`}>
        {[eg.here, eg.nat].map((count, side) => (
          <g key={side}>
            {WORK[side].map((b, k) => {
              const s = standsAt(b);
              return <Pin key={k} at={spot(isos[side], s.u, s.v, s.h * 6 + 4)} color={k < count ? C.teal : C.edge} hollow={k >= count} r={k < count ? 2.6 : 1.9} />;
            })}
          </g>
        ))}
        <Says heads={["Of a city’s workers", "Of the country’s workers"]} says={eg.says} shown={eg.name} />
      </PixelStage>
      <Key
        items={[
          [C.teal, `Works in ${eg.name.toLowerCase()}`],
          [C.edge, "Works in something else", "hollow"],
        ]}
      />
      <Read quiet={!!play.auto}>{eg.read}</Read>
    </Fig>
  );
}

/* ---------- Tradability ---------- */

/* The region of the Metro area drawing (./land.ts), the metro in full colour and what lies outside its line
   stepped back as it is there, and a firm at the middle of its city: drawn as itself (./things.ts) on a card,
   what it is named under it (the user's call, 2026-12-17: "add the label for restaurant, hospital etc
   underneath the building itself"). Its buyers in the metro are marked where they are and joined to it; its
   buyers outside are marked beyond the metro's line, and what they pay comes in across it. */
const on = (du: number, dv: number, z = 0): XY => spot(WIDE, MID + du, MID + dv, z);
/** where the buyers in the metro are, and the ones outside it, each list in the order they come on */
const HERE: XY[] = [[-40, 0], [1, 42], [0, -40], [-36, 38], [38, 37], [-37, -37]];
const AWAY: XY[] = [[80, 8], [-78, -10], [10, -80], [-12, 82], [39, -36], [-64, 30], [62, 56], [-58, -64]];
/** each tier's firm, in the order of BUYERS: what is drawn, and its name */
const FIRMS: { place: PlaceName; name: string }[] = [
  { place: "restaurant", name: "Restaurant" },
  { place: "hospital", name: "Hospital" },
  { place: "office", name: "Software firm" },
];
/** the firm's card, in the notes' units: so wide, room for the tallest firm, a line of words under it */
const CARD = { w: 64, pic: 43, words: 11, pad: 2.5 };

export function PxTrade() {
  const [tier, setTier] = useState(0);
  const play = useAutoAdvance(BUYERS.length, tier, setTier);
  const b = BUYERS[tier];
  const metro = shape(WIDE, METRO.map(([du, dv]) => off(du, dv)));
  const pic = placeAlone(FIRMS[tier].place, 0);
  /* the card stands over the middle of the city; a line to the firm stops at the card's edge */
  const [cx, cy] = on(0, 0, 18);
  const tall = CARD.pic + CARD.words + CARD.pad * 2;
  const edge = (from: XY): XY => {
    const [dx, dy] = [from[0] - cx, from[1] - cy];
    const k = Math.min((CARD.w / 2 + 1.5) / Math.abs(dx || 1e-6), (tall / 2 + 1.5) / Math.abs(dy || 1e-6));
    return [cx + dx * k, cy + dy * k];
  };
  return (
    <Fig hold={play.hold}>
      <Seg label="Tier" value={String(tier)} options={BUYERS.map((x, k) => [String(k), x.tier] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <PixelStage h={LAND_H} paint={(px: Px) => px.take(painted(WIDE, "metro"))} label={`${b.eg}. ${b.read}`} under={<Cased d={metro} color={C.soft} w={1.5} dash="4 2.4" />}>
        {HERE.map(([du, dv], k) => k < b.inside && <Cased key={k} d={`M${on(du, dv).join(" ")}L${edge(on(du, dv)).join(" ")}`} color={C.soft} w={0.8} />)}
        {AWAY.map(([du, dv], k) => k < b.outside && <Flow key={k} from={on(du, dv)} to={edge(on(du, dv))} bow={k % 2 ? 0.06 : -0.06} color={C.orange} w={1.3} />)}
        {HERE.map(([du, dv], k) => (
          <Pin key={k} at={on(du, dv)} color={C.soft} hollow={k >= b.inside} r={2.4} />
        ))}
        {AWAY.map(([du, dv], k) => (
          <Pin key={k} at={on(du, dv)} color={C.orange} hollow={k >= b.outside} r={2.4} />
        ))}
        <rect x={cx - CARD.w / 2} y={cy - tall / 2} width={CARD.w} height={tall} rx={2.5} fill={C.white} stroke={C.ink} strokeWidth={0.8} />
        <image className="gp-pic" href={pictureOf(pic)} x={cx - pic.w / NOTE / 2} y={cy - tall / 2 + CARD.pad + CARD.pic - pic.h / NOTE} width={pic.w / NOTE} height={pic.h / NOTE} />
        <text className="gp-fit" x={cx} y={cy + tall / 2 - CARD.pad - 1.6} textAnchor="middle" fontWeight={600} fill={C.ink}>
          {FIRMS[tier].name}
        </text>
        <Leader from={[24, 11]} to={on(-1.5 * COUNTY, -0.2 * COUNTY)} color={C.soft} />
        <T x={1} y={9} soft halo={C.white}>
          the metro
        </T>
      </PixelStage>
      <Key
        items={[
          [C.soft, "Buyers in the metro"],
          [C.orange, "Buyers outside it"],
        ]}
      />
      <Read quiet={!!play.auto}>
        {b.eg}. {b.read}
      </Read>
    </Fig>
  );
}

/* ---------- RCA ---------- */

/* RCA for a city and an industry (2026-12-16, the user's call: "express RCA in terms of city and industry"; until
   then a port and two container ships, a country's share of world trade in a product). Two copies of one
   country side by side, a city among smaller towns and farmland, laid out as Specialization's two models are.
   On each, a dozen of the country's workers are marked where they work, and the ones who work in the city are
   filled: on the left, workers in the industry; on the right, all workers. More filled on the left than on the
   right is more than the city's fair share of the industry's jobs: RCA above 1. */
const NATION = growCity({ size: 34, seed: 47, centres: [{ at: [11, 12], w: 0.92, r: 7.5 }, { at: [26, 9], w: 0.46, r: 4.4 }, { at: [10, 27], w: 0.44, r: 4.4 }, { at: [26, 26], w: 0.48, r: 4.8 }] });
const THE_CITY: XY = [11, 12];
const inTheCity = (b: Build) => {
  const s = standsAt(b);
  return Math.hypot(s.u - THE_CITY[0], s.v - THE_CITY[1]) < 6;
};
/** the workplaces a side's dozen are drawn from, in the city and elsewhere: the same ones every time */
const pool = (salt: number) => {
  const all = [...NATION.builds]
    .filter((b) => b.dense > 0.12)
    .sort((a, b) => hash(standsAt(a).u, standsAt(a).v, salt) - hash(standsAt(b).u, standsAt(b).v, salt));
  return { inside: all.filter(inTheCity), outside: all.filter((b) => !inTheCity(b)) };
};
const POOLS = [pool(7), pool(11)];
/** of a dozen, the ones in the city: in each industry (FAIR's order), and in all of them (the fair share) */
const IN_CITY = [7, 3, 1];
/** what each industry makes, shown at the head of the drawing: in FAIR's order */
const MAKES: ObjectName[] = ["monitor", "soap", "corn"];
const IN_CITY_ALL = 3;
const dozen = (side: number, on: number) => [...POOLS[side].inside.slice(0, on), ...POOLS[side].outside.slice(0, 12 - on)];
let rcaDone: { px: Px; isos: Iso[] } | null = null;
function rcaPainted() {
  if (!rcaDone) {
    const px = new Px(PX_W, SPEC_H);
    rcaDone = { px, isos: SPEC_AT.map(([x, base]) => paintTile(px, NATION, x, base, 6)) };
  }
  return rcaDone;
}

export function PxRca() {
  const [i, setI] = useState(0);
  const play = useAutoAdvance(FAIR.length, i, setI, 6500);
  const eg = FAIR[i];
  const { isos } = rcaPainted();
  const sides = [IN_CITY[i], IN_CITY_ALL];
  return (
    <Fig hold={play.hold}>
      <Seg label="Industry" value={String(i)} options={FAIR.map((f, n) => [String(n), f.name] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <PixelStage h={SPEC_H} stamp={i} paint={withShown(rcaPainted().px, objectShown(MAKES[i]))} label={`${eg.name}: of the country’s workers in it, the city holds ${eg.says}; of all the country’s workers, its fair share`}>
        {sides.map((count, k) => (
          <g key={k}>
            {dozen(k, count).map((b, n) => {
              const s = standsAt(b);
              const here = n < count;
              return <Pin key={n} at={spot(isos[k], s.u, s.v, s.h * 6 + 4)} color={here ? C.teal : C.edge} hollow={!here} r={here ? 2.6 : 1.9} />;
            })}
          </g>
        ))}
        <Says heads={[`In ${eg.name.toLowerCase()}`, "In all industries"]} says={[eg.says, "its fair share"]} shown={eg.name} />
      </PixelStage>
      <Key
        items={[
          [C.teal, FAIR_KEY[0]],
          [C.edge, FAIR_KEY[1], "hollow"],
        ]}
      />
      <Read quiet={!!play.auto}>{FAIR[i].read}</Read>
    </Fig>
  );
}
