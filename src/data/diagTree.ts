/* ---------- the diagnostic tree, read as an overview (Dec 2026) — a STUDY ----------
 *  The team's revised framework for Constraints Diagnosis, after part 4 of
 *  the reference tool (cities.taimur.sh/usa/place/boston-ma, "Diagnosis").
 *  The walk led the reader down one path to one ending. Here the tree is an
 *  OVERVIEW instead: one first question (labor demand or labor supply?),
 *  two branches, a few modules on each, and under every module the tests it
 *  is read from. A test gives a signal, not a verdict: the tree flags where
 *  each one points and leaves every module open. The modules themselves
 *  are read in depth in a separate tool (MODULE_TOOL), so this section only
 *  introduces each one and says whether it looks worth opening.
 *
 *  The STRUCTURE is the reference's: its question, branches, modules, the
 *  tests under each and the form of every line ("+25,791 jobs against its
 *  metro's rates, 2014–2024"). WHICH WAY a reading falls is the reference's
 *  too: its thresholds are ported in diagSignals.ts and every tone here is
 *  one of those rules applied to a figure. The FIGURES:
 *
 *    Boston   what this repo already holds for it, pulled from the live
 *             tool's own files by earlier scripts, wherever a test can be
 *             read from that: the metro's shift-share and home values by
 *             year (driverData.ts), crime, school achievement, air quality
 *             and job access (amenityData.ts). The rest was read off the
 *             reference's page by hand on 2026-12-16: a snapshot, nothing
 *             refreshes it. No new pull was made for this section.
 *    City A, City B, City C
 *             MADE UP, one pattern each, so the flags differ from city to
 *             city (placeholderCities.ts has the same three).
 *
 *  Two things come from this repo rather than the reference, so the section
 *  agrees with the rest of the page: the quadrant a city falls in
 *  (quadSideOf: population and pay against the median metro) and the plane
 *  the first question is drawn on. The reference reads the first question
 *  off five measures of "how many"; which constraint each one points to is
 *  a figure here like any other.
 *
 *  My readings, to confirm with the team: which modules count as suggested
 *  (any test reading as a constraint), the order they are suggested in
 *  (`suggest` below), each module's placeholder line (`covers`), and the
 *  chart each test is given (`chart`: a small form of what the module tool
 *  draws for it, not the tool's own chart). */

import { amenityData } from "./amenityData";
import {
  ANNUAL_RULES,
  PRICE_GAP_FLAT,
  PRICE_LEVEL_FLAT,
  annualVerdict,
  aqiVerdict,
  edgeTone,
  firmTone,
  medianTone,
  premiumTone,
  priceTone,
  rankTone,
  shareTone,
  vitalityTone,
  worst,
  type Tone,
} from "./diagSignals";
import { driverData } from "./driverData";
import { quadSideOf, type QuadSide } from "./figures";
import { DATA_WINDOW, METRO_MEDIAN_ZHVI, USA, placeCost } from "./metros";
import { isPlaceholderCity } from "./placeholderCities";

export type { Tone };
export type Side = "demand" | "supply";
export type RootRead = Side | "mixed";
export type ModuleId = "shocks" | "dynamism" | "inputs" | "housing" | "amenities";

/** a reading's figures as a small mark beside its words: a bar from zero,
 *  or dots on a track (a rank, a share then and now, a value against a
 *  benchmark). The words carry the figures; the mark only shows them. */
export type Meter =
  | { kind: "bar"; value: number; span: number }
  | {
      kind: "track";
      min: number;
      max: number;
      /** a benchmark on the track: the national rate, 1× */
      ref?: number;
      /** where each dot is, and where it was at the start of the window */
      dots: { v: number; was?: number }[];
      /** the scale runs backwards: a rank, first at the right */
      flip?: boolean;
    };

/** the chart a test is read beside, in the guided telling: a small form of
 *  what the module tool draws for it. `placeholder` marks one whose series
 *  is made up or filled in between two real figures. */
export type TestChart = { title: string; placeholder: boolean } & (
  | {
      /** labelled bars on one scale, with a benchmark where there is one */
      kind: "bars";
      rows: { label: string; value: number; text: string; own?: boolean }[];
      ref?: { value: number; label: string };
    }
  | {
      /** a change built up step by step: what the trend alone gives, then
       *  what the unit's own mix and performance add to or take from it */
      kind: "waterfall";
      rows: { label: string; value: number; text: string; role: "trend" | "own" | "total" }[];
    }
  | {
      /** a place in a ranking at either end of the window */
      kind: "rank";
      of: number;
      from: { year: number; rank: number };
      to: { year: number; rank: number };
    }
  | {
      /** a share at either end of the window, one small panel a series */
      kind: "slopes";
      years: [number, number];
      series: { label: string; from: number; to: number; tone: Tone }[];
    }
  | {
      /** yearly series against a level */
      kind: "lines";
      years: number[];
      series: { label: string; values: (number | null)[]; own?: boolean }[];
      ref?: { value: number; label: string };
      /** how a value on the axis is written */
      fmt: "index" | "sd" | "plain";
    }
  | {
      /** a test with nothing to draw yet */
      kind: "none";
      note: string;
    }
);

