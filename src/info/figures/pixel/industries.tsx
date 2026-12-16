import { useState } from "react";
import { IconSvg, type IconName } from "../icons";
import { C, Fig, Key, Read, Seg, Sprite, T, hot, useAutoAdvance } from "../kit";
import { BUYERS, DIGITS, FAIR, FAIR_KEY, LEVELS, SHOPS, SPEC_EG, TITLES, groupsAt, type Digits } from "../industries";
import { NOTE, PixelStage } from "./PixelStage";
import { dyed, growCity, hash, paintCity, paintRim, paintTile, shows, standsAt, type Build, type City } from "./city";
import { COUNTY, LAND_H, METRO, MID, WIDE, off, painted } from "./land";
import { Cased, Flow, Leader, Pin, Plate, Sign, Tag, shape, spot, type XY } from "./note";
import { Iso, PX_W, Px, col } from "./px";

/* Industries, as pixel maps: the two levels of detail as six businesses
   picked out of a city district under the signs of their groups, specialization as the same industry's
   workplaces in a city and across the country, tradability as where a
   firm's buyers are on the region's map, RCA as the city's share of the
   country's workers in an industry against its share of all of them.

   Each is a dense made-up city (./city.ts) with what the term says written
   over it (./note.tsx). They say what the illustrations say
   (../industries.tsx) and read out the same lines, with the same examples
   and the same toggles (the three that play by themselves there play here
   too). Nothing is counted out in figures: marks only show more, the same
   or fewer. */

/* ---------- 2-digit and 6-digit industries ---------- */

/* A district of a city in full colour, and six businesses in it picked out, each named with its six-digit code.
   The ones whose codes agree in the digits read are one group, and a group is shown three ways at once (the
   user's call, 2026-12-14: "add some icons or some other styling to make the categories in 2 and 6 digit
   industries more clear"):

   - a SIGN stands on each business, the group's pictogram on the group's colour. Read two digits and five of
     the six are under one sign; read four and the places to eat keep a sign between them while the bar and
     the hotel get their own; read six and no two share one;
   - the building is the group's colour too, inside a white rim, so it is found in a city that is no longer
     stepped back round it;
   - the key under the drawing lists each group by its sign and NAICS's name for it.

   A group keeps the colour of the first business in it, so when reading more digits splits a group the first
   part stays as it was and only what left it changes. The term's own level is the one it opens on. */
let district: City | null = null;
const DISTRICT = () => (district ??= growCity({ size: 124, seed: 31, centres: [{ at: [62, 62], w: 0.52, r: 46 }] }));
const BLOCKS = new Iso(PX_W / 2, LAND_H / 2 + 34 - 62 * 8, 8);
/** Where the six are looked for: how far across the picture each stands (in steps of the ground, from the
 *  district's middle), so their names have room side by side, and the least each is drawn tall (a hotel and a
 *  hospital are large). */
const SOUGHT: { across: number; tall: number }[] = [
  { across: -35, tall: 2.4 },
  { across: -22, tall: 2 },
  { across: -6, tall: 2.4 },
  { across: 8, tall: 2.6 },
  { across: 23, tall: 6 },
  { across: 35, tall: 4.4 },
];
/** The district as painted without the six, and the six picked out of it. Each is the building in its part of
 *  the picture that is most in sight (on a corner, behind a park or a yard), a little way under the names, so
 *  none has to tower over its neighbours to be seen. */
const scene = (() => {
  let found: { base: Px; six: Build[] } | null = null;
  return () => {
    if (!found) {
      const whole = new Px(PX_W, LAND_H);
      paintCity(whole, BLOCKS, DISTRICT());
      const lone = DISTRICT().builds.filter((b) => b.parts.length === 1 && !b.parts[0].gable);
      /* how far across and how far down the picture a building stands, in steps from the district's middle */
      const [x, y] = [(b: Build) => standsAt(b).u - standsAt(b).v, (b: Build) => standsAt(b).u + standsAt(b).v - 124];
      const six = SOUGHT.map(({ across }, k) => {
        /* most in sight first; then the larger, and the nearer its row (the six stand in two staggered rows) */
        const score = (b: Build) =>
          (Math.abs(x(b) - across) < 1.3 && y(b) > -4 && y(b) < 26 ? shows(whole, BLOCKS, b) : -Math.abs(x(b) - across)) + Math.min(6, (b.parts[0].u1 - b.parts[0].u0) * (b.parts[0].v1 - b.parts[0].v0)) * 0.03 - Math.abs(y(b) - (k % 2 ? 14 : 4)) * 0.004;
        return lone.reduce((best, b) => (score(b) > score(best) ? b : best));
      });
      const base = new Px(PX_W, LAND_H);
      paintCity(base, BLOCKS, DISTRICT(), { build: (b) => (six.includes(b) ? null : b) });
      found = { base, six: six.map((b, k) => ({ ...b, parts: b.parts.map((p) => ({ ...p, h: Math.max(p.h, SOUGHT[k].tall), plant: 0, mast: false })) })) };
    }
    return found;
  };
})();
/** each business's own colour, in the order of SHOPS; a group wears its first business's. The first is the
 *  teal and the last the accent, so two digits read as the site's own pair. */
