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
 *  The tree walks the tests the team's script names (2026-12-17). The
 *  reference also keeps "Input intensity" under "Other tests" and opens
 *  Amenities on the premium of home values over pay; neither is one of the
 *  script's tests, so neither is here (both are last in 19ccdd8, with the
 *  two tellings that showed them).
 *
 *  My readings, to confirm with the team: the chart each test is given
 *  (`chart`: a small form of what the module tool draws for it, not the
 *  tool's own chart). */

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
  priceTone,
  rankTone,
  shareTone,
  vitalityTone,
  worst,
  type Tone,
} from "./diagSignals";
import { driverData } from "./driverData";
import { DATA_WINDOW, METRO_MEDIAN_ZHVI, placeCost } from "./metros";
import { isPlaceholderCity } from "./placeholderCities";

export type { Tone };
export type Side = "demand" | "supply";
export type ModuleId = "shocks" | "dynamism" | "housing" | "amenities";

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
  chart?: TestChart;
  children?: Signal[];
}

export interface TreeModule {
  id: ModuleId;
  side: Side;
  title: string;
  /** its glyph (treeIcons.tsx) */
  icon: string;
  /** the question the module asks, as a clause: "which asks if …" */
  asks: string;
  signals: Signal[];
  /** the module tool's name for it (its `view`) */
  view: string;
}

export interface TreeRoot {
  question: string;
  view: string;
}

export interface TreeBranch {
  side: Side;
  title: string;
  sub: string;
  icon: string;
  modules: TreeModule[];
}

export interface DiagTree {
  city: string;
  /** made-up figures */
  placeholder: boolean;
  root: TreeRoot;
  branches: TreeBranch[];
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
  /** home values against the peers' average (1 = level), and their growth
   *  against what the starting level predicts, pts a year */
  home: { level: number; gap: number };
  /** home values by year, the first year = 100: the place, the median metro */
  homeIndex: { place: number[]; median: number[] };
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
    home: { level: 1.29, gap: -1.6 },
    homeIndex:
      base && base.place
        ? {
            place: cost.map((r) => (100 * (r.place ?? base.place!)) / base.place!),
            median: cost.map((r) => (100 * r.median) / base.median),
          }
        : { place: grown(4.9), median: grown(METRO_MEDIAN_ZHVI) },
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
    place: { rate: 2.1, rest: 1.8, edge: 8400 },
    metro: { national: 162000, mix: 21400, local: 39800 },
    eci: { from: 41, to: 33, of: 387 },
    firms: { metro: 1.12, nation: 0.87 },
    pubs: [0.62, 0.71],
    patents: [0.8, 0.74],
    home: { level: 1.12, gap: 2.1 },
    homeIndex: homeOf("City A"),
    crime: { place: run(88, 84, 3), metro: run(92, 90, 2) },
    edu: run(0.12, 0.15, 0.01),
    aqi: { mean: 61, byYear: run(63, 59, 2) },
    vitality: [1.6, 1.2, 1.4],
    access: { own: 410000, nation: 344000, metro: 380000 },
  }),
  /* City B, a Sponge: people come, pay lags; housing and renewal flag */
  "City B": () => ({
    madeUp: true,
    place: { rate: 1.6, rest: 1.9, edge: -3150 },
    metro: { national: 118000, mix: -6200, local: 25100 },
    eci: { from: 152, to: 171, of: 387 },
    firms: { metro: 0.95, nation: 0.87 },
    pubs: [0.21, 0.19],
    patents: [0.12, 0.1],
    home: { level: 0.94, gap: 1.2 },
    homeIndex: homeOf("City B"),
    crime: { place: run(104, 128, 3), metro: run(98, 106, 2) },
    edu: run(0.05, 0.06, 0.01),
    aqi: { mean: 39, byYear: run(41, 37, 1.5) },
    vitality: [0.8, 1.0, 0.7],
    access: { own: 210000, nation: 344000, metro: 260000 },
  }),
  /* City C, a Leak: every demand test flags */
  "City C": () => ({
    madeUp: true,
    place: { rate: -0.3, rest: 0.4, edge: -12480 },
    metro: { national: 71000, mix: -18900, local: -27400 },
    eci: { from: 203, to: 221, of: 387 },
    firms: { metro: 0.31, nation: 0.87 },
    pubs: [0.34, 0.3],
    patents: [0.28, 0.29],
    home: { level: 0.78, gap: -0.9 },
    homeIndex: homeOf("City C"),
    crime: { place: run(131, 126, 4), metro: run(108, 104, 2) },
    edu: run(-0.21, -0.33, 0.01),
    aqi: { mean: 44, byYear: run(46, 42, 1.5) },
    vitality: [0.9, 1.1, 0.6],
    access: { own: 180000, nation: 344000, metro: 150000 },
  }),
};

/* ---------- the lines, in the reference's own forms ---------- */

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

/** the first question, the reference's words, and its page in the tool */
const ROOT: TreeRoot = {
  question: "Is growth constrained by labor demand or labor supply?",
  view: "quadrants",
};

function modulesOf(city: string, f: Figures): TreeModule[] {
  const span = `${T0}–${T1}`;

  /* --- shocks --- */
  const metroEdge = f.metro.mix + f.metro.local;
  const shocks: Signal[] = [
    {
      id: "place",
      focus: "place",
      title: "The Place Against Its Metro",
      text: `${jobs(f.place.edge)} against its metro's rates, ${span}`,
      tone: edgeTone(f.place.edge),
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

  return [
    {
      id: "shocks",
      side: "demand",
      title: "Shocks",
      icon: "shocks",
      asks: `if demand for the metro's industries, or for ${city} within its metro, is growing or shrinking beyond the trend`,
      signals: shocks,
      view: "shocks",
    },
    {
      id: "dynamism",
      side: "demand",
      title: "Dynamism",
      icon: "innovation",
      asks: "if the metro is renewing its economy: moving into complex work, starting firms and producing ideas",
      signals: dynamism,
      view: "dynamism",
    },
    {
      id: "housing",
      side: "supply",
      title: "Housing",
      icon: "housing",
      asks: "if home values are rising faster than expected, and how the metro has grown on the ground",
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
      view: "housing",
    },
    {
      id: "amenities",
      side: "supply",
      title: "Amenities",
      icon: "amenities",
      asks: `if ${city} is less appealing to live in`,
      signals: measures,
      view: "amenity",
    },
  ];
}

const BRANCHES: Record<Side, { title: string; sub: string; icon: string }> = {
  demand: { title: "Labor Demand", sub: "how much employers here want workers", icon: "demand" },
  supply: { title: "Labor Supply", sub: "how easy, or appealing, it is to live here", icon: "supply" },
};

/** the tree for one city; Boston's where the city has no figures */
export function diagTree(cityShort: string): DiagTree {
  const f = (FIGURES[cityShort] ?? FIGURES.Boston)();
  const modules = modulesOf(cityShort, f);
  return {
    city: cityShort,
    placeholder: isPlaceholderCity(cityShort),
    root: ROOT,
    branches: (["demand", "supply"] as Side[]).map((side) => ({
      side,
      ...BRANCHES[side],
      modules: modules.filter((m) => m.side === side),
    })),
  };
}