export interface SignalPart {
  text: string;
  tone: Tone;
  /** words after it that carry no reading */
  rest?: string;
}

/** one test a module is read from */
export interface Signal {
  id: string;
  /** the module tool's name for the test's page inside its module */
  focus?: string;
  title: string;
  /** the reading, in the reference's own form */
  text?: string;
  /** which way it falls, by the reference's rule (diagSignals.ts) */
  tone: Tone;
  /** a line that carries more than one reading */
  parts?: SignalPart[];
  sep?: string;
  /** a test with no reading: what it looks at */
  sub?: string;
  meter?: Meter;
  chart?: TestChart;
  children?: Signal[];
}

export interface Verdict {
  text: string;
  tone: Tone;
}

export interface TreeModule {
  id: ModuleId;
  side: Side;
  title: string;
  /** its glyph (treeIcons.tsx) */
  icon: string;
  /** the question the module asks, the tree's own words */
  question: string;
  /** the same as a clause: "which asks if …" */
  asks: string;
  /** a light introduction to the module: placeholder copy, bracketed */
  covers: string;
  /** the test the module opens on, where its summary is that test's line */
  lead?: Signal;
  /** what the list of tests is called */
  groupLabel: string;
  signals: Signal[];
  /** the module in a line or two */
  verdicts: Verdict[];
  /** any test reads as a constraint: the module is suggested */
  flagged: boolean;
  /** the share of its readings that read as a constraint */
  score: number;
  /** kept under "Other tests" on the tree */
  other: boolean;
  /** the module tool's name for it (its `view`) */
  view: string;
}

export interface Measure {
  label: string;
  side: Side;
  /** the one the plane is drawn on */
  drawn?: boolean;
}

export interface TreeRoot {
  question: string;
  covers: string;
  read: RootRead;
  /** the side most measures point to (the read itself, unless mixed) */
  lean: Side;
  result: string;
  reason: string;
  /** the result as a reading: a constraint, none, or neither */
  tone: Tone;
  measures: Measure[];
  view: string;
}

export interface TreeBranch {
  side: Side;
  title: string;
  sub: string;
  icon: string;
  /** the first question points here */
  pointed: boolean;
  modules: TreeModule[];
}

export interface DiagTree {
  city: string;
  /** made-up figures */
  placeholder: boolean;
  window: string;
  root: TreeRoot;
  branches: TreeBranch[];
  /** every module, in the tree's order */
  modules: TreeModule[];
}

/* ---------- the module tool ----------
   Where a module is read in depth. A stand-in: the reference tool's own
   module pages, Boston's whichever city is picked (the placeholder cities
   exist nowhere else). One constant, to re-point when the tool has an
   address of its own. `view` names a module and `focus` a test's page
   inside it; the names are the tool's (cities-tool, lib/diagnosisModules:
   FOCI), and one it does not know opens the module at its first page.
   Checked against the live tool on 2026-12-17: a test's link lands on, or
   a screen before, its first page; the amenity measures open the module's
   overview at that measure; `firms` alone opened Dynamism at its first
   page (complexity), the tool's doing, so that link is a module too early. */
export const MODULE_TOOL = "https://cities.taimur.sh/usa/place/boston-ma";
export const moduleUrl = (view: string, focus?: string): string =>
  `${MODULE_TOOL}?view=${view}${focus ? `&focus=${focus}` : ""}`;

/* ---------- the figures behind one city's tree ---------- */

const { from: T0, to: T1 } = DATA_WINDOW;
/** every year of the window */
const YEARS = Array.from({ length: T1 - T0 + 1 }, (_, i) => T0 + i);

interface Figures {
  /** true where any of the yearly series below is made up */
  madeUp: boolean;
  /** the first question's five measures of "how many", and the constraint
   *  each points to: population, linked jobs, jobs located here, jobs held
   *  by residents, employed residents */
  measures: [Side, Side, Side, Side, Side];
  /** the place against its metro: job growth, %/yr, in the place and in
   *  the rest of its metro, and the jobs the place's own mix and
   *  performance add against its metro's rates */
  place: { rate: number; rest: number; edge: number };
  /** the metro's jobs added over the window, in the parts a shift-share
   *  gives: what the national trend alone would add, then its industry mix
   *  and its performance within its industries */
  metro: { national: number; mix: number; local: number };
  /** the metro's complexity rank at each end of the window, and of how many */
  eci: { from: number; to: number; of: number };
  /** net firm creation per 100 firms a year: the metro, the nation */
  firms: { metro: number; nation: number };
  /** share of all metros' output, %, at each end of the window */
  pubs: [number, number];
  patents: [number, number];
  /** the industry mix's intensity against the national mix, ×: now, then */
  water: [number, number];
  power: [number, number];
  /** home values against the peers' average (1 = level), and their growth
   *  against what the starting level predicts, pts a year */
  home: { level: number; gap: number };
  /** home values by year, the first year = 100: the place, the median metro */
  homeIndex: { place: number[]; median: number[] };
  /** the change in the premium of home values over what pay predicts, % */
  premium: number;
  /** crime cost by year, % of the national figure: the place, its metro */
  crime: { place: (number | null)[]; metro: (number | null)[] };
  /** school achievement by year, SDs from the national average */
  edu: (number | null)[];
  /** air quality: the mean AQI over the window, and by year */
  aqi: { mean: number; byYear: (number | null)[] };
  /** against what its size predicts, ×: restaurants, daily needs, arts */
  vitality: [number, number, number];
  /** jobs within 30 minutes: the place, the median place, the median
   *  place of its metro */
  access: { own: number; nation: number; metro: number };
}