const SHOP_COLOR = ["#255862", "#6b5b95", "#7d4e00", "#a97c1e", "#3f6f9a", "#e76565"];
/** the pictogram of each group that holds more than one kind of business; a six-digit industry's is its business's own */
const GROUP_ICON: Record<string, IconName> = { "72": "bell", "62": "cross", "7225": "fork", "7224": "glass", "7211": "bed", "6221": "cross" };
const WHITE = col("#ffffff");

function PxNaics({ digits }: { digits: Digits }) {
  const [n, setN] = useState<Digits>(digits);
  const [at, setAt] = useState<number | null>(null);
  const groups = groupsAt(n).map((g) => ({ ...g, color: SHOP_COLOR[g.from], icon: GROUP_ICON[g.code] ?? SHOPS[g.from].icon }));
  const groupOf = (k: number) => groups.find((g) => k >= g.from && k < g.from + g.rows)!;
  const { base, six } = scene();
  /* the district, then the six in their groups' colours, each inside a white rim */
  const paint = (px: Px) => {
    px.d.set(base.d);
    px.near.set(base.near);
    const mine = six.map((b, k) => dyed(b, col(groupOf(k).color)));
    paintCity(px, BLOCKS, { ...DISTRICT(), builds: mine, trees: [], cars: [] }, { ground: false });
    paintRim(px, BLOCKS, mine, WHITE);
  };
  const level = LEVELS[n];
  const names = (g: { from: number; rows: number }) => SHOPS.slice(g.from, g.from + g.rows).map((s) => s.name.toLowerCase());
  const mine = at == null ? null : groupOf(at);
  /* the top of each business, in the notes' units */
  const tops = six.map((b) => spot(BLOCKS, standsAt(b).u, standsAt(b).v, standsAt(b).h * BLOCKS.tw));
  return (
    <Fig>
      <Seg label="Digits read" value={String(n)} options={DIGITS.map((d) => [String(d), LEVELS[d].label] as const)} onChange={(v) => setN(+v as Digits)} />
      <PixelStage
        h={LAND_H}
        stamp={n}
        paint={paint}
        label={`A city district with six businesses picked out, each under its six-digit NAICS code and the sign of its group by the first ${n} digits: ${groups.map((g) => `${g.code}, ${TITLES[g.code].join(" ")}: ${names(g).join(", ")}`).join("; ")}`}
      >
        {/* a line down to each business and the sign on it; then the names over the lines, in two rows from the
            head of the district so none lies on another */}
        {SHOPS.map((s, k) => (
          <g key={s.code} {...hot(setAt, k)} aria-label={`${s.name}, ${s.code}: ${TITLES[groupOf(k).code].join(" ")}`}>
            <Leader from={[tops[k][0], 4]} to={[tops[k][0], tops[k][1] - 12]} color={groupOf(k).color} />
            <Sign at={[tops[k][0], tops[k][1] + 0.5]} icon={groupOf(k).icon} color={groupOf(k).color} lit={mine === groupOf(k)} />
          </g>
        ))}
        {SHOPS.map((s, k) => {
          const g = groupOf(k);
          return (
            <g key={s.code} {...hot(setAt, k)} aria-hidden="true">
              {/* pointing at one business lights every business of its group */}
              <Tag at={[tops[k][0], 2]} ch={Math.max(s.name.length, 6.4)} stripe={g.color} lit={mine === g} hang={k % 2}>
                <tspan fontWeight={600}>{s.name}</tspan>
                <>
                  <tspan fontWeight={600} fill={g.color}>
                    {s.code.slice(0, n)}
                  </tspan>
                  <tspan fill={C.edge}>{s.code.slice(n)}</tspan>
                </>
              </Tag>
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
      <Read>{mine ? `${mine.code}, ${level.head.toLowerCase()}: ${TITLES[mine.code].join(" ")}. In this district: the ${names(mine).join(", ")}.` : level.read}</Read>
    </Fig>
  );
}
export const PxTwoDigits = () => <PxNaics digits={2} />;
export const PxSixDigits = () => <PxNaics digits={6} />;

/* ---------- Specialization ---------- */

/* Two models side by side: a city, and the country at large (towns among farmland). In each a dozen
   workplaces are marked; the ones that are the industry's are filled. More of them filled in the city than in
   the country is a specialization. */
const SPEC_H = 384;
const CITY_A = growCity({ size: 34, seed: 41, bare: true, centres: [{ at: [17, 17], w: 0.9, r: 14 }] });
const COUNTRY = growCity({ size: 34, seed: 43, centres: [{ at: [9, 10], w: 0.5, r: 5 }, { at: [25, 13], w: 0.44, r: 4.6 }, { at: [14, 26], w: 0.46, r: 4.8 }, { at: [27, 27], w: 0.4, r: 4 }] });
const SPEC_AT: XY[] = [[212, 326], [652, 326]];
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

export function PxSpecial() {
  const [i, setI] = useState(0);
  const play = useAutoAdvance(SPEC_EG.length, i, setI);
  const eg = SPEC_EG[i];
  const { isos } = specPainted();
  return (
    <Fig hold={play.hold}>
      <Seg label="Industry" value={String(i)} options={SPEC_EG.map((x, k) => [String(k), x.name] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <PixelStage h={SPEC_H} paint={(px: Px) => px.d.set(specPainted().px.d)} label={`${eg.name}: ${eg.says[0]} of the workers in the city, ${eg.says[1]} of the workers in the country`}>
        {[eg.here, eg.nat].map((count, side) => (
          <g key={side}>
            {WORK[side].map((b, k) => {
              const s = standsAt(b);
              return <Pin key={k} at={spot(isos[side], s.u, s.v, s.h * 6 + 4)} color={k < count ? C.teal : C.edge} hollow={k >= count} r={k < count ? 2.6 : 1.9} />;
            })}
            <T x={SPEC_AT[side][0] / NOTE} y={9} a="middle" soft>
              {side ? "Of the country’s workers" : "Of a city’s workers"}
            </T>
            <T x={SPEC_AT[side][0] / NOTE} y={SPEC_H / NOTE - 2} a="middle" b>
              {eg.says[side]}
            </T>
          </g>
        ))}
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

/* The region of the Metro area drawing (./land.ts), in full colour as it is there, and a firm in the middle of
   its city. Its buyers in the metro are marked where they are and joined to it; its buyers outside are marked
   beyond the metro's line, and what they pay comes in across it. */
const on = (du: number, dv: number, z = 0): XY => spot(WIDE, MID + du, MID + dv, z);
/** where the buyers in the metro are, and the ones outside it, each list in the order they come on */
const HERE: XY[] = [[-40, 0], [1, 42], [0, -40], [-36, 38], [38, 37], [-37, -37]];
const AWAY: XY[] = [[80, 8], [-78, -10], [10, -80], [-12, 82], [39, -36], [-64, 30], [62, 56], [-58, -64]];

export function PxTrade() {
  const [tier, setTier] = useState(0);
  const play = useAutoAdvance(BUYERS.length, tier, setTier);
  const b = BUYERS[tier];
  const firm = on(0, 0, 30);
  const metro = shape(WIDE, METRO.map(([du, dv]) => off(du, dv)));
  return (
    <Fig hold={play.hold}>
      <Seg label="Tier" value={String(tier)} options={BUYERS.map((x, k) => [String(k), x.tier] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <PixelStage h={LAND_H} paint={(px: Px) => px.take(painted(WIDE))} label={`${b.eg}. ${b.read}`} under={<Cased d={metro} color={C.soft} w={1.5} dash="4 2.4" />}>
        {HERE.map(([du, dv], k) => k < b.inside && <Cased key={k} d={`M${on(du, dv).join(" ")}L${firm.join(" ")}`} color={C.soft} w={0.8} />)}
        {AWAY.map(([du, dv], k) => k < b.outside && <Flow key={k} from={on(du, dv)} to={on(du * 0.08, dv * 0.08, 24)} bow={k % 2 ? 0.08 : -0.08} color={C.orange} w={1.3} />)}
        {HERE.map(([du, dv], k) => (
          <Pin key={k} at={on(du, dv)} color={C.soft} hollow={k >= b.inside} r={2.4} />
        ))}
        {AWAY.map(([du, dv], k) => (
          <Pin key={k} at={on(du, dv)} color={C.orange} hollow={k >= b.outside} r={2.4} />
        ))}
        <Plate at={firm} w={30} h={30} up={2} lit>
          <Sprite name={b.sprite} x={15} base={27} h={b.sprite === "office" ? 25 : 22} w={26} />
        </Plate>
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
  const sides = [
    { on: IN_CITY[i], head: `In ${eg.name.toLowerCase()}`, says: eg.says },
    { on: IN_CITY_ALL, head: "In all industries", says: "its fair share" },
  ];
  return (
    <Fig hold={play.hold}>
      <Seg label="Industry" value={String(i)} options={FAIR.map((f, n) => [String(n), f.name] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <PixelStage h={SPEC_H} paint={(px: Px) => px.d.set(rcaPainted().px.d)} label={`${eg.name}: of the country’s workers in it, the city holds ${eg.says}; of all the country’s workers, its fair share`}>
        {sides.map((side, k) => (
          <g key={k}>
            {dozen(k, side.on).map((b, n) => {
              const s = standsAt(b);
              const here = n < side.on;
              return <Pin key={n} at={spot(isos[k], s.u, s.v, s.h * 6 + 4)} color={here ? C.teal : C.edge} hollow={!here} r={here ? 2.6 : 1.9} />;
            })}
            <T x={SPEC_AT[k][0] / NOTE} y={9} a="middle" soft>
              {side.head}
            </T>
            <T x={SPEC_AT[k][0] / NOTE} y={SPEC_H / NOTE - 2} a="middle" b>
              {side.says}
            </T>
          </g>
        ))}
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
