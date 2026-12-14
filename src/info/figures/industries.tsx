import { useState } from "react";
import { C, Fig, Key, Person, Read, Seg, Sprite, Svg, T, W, hot, spoke, useAutoAdvance } from "./kit";
import type { SpriteName } from "./sprites";
import { Chip, Per100, thingName, thingPlural } from "./engines";
import { Icon, type IconName } from "./icons";

/* ---------- 2-digit and 6-digit industries ---------- */

/* What reading more or fewer digits of an industry's code does, shown on six everyday businesses (2026-12-10,
   the user's call on the first drawing, which read one code digit by digit under NAICS's five level names:
   "currently not straightforward to a user not used to this classification"). Each business keeps its place
   and its real six-digit code; the control says how many digits are read, and the businesses whose codes agree
   that far are boxed together under the name NAICS gives the group. So two digits put a coffee shop and a
   hotel in one sector, and six tell a restaurant from a fast-food counter.

   The levels offered are the three the tool draws (main's treemap.js: 6 the industries, 4 the industry groups,
   2 the 2-digit sectors; 3 is tiled but not offered), named as main names them. The codes and titles are
   NAICS's own (US Census Bureau), checked against main's industry table (industries-2024.js) and its list of
   2-digit sectors; a title loses its brackets ("Drinking Places (Alcoholic Beverages)") and nothing else.
   Sector 72 because its businesses need no explaining and its code is one number, not a range (31–33). */
export const SHOPS: { icon: IconName; name: string; code: string }[] = [
  { icon: "fork", name: "Restaurant", code: "722511" },
  { icon: "burger", name: "Fast food", code: "722513" },
  { icon: "cup", name: "Coffee shop", code: "722515" },
  { icon: "glass", name: "Bar", code: "722410" },
  { icon: "bed", name: "Hotel", code: "721110" },
  { icon: "cross", name: "Hospital", code: "622110" },
];
/* what NAICS calls each code's first two, four and six digits, cut into lines by hand */
export const TITLES: Record<string, string[]> = {
  "72": ["Accommodation and", "food services"],
  "62": ["Health care and", "social assistance"],
  "7225": ["Restaurants and", "other eating places"],
  "7224": ["Drinking places"],
  "7211": ["Traveler", "accommodation"],
  "6221": ["General medical and", "surgical hospitals"],
  "722511": ["Full-service", "restaurants"],
  "722513": ["Limited-service", "restaurants"],
  "722515": ["Snack and nonalcoholic", "beverage bars"],
  "722410": ["Drinking places"],
  "721110": ["Hotels and motels"],
  "622110": ["General medical and", "surgical hospitals"],
};
export const DIGITS = [2, 4, 6] as const;
export type Digits = (typeof DIGITS)[number];
/* the counts are the classification's (20 sectors) and the reference tool's own words (about 1,000 industries);
   the middle level's count changes with the NAICS edition and is left out */
export const LEVELS: Record<Digits, { label: string; head: string; read: string }> = {
  2: { label: "2 Digits", head: "Sector", read: "Two digits sort every employer into one of 20 broad sectors. A coffee shop and a hotel fall in the same one; a hospital in another." },
  4: { label: "4 Digits", head: "Industry group", read: "Four digits split each sector into industry groups. Places to eat are still together, now apart from bars and hotels." },
  6: { label: "6 Digits", head: "Industry", read: "All six digits name one of about 1,000 detailed industries, the finest level. A restaurant, a fast-food counter and a coffee shop are each their own." },
};
const ROW = 38;
const TOP = 20;
/** where a row's code starts, how far apart its digits stand, and where the group's name starts */
const CODE_X = 102;
const DIGIT = 13;
const NAME_X = 190;
/** the neighbouring businesses whose codes agree in their first n digits, as one group each */
export const groupsAt = (n: number) => {
  const out: { code: string; from: number; rows: number }[] = [];
  SHOPS.forEach((s, i) => {
    const code = s.code.slice(0, n);
    const last = out[out.length - 1];
    if (last?.code === code) last.rows++;
    else out.push({ code, from: i, rows: 1 });
  });
  return out;
};
/** six businesses and their codes: the ones that agree in the digits read are boxed together and named. The
 *  term's own level is the one it opens on; the control reads more digits or fewer. */