/** a made-up yearly series: a straight run from one value to another with
 *  a small wobble, the same every time */
const run = (from: number, to: number, wobble: number): number[] =>
  YEARS.map(
    (_, i) => from + ((to - from) * i) / (YEARS.length - 1) + wobble * Math.sin(i * 2.4 + 1),
  );
/** home values growing at a steady rate, the first year = 100 */
const grown = (cagr: number): number[] => YEARS.map((_, i) => 100 * (1 + cagr / 100) ** i);
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

/** Boston: this repo's own pulls where a test can be read from one, the
 *  reference's page (2026-12-16) for the rest */
function boston(): Figures {
  const drv = driverData("Boston");
  const amen = amenityData("Boston");
  const at = <T,>(years: number[], values: T[]) => YEARS.map((y) => values[years.indexOf(y)] ?? null);
  const ss = drv?.shiftShare;
  const cost = (drv?.costTrend ?? []).filter((r) => r.year >= T0 && r.year <= T1);
  const base = cost[0];
  /* air quality by calendar month from January of `y0`: the window's months */
  const months = amen
    ? amen.aqi.place.slice((T0 - amen.aqi.y0) * 12, (T1 + 1 - amen.aqi.y0) * 12).filter((v): v is number => v != null)
    : [];
  const half = amen ? amen.jobs.minutes.indexOf(30) : -1;
  return {
    madeUp: false,
    measures: ["supply", "supply", "demand", "supply", "demand"],
    place: { rate: 1.4, rest: 0.9, edge: 25791 },
    /* the pull's own decomposition (new industries, 66 jobs, sit with
       performance); the reference's page reads −124,371 on a later vintage */
    metro: ss
      ? { national: ss.national, mix: ss.mix, local: ss.local + ss.fresh }
      : { national: 308000, mix: 58000, local: -182371 },
    eci: { from: 6, to: 7, of: 387 },
    firms: { metro: 0.49, nation: 0.87 },
    pubs: [5.56, 5.4],
    patents: [4.18, 3.22],
    water: [1.94, 1.85],
    power: [0.87, 0.87],
    home: { level: 1.29, gap: -1.6 },
    homeIndex:
      base && base.place
        ? {
            place: cost.map((r) => (100 * (r.place ?? base.place!)) / base.place!),
            median: cost.map((r) => (100 * r.median) / base.median),
          }
        : { place: grown(4.9), median: grown(METRO_MEDIAN_ZHVI) },
    premium: -30.2,
    crime: amen
      ? { place: at(amen.years, amen.crime.placeRaw), metro: at(amen.years, amen.crime.metroRaw) }
      : { place: run(150, 105, 5), metro: run(96, 70, 3) },
    edu: amen ? at(amen.years, amen.edu.placeRaw) : run(-0.17, -0.19, 0.01),
    aqi: amen
      ? {
          mean: mean(months),
          byYear: YEARS.map((y) => amen.aqi.placeAnnual[y - amen.aqi.y0] ?? null),
        }
      : { mean: 48, byYear: run(53, 43, 1.5) },
    vitality: [1.4, 1.3, 2.2],
    access:
      amen && half >= 0
        ? { own: amen.jobs.reach[half], nation: amen.jobs.medianNation[half], metro: amen.jobs.medianMetro[half] }
        : { own: 1222000, nation: 344000, metro: 348000 },
  };
}

/** a placeholder city's home values: its made-up growth dial against the
 *  median metro's */
const homeOf = (city: string) => ({
  place: grown(placeCost(city)?.growth ?? METRO_MEDIAN_ZHVI),
  median: grown(METRO_MEDIAN_ZHVI),
});

