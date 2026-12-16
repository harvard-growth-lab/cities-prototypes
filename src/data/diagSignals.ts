/* ---------- when a test reads as a constraint: cities-tool's own rules ----------
 *  The signal thresholds of the reference tool, ported so a flag on this
 *  section's tree means what the same reading means there. Read from
 *  ~/Desktop/cities-tool at origin/main 1516384 (2026-12-15):
 *
 *    src/components/story/DiagnosisHub.tsx   which way each leaf's reading falls
 *    src/lib/demandSignals.ts                firm creation, shares of patents and publications
 *    src/lib/amenityVerdicts.ts              crime and education (level and trend), air quality,
 *                                            job access, urban vitality
 *    src/components/charts/AmenityVerdicts.tsx, JobAccess.tsx
 *
 *  The constants and the trend fit are copied, not re-derived: keep them in
 *  step with those files. What is NOT here is the tool's data: this repo
 *  feeds the rules the series it already holds for Boston and made-up
 *  figures elsewhere (src/data/diagTree.ts).
 *
 *  A reading falls one of three ways, and the tree flags it so:
 *    bad      red    the test reads as a possible constraint
 *    good     green  it does not
 *    neutral  gray   no clear signal either way, or no reading */

export type Tone = "bad" | "good" | "neutral";

/** the worst of several readings: a constraint if any part reads as one */
export const worst = (tones: Tone[]): Tone =>
  tones.includes("bad") ? "bad" : tones.includes("good") ? "good" : "neutral";

/* ---------- labor demand ---------- */

/** shocks, both tests: the jobs the place's (or the metro's) own industry
 *  mix and performance add beyond the trend it is measured against (the
 *  metro's rates for the place, the national rate for the metro). Fewer
 *  jobs than the trend reads as a constraint; zero or more does not. */
export const edgeTone = (jobs: number): Tone => (jobs < 0 ? "bad" : "good");

/** complexity: the metro's rank at either end of the window. Up the
 *  ranking is good, down it a constraint, unchanged neither. */
export const rankTone = (from: number, to: number): Tone =>
  to < from ? "good" : to > from ? "bad" : "neutral";

/** firm creation: firm entry net of exit per 100 firms, against the
 *  country's over the same years. Below the national rate is a constraint;
 *  at or above it is not (there is no middle). */
export const firmTone = (net: number, nationalNet: number): Tone =>
  net < nationalNet ? "bad" : "good";

/** innovation: the metro's share of all metros' patents (or publications)
 *  in the first and last year of the window. A smaller share at the end is
 *  a constraint. Innovation itself is the worst of its two. */
export const shareTone = (s0: number, s1: number): Tone => (s1 < s0 ? "bad" : "good");

/* ---------- labor supply: housing ---------- */

/** home values count as level with the peers' average within 5% of it */
export const PRICE_LEVEL_FLAT = 0.05;
/** growth counts as "about as fast as the starting level predicts" within a
 *  quarter of a point a year */
export const PRICE_GAP_FLAT = 0.25;

/** prices and supply: growth in home values against what their starting
 *  level predicts, in points a year. Faster than predicted is a constraint,
 *  slower is not, and within the flat band it is neither. */
export const priceTone = (gap: number): Tone =>
  Math.abs(gap) < PRICE_GAP_FLAT ? "neutral" : gap > 0 ? "bad" : "good";

/* ---------- labor supply: amenities ---------- */

export const TREND_T = 2.0;
export const TREND_MIN_YEARS = 6;
const TREND_RHO_CAP = 0.95;

interface TrendFit {
  n: number;
  slope?: number;
  t?: number;
  /** the fitted change across the years with data */
  span?: number;
}

/** OLS on year with an AR(1)-corrected standard error. The correction is
 *  floored at 1: it may widen an interval, never narrow one. */