function NaicsLevels({ digits }: { digits: Digits }) {
  const [n, setN] = useState<Digits>(digits);
  const level = LEVELS[n];
  const groups = groupsAt(n);
  return (
    <Fig>
      <Seg label="Digits read" value={String(n)} options={DIGITS.map((d) => [String(d), LEVELS[d].label] as const)} onChange={(v) => setN(+v as Digits)} />
      <Svg
        h={TOP + SHOPS.length * ROW}
        label={`Six businesses and their six-digit NAICS codes, grouped by the first ${n} digits: ${groups.map((g) => `${g.code}, ${TITLES[g.code].join(" ")}: ${SHOPS.slice(g.from, g.from + g.rows).map((s) => s.name.toLowerCase()).join(", ")}`).join("; ")}`}
      >
        <T x={8} y={12} soft>
          Business
        </T>
        <T x={CODE_X} y={12} soft>
          Its code
        </T>
        <T x={NAME_X} y={12} soft>
          {level.head}
        </T>
        {groups.map((g) => {
          const y = TOP + g.from * ROW + 2;
          const h = g.rows * ROW - 4;
          const lines = TITLES[g.code];
          return (
            <g key={g.code}>
              <rect x={0.5} y={y} width={W - 1} height={h} rx={6} fill={C.white} stroke={C.edge} />
              {lines.map((line, k) => (
                <T key={k} x={NAME_X} y={y + h / 2 + 4.5 + (k - (lines.length - 1) / 2) * 15} b>
                  {line}
                </T>
              ))}
            </g>
          );
        })}
        {SHOPS.map((s, i) => {
          const y = TOP + i * ROW + ROW / 2;
          return (
            <g key={s.code}>
              <Icon name={s.icon} x={17} y={y} size={16} color={C.soft} />
              <T x={31} y={y + 4.5}>
                {s.name}
              </T>
              {/* data-solid: a digit that is read stays solid in the Sketch style, where a hatch would run through it */}
              <g data-solid="">
                {[...s.code].map((ch, k) => (
                  <g key={k}>
                    <rect x={CODE_X + k * DIGIT} y={y - 10} width={DIGIT - 1} height={20} rx={2.5} fill={k < n ? C.teal : C.ground} />
                    <text x={CODE_X + k * DIGIT + (DIGIT - 1) / 2} y={y} dy="0.35em" textAnchor="middle" fontWeight={k < n ? 600 : 400} fill={k < n ? C.white : C.edge}>
                      {ch}
                    </text>
                  </g>
                ))}
              </g>
            </g>
          );
        })}
      </Svg>
      <Read>{level.read}</Read>
    </Fig>
  );
}
export const TwoDigits = () => <NaicsLevels digits={2} />;
export const SixDigits = () => <NaicsLevels digits={6} />;

/* ---------- Specialization ---------- */