const FIGURES: Record<string, () => Figures> = {
  Boston: boston,
  /* MADE UP from here down. City A, a Magnet: nothing flags demand, prices do */
  "City A": () => ({
    madeUp: true,
    measures: ["demand", "demand", "demand", "demand", "demand"],
    place: { rate: 2.1, rest: 1.8, edge: 8400 },
    metro: { national: 162000, mix: 21400, local: 39800 },
    eci: { from: 41, to: 33, of: 387 },
    firms: { metro: 1.12, nation: 0.87 },
    pubs: [0.62, 0.71],
    patents: [0.8, 0.74],
    water: [0.92, 0.95],
    power: [1.21, 1.1],
    home: { level: 1.12, gap: 2.1 },
    homeIndex: homeOf("City A"),
    premium: 8.4,
    crime: { place: run(88, 84, 3), metro: run(92, 90, 2) },
    edu: run(0.12, 0.15, 0.01),
    aqi: { mean: 61, byYear: run(63, 59, 2) },
    vitality: [1.6, 1.2, 1.4],
    access: { own: 410000, nation: 344000, metro: 380000 },
  }),
  /* City B, a Sponge: people come, pay lags; housing and renewal flag */
  "City B": () => ({
    madeUp: true,
    measures: ["supply", "supply", "supply", "supply", "supply"],
    place: { rate: 1.6, rest: 1.9, edge: -3150 },
    metro: { national: 118000, mix: -6200, local: 25100 },
    eci: { from: 152, to: 171, of: 387 },
    firms: { metro: 0.95, nation: 0.87 },
    pubs: [0.21, 0.19],
    patents: [0.12, 0.1],
    water: [1.32, 1.18],
    power: [1.05, 1.02],
    home: { level: 0.94, gap: 1.2 },
    homeIndex: homeOf("City B"),
    premium: 3.1,
    crime: { place: run(104, 128, 3), metro: run(98, 106, 2) },
    edu: run(0.05, 0.06, 0.01),
    aqi: { mean: 39, byYear: run(41, 37, 1.5) },
    vitality: [0.8, 1.0, 0.7],
    access: { own: 210000, nation: 344000, metro: 260000 },
  }),
  /* City C, a Leak: every demand test flags, and appeal is slipping */
  "City C": () => ({
    madeUp: true,
    measures: ["demand", "demand", "demand", "supply", "demand"],
    place: { rate: -0.3, rest: 0.4, edge: -12480 },
    metro: { national: 71000, mix: -18900, local: -27400 },
    eci: { from: 203, to: 221, of: 387 },
    firms: { metro: 0.31, nation: 0.87 },
    pubs: [0.34, 0.3],
    patents: [0.28, 0.29],
    water: [0.74, 0.8],
    power: [1.46, 1.31],
    home: { level: 0.78, gap: -0.9 },
    homeIndex: homeOf("City C"),
    premium: -11.6,
    crime: { place: run(131, 126, 4), metro: run(108, 104, 2) },
    edu: run(-0.21, -0.33, 0.01),
    aqi: { mean: 44, byYear: run(46, 42, 1.5) },
    vitality: [0.9, 1.1, 0.6],
    access: { own: 180000, nation: 344000, metro: 150000 },
  }),
};

/* ---------- the lines, in the reference's own forms ---------- */

const MEASURE_LABELS = [
  "Population",
  "Linked Jobs",
  "Jobs Located Here",
  "Jobs Held by Residents",
  "Employed Residents",
];

const signed = (v: number, digits: number) =>
  `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(digits)}`;
const jobs = (v: number) =>
  `${v >= 0 ? "+" : "−"}${Math.abs(Math.round(v)).toLocaleString("en-US")} jobs`;
/** a count of jobs, short: 1.22M, 344k */
const short = (v: number) => {
  const a = Math.abs(v);
  const body = a >= 1e6 ? `${(a / 1e6).toFixed(2)}M` : a >= 1e3 ? `${Math.round(a / 1e3)}k` : `${Math.round(a)}`;
  return (v < 0 ? "−" : "") + body;
};
const ordinal = (n: number) => {
  const tens = n % 100;
  const end = tens >= 11 && tens <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th");
  return `${n}${end}`;
};
const listed = (xs: string[]) =>
  xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

/** a module read off its tests: how many read as a constraint */
function tally(signals: Signal[]): Verdict | null {
  const read = signals.filter((s) => (s.text || s.parts) && s.tone !== "neutral");
  if (!read.length) return null;
  const n = read.filter((s) => s.tone === "bad").length;
  return {
    text: n
      ? `${n} of ${read.length} ${read.length === 1 ? "test reads" : "tests read"} as a constraint`
      : read.length === 1
        ? "No evidence of a constraint"
        : `None of ${read.length} tests shows evidence of a constraint`,
    tone: n ? "bad" : "good",
  };
}

const QUADRANT: Record<QuadSide, { side: Side; result: string; tone: Tone; reason: string }> = {
  demandpos: {
    side: "demand",
    result: "No evidence of a demand constraint",
    tone: "good",
    reason: "Population and pay both growing faster than the median metro",
  },
  demandneg: {
    side: "demand",
    result: "Labor demand constraint",
    tone: "bad",
    reason: "Population and pay both growing more slowly than the median metro",
  },
  supplypos: {
    side: "supply",
    result: "No evidence of a supply constraint",
    tone: "good",
    reason: "Population growing faster than the median metro, pay more slowly",
  },
  supplyneg: {
    side: "supply",
    result: "Labor supply constraint",
    tone: "bad",
    reason: "Pay growing faster than the median metro, population more slowly",
  },
};

