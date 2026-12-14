import { useState } from "react";
import { C, Fig, Key, People, Read, Seg, Svg, T, W, stick } from "./kit";
import { Disc, Pic, type IsoName } from "./iso";
import { Chip, NODES, Network, isComplex, listed, withinReach, type NodeLook } from "./engines";
import { Crowd, InHand, RACKS, WORDS, cap, inHand, isLong, spells, type CrowdRow } from "./letters";

/* Complexity, the Complexity Outlook Index and Feasibility.

   Redrawn on 2026-12-10 from the Growth Lab's Complexity Ladder explainer
   (the user's call: "for complexity related terms, can directly pull from
   this page more"): its toaster and the know-how one takes, and its
   letters and words (./letters.tsx), which the three terms now share. The
   product space as a network stays as a second way of drawing the outlook,
   because it is how the Atlas draws it. All of it is illustration, written
   in these files. */

/* ---------- Complexity ---------- */

/** what building one toaster takes, as the explainer lists it */
const TAKES = ["Sheet-metal stamping", "Resistance wire", "Heat-proof plastics", "Timers and thermostats", "Safety testing", "Global logistics"];

/* each kind of know-how as a thing that stands for it (a rendered object, or a drawn coil where there is none),
   its words in two lines, and where it stands round the toaster: three to the left, three to the right */
const KNOW: { pic?: IsoName; u?: number; at: [number, number]; left?: boolean }[] = [
  { pic: "nut", u: 17, at: [112, 50], left: true },
  { at: [88, 108], left: true },
  { pic: "bucket", u: 17, at: [108, 166], left: true },
  { pic: "alarm", u: 22, at: [228, 50] },
  { pic: "multimeter", u: 21, at: [252, 108] },
  { pic: "forklift", u: 17, at: [232, 166] },
];
const TAKES_2 = TAKES.map((t) => {
  const cut = t.lastIndexOf(" ", t.indexOf(" and ") > 0 ? t.indexOf(" and ") + 4 : t.length);
  return [t.slice(0, cut), t.slice(cut + 1)];
});
/** a heating coil, for the know-how that has no object: a wire wound in loops, its middle at (x, y) */
const coil = (x: number, y: number) => Array.from({ length: 5 }, (_, i) => `M${x - 8.5 + i * 3.4} ${y + 5}a2.6 6 0 1 1 3.4 0`).join("") + `M${x - 12} ${y + 5}h3.5M${x + 8.5} ${y + 5}h3.5`;

/** one everyday product, and the kinds of know-how it takes: the toaster large on a stand, and round it what
 *  building one takes, each with the few people who hold it */
export function ToasterDrawing() {
  const [tx, ty] = [170, 122];
  return (
    <Svg h={196} label={`A toaster, and what building one takes: ${TAKES.join(", ").toLowerCase()}; each is held by a team of people`}>
      <T x={170} y={13} a="middle" b>
        One toaster takes all of this
      </T>
      {KNOW.map((k, i) => (
        <path key={i} d={`M${tx + (k.left ? -34 : 34)} ${ty - 14 + (k.at[1] - 108) * 0.22}L${k.at[0] + (k.left ? 13 : -13)} ${k.at[1] - 4}`} stroke={C.edge} strokeWidth={1} />
      ))}
      <Disc x={tx} y={ty + 4} r={62} t={4} top={C.tealSoft} side={C.teal} />
      <Pic name="toaster" x={tx + 2} y={ty + 6} u={92} />
      {KNOW.map((k, i) => {
        const [x, y] = k.at;
        const tx2 = x + (k.left ? -19 : 19);
        return (
          <g key={i}>
            <Disc x={x} y={y} r={14} t={2.5} top={C.white} side={C.mark} edge={C.mark} edgeW={1} />
            {k.pic ? <Pic name={k.pic} x={x} y={y + 2} u={k.u!} /> : <path d={coil(x, y - 6)} fill="none" stroke={C.teal} strokeWidth={1.6} strokeLinecap="round" />}
            {TAKES_2[i].map((line, n) => (
              <T key={n} x={tx2} y={y - 12 + n * 15} a={k.left ? "end" : "start"}>
                {line}
              </T>
            ))}
            <People x={k.left ? tx2 - 22 : tx2 + 3.5} y={y + 20} n={3} dx={9.2} k={0.66} color={C.tealMid} />
          </g>
        );
      })}
    </Svg>
  );
}
export const ToasterTakes = () => (
  <Fig>
    <ToasterDrawing />
    <Read>No one person knows all of it. The know-how is spread across teams and firms, and it is far harder to move than machines or money.</Read>
  </Fig>
);

/* eight kinds of work, from what almost any metro does to what few can: which of six metros do each (made up, as
   a staircase with a few steps out of line) */
const work = (name: string, icon: CrowdRow["icon"], on: string): CrowdRow => ({ name, icon, on: [...on].map((ch) => ch === "1") });
export const WORK: readonly CrowdRow[] = [
  work("Restaurants", "fork", "111111"),
  work("Retail", "bag", "111111"),
  work("Construction", "hammer", "111110"),
  work("Trucking", "truck", "110110"),
  work("Banking", "bank", "111000"),
  work("Software", "code", "101000"),
  work("Medical devices", "pulse", "110000"),
  work("Research labs", "flask", "100000"),
];
/** complex work is the work few places can do */
export function FewPlacesCan() {
  const [row, setRow] = useState(WORK.length - 1);
  const n = WORK[row].on.filter(Boolean).length;
  const all = WORK[row].on.length;
  const where = n === all ? "done in every metro here" : n >= 4 ? "done in most of these metros" : n >= 2 ? "done in only a few of these metros" : "done in only one of these metros";
  return (
    <Fig>
      <Crowd label="Eight kinds of work and six metros: simple work is done in all of them and complex work in few" what="Kind of work" who="Metro" rows={WORK} row={row} onRow={setRow} />
      <Read>
        {WORK[row].name}: {where}. {n <= 2 ? "Few places can do it: complex." : n >= 5 ? "Almost anywhere can do it: not complex." : "In between."}
      </Read>
    </Fig>
  );
}