/* how many of the hundred are coloured only shows more, the same or fewer: the drawing names no figure */
export const SPEC_EG = [
  { name: "Boat Building", here: 6, nat: 2, says: ["a larger share", "a smaller share"], read: "A larger share of the city’s workers than of the country’s: the city does more of it than the country does. A specialization." },
  { name: "Restaurants", here: 8, nat: 8, says: ["the same share", "the same share"], read: "The same share as the country: not a specialization, however many it employs." },
  { name: "Farming", here: 1, nat: 4, says: ["a smaller share", "a larger share"], read: "A smaller share than the country’s: the opposite of a specialization." },
] as const;
/** the idea of it, in people: of a hundred workers, the ones in the industry here, and in the country */
export function SpecializationIdea() {
  const [i, setI] = useState(0);
  const play = useAutoAdvance(SPEC_EG.length, i, setI);
  const eg = SPEC_EG[i];
  return (
    <Fig hold={play.hold}>
      <Seg label="Industry" value={String(i)} options={SPEC_EG.map((x, k) => [String(k), x.name] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <Per100
        label={`${eg.name}: ${eg.says[0]} of the workers in the city, ${eg.says[1]} of the workers in the country`}
        rows={[
          { text: `${eg.name}: of the workers in a city`, n: eg.here, color: C.teal, says: eg.says[0] },
          { text: "…and of the workers in the country", n: eg.nat, color: C.soft, says: eg.says[1] },
        ]}
      />
      <Read quiet={!!play.auto}>{eg.read}</Read>
    </Fig>
  );
}

/* ---------- Tradability ---------- */

/* Where the buyers stand, each by its middle: the ones in the metro above and below the firm, the ones outside
   to either side of the metro. So every line from the firm runs clear of every other buyer (2026-12-10, the
   user's call: "fix how the dotted lines are drawn to people from center"; until then the buyers were
   scattered, and a line ran to a buyer's head through whoever stood in its way). Each list is in the order its
   buyers come on, so a tier's few are spread round the firm, no two of them straight across it from each other.
   The wide stage's scene (./storiesWide.tsx) is laid out the same way. */
const INSIDE: [number, number][] = [[142, 115], [198, 45], [198, 115], [142, 45], [170, 37], [170, 123]];
const OUTSIDE: [number, number][] = [[322, 62], [18, 62], [296, 134], [44, 134], [298, 28], [42, 28], [322, 100], [18, 100]];
export const BUYERS: { tier: string; inside: number; outside: number; eg: string; sprite: SpriteName; read: string }[] = [
  { tier: "Local", inside: 6, outside: 0, eg: "A restaurant", sprite: "shop", read: "Every buyer is already here: the money changes hands inside the metro." },
  { tier: "Partly traded", inside: 4, outside: 3, eg: "A hospital", sprite: "hospital", read: "Some of its buyers come from outside the metro: what they pay is new income arriving here." },
  { tier: "Traded", inside: 1, outside: 8, eg: "A software firm", sprite: "office", read: "Nearly all its buyers are outside the metro: what they pay is new income arriving here." },
];

const CX = 170;
const CY = 80;
/** a buyer is drawn this tall; a line stops this far short of a buyer's middle */
const BUYER = 17;
const CLEAR = 13;
/** one tier's drawing: the firm in its metro, and where its buyers are. `income` marks what the buyers outside
 *  pay, on its way in (a scroll explainer's last step). */
export function Buyers({ tier, income }: { tier: number; income?: boolean }) {
  const b = BUYERS[tier];
  return (
    <>
      <Svg h={146} label={`${b.eg}. ${b.read}`}>
        <ellipse cx={CX} cy={CY} rx={86} ry={58} fill={C.tint} stroke={C.edge} strokeDasharray="5 4" />
        <T x={CX} y={12} a="middle" soft>
          the metro
        </T>
        {INSIDE.map(([x, y], i) => i < b.inside && <line key={`i${i}`} {...spoke(CX, CY, x, y, CLEAR)} stroke={C.edge} strokeWidth={1.2} strokeLinecap="round" />)}
        {OUTSIDE.map(([x, y], i) => i < b.outside && <line key={`o${i}`} {...spoke(CX, CY, x, y, CLEAR)} stroke={C.orange} strokeWidth={1.6} strokeDasharray="4 4" strokeLinecap="round" />)}
        {INSIDE.map(([x, y], i) => (
          <Person key={`i${i}`} x={x} base={y + BUYER / 2} h={BUYER} tone="grey" ghost={i >= b.inside} ground={C.tint} />
        ))}
        {OUTSIDE.map(([x, y], i) => (
          <Person key={`o${i}`} x={x} base={y + BUYER / 2} h={BUYER} tone="orange" ghost={i >= b.outside} ground={C.ground} />
        ))}
        <Sprite name={b.sprite} x={CX} base={CY + 22} h={b.sprite === "office" ? 50 : 38} />
        {/* what each buyer outside pays, part of the way in along its line */}
        {income &&
          OUTSIDE.map(
            ([x, y], i) =>
              i < b.outside && (
                <T key={`m${i}`} x={CX + (x - CX) * 0.56} y={CY + (y - CY) * 0.56 + 4.5} a="middle" b halo={C.ground}>
                  $
                </T>
              ),
          )}
      </Svg>
      <Key
        items={[
          [C.soft, "Buyers in the metro"],
          [C.orange, "Buyers outside it"],
        ]}
      />
    </>
  );
}
/** what the firm of a tier is, and the tier: "A hospital: partly traded" */
export const buyersName = (tier: number) => `${BUYERS[tier].eg}: ${BUYERS[tier].tier.toLowerCase()}`;

/** the three tiers by where the buyers are, played in the order of the buttons: it opens on the first (until it
 *  played by itself it opened on the last, the traded firm) */
export function WhereBuyersAre() {
  const [t, setT] = useState(0);
  const play = useAutoAdvance(BUYERS.length, t, setT);
  const b = BUYERS[t];
  return (
    <Fig hold={play.hold}>
      <Seg label="Tier" value={String(t)} options={BUYERS.map((x, i) => [String(i), x.tier] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <Buyers tier={t} />
      <Read quiet={!!play.auto}>
        {b.eg}. {b.read}
      </Read>
    </Fig>
  );
}

/* ---------- RCA ---------- */

/* how many of the containers are coloured only shows more, the same or fewer: the drawing names no country and no
   figure. The country's share of everything the world ships is the same whatever the product: its fair share. */
export const FAIR: { key: SpriteName; of: string; has: number; says: string; read: string }[] = [
  { key: "corn", of: "corn", has: 8, says: "a larger share", read: "The country ships a larger share of the world’s corn than of everything the world ships: more than its fair share. RCA is above 1, and it is an effective exporter of corn." },
  { key: "soap", of: "soap", has: 3, says: "the same share", read: "The country ships the same share of the world’s soap as of everything the world ships: exactly its fair share. RCA is 1." },
  { key: "toaster", of: "toasters", has: 1, says: "a smaller share", read: "The country ships a smaller share of the world’s toasters than of everything the world ships: less than its fair share. RCA is below 1." },
];
const FAIR_ALL = 3;
/** the container picture's own blue, for the key */
const CONTAINER = "#7a8e9e";
const BOXES = 24;
const PER = 12;
/** twenty-four containers in two rows from (0, y): the first `on` of them the country's */
function Containers({ y, on }: { y: number; on: number }) {
  const pitch = W / PER;
  return (
    <>
      {Array.from({ length: BOXES }, (_, k) => (
        <Sprite key={k} name="cont_blue" x={pitch / 2 + (k % PER) * pitch} base={y + 17 + Math.floor(k / PER) * 20} h={17} w={pitch - 3} ghost={k >= on} />
      ))}
    </>
  );
}
/** The fair share, counted out in containers: of all the world ships of one product, the ones that are the
 *  country's; and under it, of everything the world ships. */
export function FairShare({ i }: { i: number }) {
  const eg = FAIR[i];
  return (
    <>
      <Svg h={128} label={`${thingName(eg.key)}: the country ships ${eg.says} of the world's ${eg.of} ${eg.has === FAIR_ALL ? "as" : "than"} of everything the world ships`}>
        <Sprite name={eg.key} x={11} base={15} h={15} w={20} />
        <T x={27} y={13}>
          Of the world’s {eg.of}
        </T>
        <T x={W} y={13} a="end" b>
          {eg.says}
        </T>
        <Containers y={22} on={eg.has} />
        <T x={0} y={85}>
          Of everything the world ships
        </T>
        <T x={W} y={85} a="end" b>
          its fair share
        </T>
        <Containers y={92} on={FAIR_ALL} />
      </Svg>
      <Key
        items={[
          [CONTAINER, "The country’s"],
          [C.mark, "The rest of the world’s"],
        ]}
      />
    </>
  );
}
/** the fair share for three products: more than it, exactly it, less than it */
export function RcaCalc() {
  const [i, setI] = useState(0);
  /* its lines are the longest of the three graphics that play: a little longer on each */
  const play = useAutoAdvance(FAIR.length, i, setI, 6500);
  return (
    <Fig hold={play.hold}>
      <Seg label="Product" value={String(i)} options={FAIR.map((f, n) => [String(n), thingName(f.key)] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <FairShare i={i} />
      <Read quiet={!!play.auto}>{FAIR[i].read}</Read>
    </Fig>
  );
}

/* where each stands is only a side of the line: the drawing names no figure but the 1 the measure turns on */
const RCA_EG: [SpriteName, number][] = [["toaster", 0.07], ["bucket", 0.2], ["soap", 0.33], ["xray", 0.6], ["glucose", 0.76], ["corn", 0.93]];
const LINE = 0.46;
/** some of what a country sells, along the scale: the line at 1 divides them */
export function RcaScale() {
  const [at, setAt] = useState<number | null>(null);
  const x0 = 14;
  const pw = W - 28;
  const px = (v: number) => x0 + v * pw;
  const over = (v: number) => v > LINE;
  return (
    <Fig>
      <Svg h={98} label={`Six things a country sells, along the RCA scale: it sells more than its fair share of ${RCA_EG.filter(([, v]) => over(v)).map(([k]) => thingPlural(k)).join(", ")}, and less than its fair share of the rest`}>
        <rect x={px(LINE)} y={20} width={x0 + pw + 12 - px(LINE)} height={50} rx={4} fill={C.tint} />
        <T x={px(LINE) + 8} y={14} soft>
          more than its fair share
        </T>
        <line x1={x0 - 12} x2={x0 + pw + 12} y1={70} y2={70} stroke={C.edge} />
        <line x1={px(LINE)} x2={px(LINE)} y1={16} y2={76} stroke={C.ink} />
        <T x={px(LINE)} y={92} a="middle" b>
          1
        </T>
        <T x={x0 - 12} y={92} soft>
          ← less
        </T>
        <T x={W} y={92} a="end" soft>
          RCA →
        </T>
        {RCA_EG.map(([key, v], i) => (
          <g key={key} {...hot(setAt, i)} aria-label={`${thingName(key)}: ${over(v) ? "more" : "less"} than its fair share`}>
            <circle cx={px(v)} cy={45} r={17} fill="transparent" />
            <Chip x={px(v)} y={45} r={13} sprite={key} fill={over(v) ? C.teal : C.white} stroke={over(v) ? undefined : C.edge} ring={at === i ? C.ink : undefined} halo={false} />
          </g>
        ))}
      </Svg>
      <Read>
        {at == null
          ? "Six things a country sells. Past the line at 1 it sells more than its fair share of a product: it is an effective exporter of those, ringed in teal."
          : `${thingName(RCA_EG[at][0])}: ${over(RCA_EG[at][1]) ? "more than its fair share. The country is an effective exporter of them." : "less than its fair share."}`}
      </Read>
    </Fig>
  );
}