function rootOf(city: string, country: string, f: Figures): TreeRoot {
  const quad = QUADRANT[quadSideOf(city, country) as QuadSide];
  const demand = f.measures.filter((s) => s === "demand").length;
  const supply = f.measures.length - demand;
  const mixed = demand > 0 && supply > 0;
  return {
    question: "Is growth constrained by labor demand or labor supply?",
    covers:
      "[placeholder: how the growth of people and of pay tells a demand constraint from a supply constraint]",
    read: mixed ? "mixed" : quad.side,
    lean: mixed ? (demand > supply ? "demand" : "supply") : quad.side,
    result: mixed ? "Mixed signals" : quad.result,
    reason: mixed
      ? `${demand} of ${f.measures.length} measures point to demand, ${supply} to supply`
      : quad.reason,
    tone: mixed ? "neutral" : quad.tone,
    measures: MEASURE_LABELS.map((label, i) => ({
      label,
      side: f.measures[i],
      drawn: i === 0,
    })),
    view: "quadrants",
  };
}

function modulesOf(city: string, f: Figures): Omit<TreeModule, "flagged" | "score">[] {
  const span = `${T0}–${T1}`;

  /* --- shocks --- */
  const metroEdge = f.metro.mix + f.metro.local;
  const shockSpan = Math.max(Math.abs(f.place.edge), Math.abs(metroEdge));
  const shocks: Signal[] = [
    {
      id: "place",
      focus: "place",
      title: "The Place Against Its Metro",
      text: `${jobs(f.place.edge)} against its metro's rates, ${span}`,
      tone: edgeTone(f.place.edge),
      meter: { kind: "bar", value: f.place.edge, span: shockSpan },
      chart: {
        kind: "bars",
        title: `Job Growth a Year, ${span}`,
        placeholder: f.madeUp,
        rows: [
          { label: city, value: f.place.rate, text: `${signed(f.place.rate, 1)}%`, own: true },
          { label: "The rest of its metro", value: f.place.rest, text: `${signed(f.place.rest, 1)}%` },
        ],
      },
    },
    {
      id: "metro",
      focus: "metro",
      title: "The Metro's Industries",
      text: `${jobs(metroEdge)} beyond the national trend, ${span}`,
      tone: edgeTone(metroEdge),
      meter: { kind: "bar", value: metroEdge, span: shockSpan },
      chart: {
        kind: "waterfall",
        title: `The Metro's Jobs Added, ${span}`,
        placeholder: f.madeUp,
        rows: [
          { label: "At the national trend", value: f.metro.national, text: short(f.metro.national), role: "trend" },
          { label: "Its industry mix", value: f.metro.mix, text: (f.metro.mix >= 0 ? "+" : "") + short(f.metro.mix), role: "own" },
          { label: "Its performance", value: f.metro.local, text: (f.metro.local >= 0 ? "+" : "") + short(f.metro.local), role: "own" },
          {
            label: "Jobs added",
            value: f.metro.national + metroEdge,
            text: short(f.metro.national + metroEdge),
            role: "total",
          },
        ],
      },
    },
  ];

  /* --- dynamism --- */
  const share = (id: string, title: string, [was, now]: [number, number]): Signal => ({
    id,
    focus: id,
    title,
    text: `${was.toFixed(2)}% of all metros' in ${T0}, ${now.toFixed(2)}% in ${T1}`,
    tone: shareTone(was, now),
    meter: {
      kind: "track",
      min: 0,
      max: Math.max(was, now) * 1.25,
      dots: [{ v: now, was }],
    },
  });
  const ideas = [share("publications", "Publications", f.pubs), share("patents", "Patents", f.patents)];
  const losing = ideas.filter((s) => s.tone === "bad").length;
  const dynamism: Signal[] = [
    {
      id: "complexity",
      focus: "complexity",
      title: "Complexity",
      text: `${ordinal(f.eci.from)} of ${f.eci.of} in ${T0}, ${ordinal(f.eci.to)} in ${T1}`,
      tone: rankTone(f.eci.from, f.eci.to),
      meter: {
        kind: "track",
        min: 1,
        max: f.eci.of,
        flip: true,
        dots: [{ v: f.eci.to, was: f.eci.from }],
      },
      chart: {
        kind: "rank",
        title: `The Metro's Complexity Rank Among ${f.eci.of} Metros`,
        placeholder: f.madeUp,
        of: f.eci.of,
        from: { year: T0, rank: f.eci.from },
        to: { year: T1, rank: f.eci.to },
      },
    },
    {
      id: "firms",
      focus: "firms",
      title: "Firm Creation",
      text: `Net ${signed(f.firms.metro, 2)} per 100 firms a year, ${
        f.firms.metro < f.firms.nation ? "below" : "above"
      } the national ${signed(f.firms.nation, 2)}`,
      tone: firmTone(f.firms.metro, f.firms.nation),
      meter: {
        kind: "track",
        min: 0,
        max: Math.max(f.firms.metro, f.firms.nation) * 1.35,
        ref: f.firms.nation,
        dots: [{ v: f.firms.metro }],
      },
      chart: {
        kind: "bars",
        title: "Firms Opened Net of Firms Closed, per 100 Firms a Year",
        placeholder: f.madeUp,
        rows: [
          { label: "The metro", value: f.firms.metro, text: signed(f.firms.metro, 2), own: true },
          { label: "The nation", value: f.firms.nation, text: signed(f.firms.nation, 2) },
        ],
      },
    },
    {
      id: "innovation",
      focus: "innovation",
      title: "Innovation",
      text: losing ? `${losing} of ${ideas.length} losing share` : "Neither losing share",
      tone: worst(ideas.map((s) => s.tone)),
      children: ideas,
      chart: {
        kind: "slopes",
        title: "The Metro's Share of All Metros' Output",
        placeholder: f.madeUp,
        years: [T0, T1],
        series: ideas.map((s, i) => ({
          label: s.title,
          from: [f.pubs, f.patents][i][0],
          to: [f.pubs, f.patents][i][1],
          tone: s.tone,
        })),
      },
    },
  ];

  /* --- input intensity: read, but not as a constraint --- */
  const input = (id: string, title: string, [now, was]: [number, number]): Signal => ({
    id,
    focus: id,
    title,
    text: `${now >= 1 ? "Intensive" : "Not intensive"} (${now.toFixed(2)}× the national mix), ${
      now >= was ? "rising" : "falling"
    } from ${was.toFixed(2)}× in ${T0}`,
    tone: "neutral",
    meter: { kind: "track", min: 0, max: 2.5, ref: 1, dots: [{ v: now, was }] },
  });

  /* --- housing --- */
  const level =
    Math.abs(f.home.level - 1) < PRICE_LEVEL_FLAT
      ? `about level with its peers' average in ${T0}`
      : `${Math.abs((f.home.level - 1) * 100).toFixed(0)}% ${
          f.home.level > 1 ? "above" : "below"
        } its peers' average in ${T0}`;
  const growth =
    Math.abs(f.home.gap) < PRICE_GAP_FLAT
      ? "rose about as fast as their starting level predicts"
      : `rose ${Math.abs(f.home.gap).toFixed(1)} pts a year ${
          f.home.gap > 0 ? "faster" : "more slowly"
        } than their starting level predicts`;
  const prices: Signal = {
    id: "prices",
    focus: "prices",
    title: "Prices and Supply",
    text: `Home values were ${level}, and since then ${growth}`,
    tone: priceTone(f.home.gap),
    meter: { kind: "bar", value: f.home.gap, span: 3 },
    chart: {
      kind: "lines",
      title: `Home Values, ${T0} = 100`,
      placeholder: f.madeUp,
      years: YEARS,
      fmt: "index",
      series: [
        { label: city, values: f.homeIndex.place, own: true },
        { label: "The median metro", values: f.homeIndex.median },
      ],
    },
  };

  /* --- amenities --- */
  const gaining = f.premium >= 0;
  const premium: Signal = {
    id: "premium",
    title: "The Premium Over Pay",
    text: `${gaining ? "Gaining" : "Losing"} appeal: the premium of home values over what pay predicts ${
      gaining ? "rose" : "fell"
    } ${Math.abs(f.premium).toFixed(1)}% against its metro, ${span}`,
    tone: premiumTone(f.premium),
    meter: { kind: "bar", value: f.premium, span: 40 },
  };
  /* crime and education: the level against the national, and a trend where
     the test names one */
  const yearly = (key: "crime" | "education", values: (number | null)[]): SignalPart[] => {
    const v = annualVerdict(ANNUAL_RULES[key], values, YEARS);
    if (!v.national) return [];
    return [
      {
        text: v.national === "good" ? "Better than national" : "Worse than national",
        tone: v.national,
        rest: " on average",
      },
      ...(v.trend === "neutral"
        ? []
        : [{ text: v.trend === "good" ? "getting better" : "getting worse", tone: v.trend }]),
    ];
  };
  const crimeParts = yearly("crime", f.crime.place);
  const eduParts = yearly("education", f.edu);
  const air = aqiVerdict(f.aqi.mean);
  const vitalityNames = ["Restaurants", "daily needs", "arts & culture"];
  const vitalityParts: SignalPart[] = f.vitality.map((v, i) => ({
    text: `${vitalityNames[i]} ${v.toFixed(1)}×`,
    tone: vitalityTone(v),
    rest: i === f.vitality.length - 1 ? " what its size predicts" : undefined,
  }));
  const reach = medianTone(f.access.own, f.access.nation);
  const reachMetro = medianTone(f.access.own, f.access.metro);
  const measures: Signal[] = [
    {
      id: "crime",
      focus: "crime",
      title: "Crime",
      parts: crimeParts,
      tone: worst(crimeParts.map((p) => p.tone)),
      chart: {
        kind: "lines",
        title: "Crime Cost, National Level = 100",
        placeholder: f.madeUp,
        years: YEARS,
        fmt: "plain",
        ref: { value: ANNUAL_RULES.crime.reference, label: "National level" },
        series: [
          { label: city, values: f.crime.place, own: true },
          { label: "Its metro", values: f.crime.metro },
        ],
      },
    },
    {
      id: "education",
      focus: "education",
      title: "Education",
      parts: eduParts,
      tone: worst(eduParts.map((p) => p.tone)),
      chart: {
        kind: "lines",
        title: "School Achievement, SDs From the National Average",
        placeholder: f.madeUp,
        years: YEARS,
        fmt: "sd",
        ref: { value: ANNUAL_RULES.education.reference, label: "National average" },
        series: [{ label: city, values: f.edu, own: true }],
      },
    },
    {
      id: "climate",
      focus: "aqi",
      title: "Climate",
      text: `Mean AQI ${Math.round(f.aqi.mean)}, ${air.band}`,
      tone: air.tone,
      meter: { kind: "track", min: 0, max: 150, ref: 50, dots: [{ v: f.aqi.mean }] },
      chart: {
        kind: "lines",
        title: "Air Quality Index, Yearly Mean",
        placeholder: f.madeUp,
        years: YEARS,
        fmt: "plain",
        ref: { value: 50, label: "Good up to 50" },
        series: [{ label: city, values: f.aqi.byYear, own: true }],
      },
    },
    {
      id: "vitality",
      focus: "vitality",
      title: "Urban Vitality",
      parts: vitalityParts,
      sep: ", ",
      tone: worst(vitalityParts.map((p) => p.tone)),
      meter: {
        kind: "track",
        min: 0,
        max: 2.5,
        ref: 1,
        dots: f.vitality.map((v) => ({ v })),
      },
      chart: {
        kind: "bars",
        title: "Establishments, Against What Its Size Predicts",
        placeholder: f.madeUp,
        ref: { value: 1, label: "As its size predicts" },
        rows: f.vitality.map((v, i) => ({
          label: ["Restaurants", "Daily needs", "Arts & culture"][i],
          value: v,
          text: `${v.toFixed(1)}×`,
          own: true,
        })),
      },
    },
    {
      id: "access",
      focus: "access",
      title: "Job Access",
      text: `${
        reach === "good"
          ? "More jobs within 30 minutes than"
          : reach === "bad"
            ? "Fewer jobs within 30 minutes than"
            : "As many jobs within 30 minutes as"
      } the median place; ${
        reachMetro === "good" ? "above" : reachMetro === "bad" ? "below" : "at"
      } the metro's median`,
      tone: reach,
      chart: {
        kind: "bars",
        title: "Jobs Within 30 Minutes",
        placeholder: f.madeUp,
        rows: [
          { label: city, value: f.access.own, text: short(f.access.own), own: true },
          { label: "The median place", value: f.access.nation, text: short(f.access.nation) },
          { label: "Its metro's median place", value: f.access.metro, text: short(f.access.metro) },
        ],
      },
    },
  ];
  /* what the module's second line names: the weak points of a place losing
     appeal, the strong suits of one gaining it */
  const named = measures
    .filter((s) => (gaining ? s.tone === "good" : s.tone === "bad"))
    .map((s) => s.title.toLowerCase())
    .slice(0, 2);
  const detail: Verdict | null = named.length
    ? {
        text: `${gaining ? "Strong suit" : "Potential weak point"}${named.length > 1 ? "s" : ""} in ${listed(named)}`,
        tone: premium.tone,
      }
    : null;

  const verdictsOf = (signals: Signal[]) => {
    const v = tally(signals);
    return v ? [v] : [];
  };

  return [
    {
      id: "shocks",
      side: "demand",
      title: "Shocks",
      icon: "shocks",
      question: `Is demand for the metro's industries, or for ${city} within its metro, growing or shrinking beyond the trend?`,
      asks: `if demand for the metro's industries, or for ${city} within its metro, is growing or shrinking beyond the trend`,
      covers: "[placeholder: what a demand shock is, and the two places the tests look for one]",
      groupLabel: "Read From",
      signals: shocks,
      verdicts: verdictsOf(shocks),
      other: false,
      view: "shocks",
    },
    {
      id: "dynamism",
      side: "demand",
      title: "Dynamism",
      icon: "innovation",
      question:
        "Is the metro renewing its economy: moving into complex work, starting firms and producing ideas?",
      asks: "if the metro is renewing its economy: moving into complex work, starting firms and producing ideas",
      covers: "[placeholder: why an economy that stops renewing itself wants fewer workers]",
      groupLabel: "Read From",
      signals: dynamism,
      verdicts: verdictsOf(dynamism),
      other: false,
      view: "dynamism",
    },
    {
      id: "inputs",
      side: "demand",
      title: "Input Intensity",
      icon: "inputs",
      question: "Does the metro's industry lean on water or electricity, and more so over time?",
      asks: "if the metro's industry leans on water or electricity, and more so over time",
      covers: "[placeholder: when an industry's inputs can hold back the jobs it adds]",
      groupLabel: "Read From",
      signals: [input("water", "Water", f.water), input("electricity", "Electricity", f.power)],
      verdicts: [],
      other: true,
      view: "inputs",
    },
    {
      id: "housing",
      side: "supply",
      title: "Housing",
      icon: "housing",
      question:
        "Are home values rising faster than expected, and how has the metro grown on the ground?",
      asks: "if home values are rising faster than expected, and how the metro has grown on the ground",
      covers: "[placeholder: how the price of a home can keep workers from coming]",
      groupLabel: "Read From",
      signals: [
        prices,
        {
          id: "spatial",
          focus: "spatial",
          title: "Spatial Structure and Density",
          sub: "Where people live, and where the built footprint has spread",
          tone: "neutral",
          chart: {
            kind: "none",
            title: "Where People Live, and Where the Built Footprint Has Spread",
            placeholder: true,
            note: "[placeholder: the test gives no signal yet. a map of density and of the built footprint, to come]",
          },
        },
      ],
      verdicts: prices.tone === "neutral" ? [] : [{ text: prices.text!, tone: prices.tone }],
      other: false,
      view: "housing",
    },
    {
      id: "amenities",
      side: "supply",
      title: "Amenities",
      icon: "amenities",
      question: `Is ${city} less appealing to live in?`,
      asks: `if ${city} is less appealing to live in`,
      covers: "[placeholder: what makes a place appealing apart from its prices, and how that is measured]",
      lead: premium,
      groupLabel: "Individual Measures",
      signals: measures,
      verdicts: [{ text: premium.text!, tone: premium.tone }, ...(detail ? [detail] : [])],
      other: false,
      view: "amenity",
    },
  ];
}