/* ---------- Complexity Outlook Index ---------- */

export const OUTLOOK = [
  { name: "Well Placed", have: new Set([5, 6, 8, 15]) },
  { name: "On The Edge", have: new Set([0, 1, 2]) },
] as const;
/** the same idea as the Atlas draws it: products linked where they share know-how, and what is one link from what a country makes */
export function OutlookNet() {
  const [i, setI] = useState(0);
  const [at, setAt] = useState<number | null>(null);
  const have: ReadonlySet<number> = OUTLOOK[i].have;
  const reach = withinReach(have);
  const complex = reach.filter(isComplex).map((n) => NODES[n].name.toLowerCase());
  const outlook = complex.length >= 2 ? `Several complex products are one step away (${listed(complex)}): a high outlook.` : complex.length ? `Only one complex product is one step away (${complex[0]}): a low outlook.` : "No complex product is one step away: a low outlook.";
  const look = (n: number): NodeLook =>
    have.has(n)
      ? { fill: C.teal }
      : reach.includes(n)
        ? { fill: C.white, stroke: C.orange, ring: isComplex(n) ? C.orange : undefined }
        : { fill: C.white, stroke: C.mark, ghost: true, dim: true };
  return (
    <Fig>
      <Seg label="Country" value={String(i)} options={OUTLOOK.map((o, k) => [String(k), o.name] as const)} onChange={(v) => setI(+v)} />
      <Network label={`A product space: what a country makes, and what is one step away from it. ${outlook}`} look={look} onHover={setAt} linkOn={(a, b) => (have.has(a) && reach.includes(b)) || (have.has(b) && reach.includes(a))} />
      <Key
        items={[
          [C.teal, "Makes it"],
          [C.orange, "One step away", "hollow"],
          [C.orange, "…and complex", "ring"],
        ]}
      />
      <Read>{at != null ? `${NODES[at].name}: ${have.has(at) ? "made already." : reach.includes(at) ? `one step away${isComplex(at) ? ", and complex." : "."}` : "out of reach for now."}` : outlook}</Read>
    </Fig>
  );
}

/* ---------- Feasibility ---------- */

/** how much of what three products take is already in place, as the letters in hand */
export function AlreadyInPlace() {
  return (
    <Fig>
      <InHand />
      <Read>A solid tile is know-how the place already holds. The more of a product’s tiles are solid, the more feasible it is: robots lack one letter, forklifts most of theirs.</Read>
    </Fig>
  );
}

/* the products the same place does not make yet, on the Atlas's feasibility chart: across, how many of a word's
   tiles are in hand; up, how long the word is */
const OPTIONS = WORDS.filter((w) => !spells(w, RACKS.place)).map((w) => ({ w, f: inHand(w, RACKS.place), c: (w.w.length - 3) / 6 }));
const share = (f: number) => (f >= 0.66 ? "most" : f >= 0.4 ? "about half" : "little");
/** feasibility as one of the chart's two axes */
export function FeasibilityAxis() {
  const [at, setAt] = useState(() => OPTIONS.findIndex((o) => o.w.w === "TOASTER"));
  const x0 = 26;
  const y0 = 8;
  const pw = W - x0 - 14;
  const ph = 112;
  const px = (v: number) => x0 + v * pw;
  const py = (v: number) => y0 + (1 - v) * ph;
  const o = OPTIONS[at];
  return (
    <Fig>
      <Svg h={y0 + ph + 22} label={`Six products a place does not make yet, by feasibility and complexity; ${o.w.say} are marked`}>
        <rect x={px(0.5)} y={py(1)} width={px(1) - px(0.5)} height={py(0.5) - py(1)} rx={4} fill={C.tint} />
        <path d={`M${x0} ${y0}V${y0 + ph}H${x0 + pw}`} fill="none" stroke={C.edge} />
        <path d={`M${x0} ${y0 + ph}H${x0 + pw}`} stroke={C.ink} strokeWidth={2} />
        <path d={`M${px(o.f)} ${py(o.c)}V${y0 + ph}`} stroke={C.orange} strokeWidth={1.5} />
        {OPTIONS.map((p, i) => (
          <g key={p.w.w} {...stick(setAt, i)} aria-label={`${cap(p.w.say)}: ${share(p.f)} of what they take is in place; ${isLong(p.w) ? "complex" : "simple"}`}>
            <circle cx={px(p.f)} cy={py(p.c)} r={14} fill="transparent" />
            <Chip x={px(p.f)} y={py(p.c)} r={11} sprite={p.w.key} fill={i === at ? C.orange : C.teal} />
          </g>
        ))}
        <text transform={`translate(13 ${y0 + ph / 2}) rotate(-90)`} textAnchor="middle" fill={C.soft}>
          complexity →
        </text>
        <T x={x0 + pw} y={y0 + ph + 17} a="end" b>
          feasibility →
        </T>
      </Svg>
      <Read>
        {cap(o.w.say)}: {share(o.f)} of what the product takes is in place, and it is a {isLong(o.w) ? "complex" : "simple"} one. {o.f >= 0.5 && o.c >= 0.5 ? "It sits in the corner that is both feasible and complex." : ""}
      </Read>
    </Fig>
  );
}