function trendFit(values: (number | null)[], years: number[]): TrendFit {
  const pairs = years
    .map((y, i) => [y, values[i]] as const)
    .filter((p): p is readonly [number, number] => p[1] != null);
  const n = pairs.length;
  if (n < TREND_MIN_YEARS) return { n };
  const xs = pairs.map(([y]) => y);
  const ys = pairs.map(([, v]) => v);
  const xbar = xs.reduce((s, x) => s + x, 0) / n;
  const ybar = ys.reduce((s, y) => s + y, 0) / n;
  const sxx = xs.reduce((s, x) => s + (x - xbar) ** 2, 0);
  if (sxx <= 0) return { n };
  const slope = xs.reduce((s, x, i) => s + (x - xbar) * (ys[i] - ybar), 0) / sxx;
  const intercept = ybar - slope * xbar;
  const resid = xs.map((x, i) => ys[i] - (intercept + slope * x));
  const rss = resid.reduce((s, r) => s + r * r, 0);
  const dof = n - 2;
  if (rss <= 0 || dof < 1) return { n };
  const seOls = Math.sqrt(rss / dof / sxx);
  let rho = 0;
  for (let i = 1; i < n; i++) rho += resid[i] * resid[i - 1];
  rho = Math.max(-TREND_RHO_CAP, Math.min(TREND_RHO_CAP, rho / rss));
  const se = seOls * Math.max(1, Math.sqrt((1 + rho) / (1 - rho)));
  return { n, slope, t: slope / se, span: slope * (xs[n - 1] - xs[0]) };
}

/** the two yearly measures the tool gives verdicts for */
export interface AnnualRule {
  /** the national level on the measure's own scale */
  reference: number;
  better: "high" | "low";
  /** the smallest fitted change across the window that counts as a trend */
  floor: number;
}

export const ANNUAL_RULES: Record<"crime" | "education", AnnualRule> = {
  /* crime cost as a % of the national figure: 100 is national, lower is safer */
  crime: { reference: 100, better: "low", floor: 15 },
  /* school achievement in SDs from the national average: 0 is national */
  education: { reference: 0, better: "high", floor: 0.1 },
};

export interface AnnualVerdict {
  mean: number | null;
  /** historically better or worse than the national level: the mean of the
   *  yearly values, every year with data weighted equally. A tie reads
   *  better for education and worse for crime. */
  national: Tone | null;
  /** a trend is named only when |t| > 2 AND the fitted change across the
   *  years clears the measure's floor, with at least six years of data.
   *  Otherwise none is named: the evidence is too thin, not the series flat. */
  trend: Tone;
}

export function annualVerdict(
  rule: AnnualRule,
  values: (number | null)[],
  years: number[],
): AnnualVerdict {
  const own = values.filter((v): v is number => v != null);
  const mean = own.length ? own.reduce((s, x) => s + x, 0) / own.length : null;
  const side = (a: number, b: number): Tone =>
    (rule.better === "high" ? a >= b : a < b) ? "good" : "bad";
  const fit = trendFit(values, years);
  const passes =
    fit.slope != null && Math.abs(fit.t!) > TREND_T && Math.abs(fit.span!) >= rule.floor;
  const direction = passes ? Math.sign(fit.slope!) : 0;
  const trendGood = rule.better === "high" ? direction > 0 : direction < 0;
  return {
    mean,
    national: mean == null ? null : side(mean, rule.reference),
    trend: direction === 0 ? "neutral" : trendGood ? "good" : "bad",
  };
}

/** EPA's AQI categories. The verdict reads the mean of the place's values
 *  over the window on this scale: Good is good, Moderate neither, anything
 *  beyond it a constraint. */
export const AQI_BANDS = [
  { max: 50, name: "Good" },
  { max: 100, name: "Moderate" },
  { max: 150, name: "Unhealthy for sensitive groups" },
  { max: 200, name: "Unhealthy" },
  { max: 300, name: "Very unhealthy" },
  { max: Infinity, name: "Hazardous" },
] as const;

export function aqiVerdict(mean: number): { band: string; tone: Tone } {
  const b = AQI_BANDS.findIndex((x) => mean <= x.max);
  return { band: AQI_BANDS[b].name, tone: b === 0 ? "good" : b === 1 ? "neutral" : "bad" };
}

/** urban vitality: a kind of establishment counted against what places of
 *  the same population carry. Read on the figure as it is shown, to one
 *  decimal: above 1.0× is good, below it a constraint, 1.0× neither. */
export function vitalityTone(ratio: number): Tone {
  const shown = ratio.toFixed(1);
  return shown === "1.0" ? "neutral" : ratio > 1 ? "good" : "bad";
}

/** job access: jobs within 30 minutes against the median place. More is
 *  good, fewer a constraint, the same neither. */
export const medianTone = (own: number, median: number): Tone =>
  own > median ? "good" : own < median ? "bad" : "neutral";

/** the premium of home values over what pay predicts, against the place's
 *  metro: gaining appeal where it rose (or held), losing it where it fell */
export const premiumTone = (change: number): Tone => (change >= 0 ? "good" : "bad");