/** a module's readings: the test it opens on, then its list */
const readingsOf = (m: Pick<TreeModule, "lead" | "signals">): Signal[] =>
  m.lead ? [m.lead, ...m.signals] : m.signals;

const BRANCHES: Record<Side, { title: string; sub: string; icon: string }> = {
  demand: { title: "Labor Demand", sub: "how much employers here want workers", icon: "demand" },
  supply: { title: "Labor Supply", sub: "how easy, or appealing, it is to live here", icon: "supply" },
};
export const SIDE_TITLE: Record<Side, string> = {
  demand: BRANCHES.demand.title,
  supply: BRANCHES.supply.title,
};
export const SIDE_ICON: Record<Side, string> = {
  demand: BRANCHES.demand.icon,
  supply: BRANCHES.supply.icon,
};

/** the tree for one city; Boston's where the city has no figures */
export function diagTree(cityShort: string, country = USA): DiagTree {
  const f = (FIGURES[cityShort] ?? FIGURES.Boston)();
  const modules: TreeModule[] = modulesOf(cityShort, f).map((m) => {
    const read = readingsOf(m).filter((s) => s.tone !== "neutral");
    const bad = read.filter((s) => s.tone === "bad").length;
    return { ...m, flagged: bad > 0, score: read.length ? bad / read.length : 0 };
  });
  const root = rootOf(cityShort, country, f);
  return {
    city: cityShort,
    placeholder: isPlaceholderCity(cityShort),
    window: `${DATA_WINDOW.from}–${DATA_WINDOW.to}`,
    root,
    branches: (["demand", "supply"] as Side[]).map((side) => ({
      side,
      ...BRANCHES[side],
      pointed: root.read === side,
      modules: modules.filter((m) => m.side === side),
    })),
    modules,
  };
}

/** the modules in the order they are suggested: the ones a test flags
 *  first, the larger share of flagged tests first, then the side the first
 *  question leans to, then the tree's order; the unflagged after them, and
 *  the other tests last [my reading, to confirm] */
export function suggest(tree: DiagTree): TreeModule[] {
  const order = tree.modules.map((m) => m.id);
  return [...tree.modules].sort(
    (a, b) =>
      Number(a.other) - Number(b.other) ||
      Number(b.flagged) - Number(a.flagged) ||
      b.score - a.score ||
      Number(b.side === tree.root.lean) - Number(a.side === tree.root.lean) ||
      order.indexOf(a.id) - order.indexOf(b.id),
  );
}

/** the modules the guides stop at, in the tree's order: every one not kept
 *  under "Other tests" */
export const guideModules = (tree: DiagTree): TreeModule[] => tree.modules.filter((m) => !m.other);
