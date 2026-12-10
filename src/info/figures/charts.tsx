import { useMemo, useState, type PointerEvent, type ReactNode } from "react";
import { C, Fig, Key, Pick, Read, Seg, T, Title, W, hot, pct, times } from "./kit";
import { titleCase } from "../../components/pages/titleCase";
import { COUNTRIES, EXAMPLES, INDUSTRIES, METRO_SHARES, TRADABILITY } from "./chartData";
import { CITIES, COMPARED } from "./cities";
import { adminPoints, metroPoints, nearest, toolPeers, type Place } from "./data";

/* The "Data Charts" graphics (2026-12-10, the user's call: "make another
   variant that tries to make use of graphics that are less abstract and
   more data driven (etc charts)").

   As the "Data Chart" kind of graphic (chosen on a term's card since later
   that day), every term has a chart of real figures beside its
   illustration: how US metros, cities and industries are
   actually spread for the six terms part one measures, and countries and
   products from the Atlas for the three the tooltip sheet defines. Plain
   chart forms throughout (a histogram, a scatter, a strip, bars), one
   colour for the thing in question and grey for the rest.

   Where the figures are from: ./chartData.ts (a snapshot of the reference
   tool's files and the Atlas's public API), ./cities.ts (the four example
   metros of "Pick A City") and, for the two peers charts, what main's page
   has loaded (./data.ts). The frame under each chart names its source.

   Every chart carries a short title over it, and the words under it are kept
   to a line (the user's call, 2026-12-10: "for data chart, make sure charts
   have at least a small/brief title. any small text below should be very
   concise"): the one thing to take from the chart, or what the pointer is
   on. An axis says only its ends, since the title says what is charted. */

/* ---------- a chart read by pointing ---------- */

/** a drawing that finds the mark nearest the pointer: the whole of it is live, so a dot two pixels wide can be read */
function Plot({ h, label, points, onAt, children }: { h: number; label: string; points: readonly (readonly [number, number])[]; onAt: (i: number) => void; children: ReactNode }) {
  const find = (e: PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) * W) / box.width;
    const y = ((e.clientY - box.top) * h) / box.height;
    let best = -1;
    let gap = Infinity;
    points.forEach(([px, py], i) => {
      const d = (px - x) ** 2 + (py - y) ** 2;
      if (d < gap) {
        gap = d;
        best = i;
      }
    });
    if (best >= 0) onAt(best);
  };
  return (
    <svg className="gf-svg gf-plot" viewBox={`0 0 ${W} ${h}`} width={W} height={h} role="img" aria-label={label} onPointerMove={find} onPointerDown={find}>
      {children}
    </svg>
  );
}
/** a drawing with nothing to point at but its own marks */
function Chart({ h, label, children }: { h: number; label: string; children: ReactNode }) {
  return (
    <svg className="gf-svg" viewBox={`0 0 ${W} ${h}`} width={W} height={h} role="img" aria-label={label}>
      {children}
    </svg>
  );
}
const list = (names: readonly string[]) => (names.length > 1 ? names.slice(0, -1).join(", ") + " and " + names[names.length - 1] : (names[0] ?? ""));
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const ordinal = (n: number) => n + (n % 100 >= 11 && n % 100 <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th"));

/** bars over even steps of a share from 0 to 1, with the ends named under them */
function Steps({ bins, h, color, ends, at, onAt, mark }: { bins: readonly number[]; h: number; color: (i: number) => string; ends: readonly [string, string, string]; at: number | null; onAt: (i: number | null) => void; mark?: number }) {
  const x0 = 4;
  const pw = W - 8;
  const top = 6;
  const ph = h - 28;
  const bw = pw / bins.length;
  const max = Math.max(...bins);
  return (
    <>
      <line x1={x0} x2={x0 + pw} y1={top + ph + 0.5} y2={top + ph + 0.5} stroke={C.edge} />
      {bins.map((v, i) => {
        const bh = max ? (v / max) * ph : 0;
        return (
          <g key={i} {...hot(onAt, i)}>
            <rect x={x0 + i * bw} y={top} width={bw} height={ph} fill="transparent" />
            <rect x={x0 + i * bw + 1} y={top + ph - bh} width={bw - 2} height={bh} rx={2} fill={color(i)} opacity={at == null || at === i ? 1 : 0.55} />
          </g>
        );
      })}
      {mark != null && <line x1={x0 + mark * pw} x2={x0 + mark * pw} y1={top - 4} y2={top + ph + 4} stroke={C.ink} strokeDasharray="3 3" />}
      <T x={x0} y={h - 4} soft>
        {ends[0]}
      </T>
      <T x={x0 + pw / 2} y={h - 4} a="middle" soft>
        {ends[1]}
      </T>
      <T x={x0 + pw} y={h - 4} a="end" soft>
        {ends[2]}
      </T>
    </>
  );
}

/* ---------- Metro area ---------- */

const SHARE_BINS = Array.from({ length: 10 }, (_, i) => METRO_SHARES.filter(([, , s]) => Math.min(9, Math.floor(s * 10)) === i));
/** how much of each US metro its largest city is */
export function MetroShares() {
  const [at, setAt] = useState<number | null>(null);
  const n = METRO_SHARES.length;
  const median = METRO_SHARES[Math.floor(n / 2)][2];
  return (
    <Fig>
      <Title>Share of a Metro’s People in Its Largest City</Title>
      <Chart h={132} label={`${n} US metros counted by the share of their people who live in the metro's largest city; in half of them it is under ${pct(median)}`}>
        <Steps bins={SHARE_BINS.map((b) => b.length)} h={132} color={() => C.teal} ends={["0%", "", "100%"]} at={at} onAt={setAt} mark={median} />
      </Chart>
      <Read>
        {at == null
          ? `Half of the ${n} US metros are under ${pct(median)} (dashed line).`
          : SHARE_BINS[at].length
            ? `${at * 10}–${at * 10 + 10}%: ${SHARE_BINS[at].length} metros, such as ${list(SHARE_BINS[at].slice(-3).map(([m]) => m))}.`
            : `${at * 10}–${at * 10 + 10}%: no metro.`}
      </Read>
    </Fig>
  );
}

/* ---------- Peer metros, and Closest peers ---------- */

const PEERS = 4;
/** every place by size and by pay or home value: point at one and the few most like it light up */
function PlacesScatter({ all, by, noun, rule }: { all: Place[] | null; by: "wage" | "home"; noun: string; rule: string }) {
  const [id, setId] = useState<string | null>(null);
  const x0 = 8;
  const y0 = 8;
  const pw = W - 16;
  const ph = 124;
  const frame = useMemo(() => {
    if (!all) return null;
    const lx = all.map((m) => Math.log(m.pop));
    const ly = all.map((m) => Math.log(m[by]));
    const [xa, xb, ya, yb] = [Math.min(...lx), Math.max(...lx), Math.min(...ly), Math.max(...ly)];
    return lx.map((x, i) => [x0 + ((x - xa) / (xb - xa)) * pw, y0 + (1 - (ly[i] - ya) / (yb - ya)) * ph] as const);
  }, [all, by, pw]);
  const match = useMemo(() => {
    if (!all || !id) return null;
    const ranked = nearest(all, id);
    const own = noun === "metro" ? toolPeers(id) : null;
    if (!ranked) return null;
    return { peers: own ? ranked.filter((r) => own.includes(r.place.id)) : ranked.slice(0, PEERS), own: !!own };
  }, [all, id, noun]);
  if (!all || !frame) return <Read>[the {noun}s’ sizes have not loaded]</Read>;
  const me = id ? all.findIndex((m) => m.id === id) : -1;
  const peers = new Set(match?.peers.map((p) => p.place.id));
  const what = by === "wage" ? "average pay" : "typical home value";
  return (
    <Fig>
      <Title>{noun === "metro" ? "US Metros by Size and Pay" : "US Cities by Size and Home Value"}</Title>
      <Plot h={y0 + ph + 22} label={`Every US ${noun} main's page carries, ${all.length} of them, by its people and its ${what}; pointing at one picks out the ${PEERS} most like it`} points={frame} onAt={(i) => setId(all[i].id)}>
        <path d={`M${x0} ${y0 + ph + 4}H${x0 + pw}`} stroke={C.edge} />
        {all.map((m, i) => (i === me || peers.has(m.id) ? null : <circle key={m.id} cx={frame[i][0]} cy={frame[i][1]} r={all.length > 600 ? 1.4 : 2} fill={C.mark} />))}
        {all.map((m, i) => (peers.has(m.id) ? <circle key={m.id} cx={frame[i][0]} cy={frame[i][1]} r={4.5} fill={C.brown} stroke={C.ground} strokeWidth={1.5} /> : null))}
        {me >= 0 && <circle cx={frame[me][0]} cy={frame[me][1]} r={5.5} fill={C.teal} stroke={C.ground} strokeWidth={1.5} />}
        <T x={x0} y={y0 + ph + 19} soft>
          ← fewer people
        </T>
        <T x={x0 + pw} y={y0 + ph + 19} a="end" soft>
          more →
        </T>
        <T x={x0} y={y0 + 10} soft>
          ↑ higher {by === "wage" ? "pay" : "home value"}
        </T>
      </Plot>
      <Key
        items={[
          [C.teal, "Pointed at"],
          [C.brown, "Most like it"],
          [C.mark, noun === "metro" ? "Other metros" : "Other cities"],
        ]}
      />
      <Read>
        {me < 0 || !match ? (
          `Point at a ${noun} to light the ${PEERS} most like it.`
        ) : (
          <>
            {all[me].name}, {all[me].st}. Most like it: {list(match.peers.map((p) => p.place.name))}. {match.own ? "The tool’s own match." : <span className="ph">{rule}</span>}
          </>
        )}
      </Read>
    </Fig>
  );
}
export const MetrosScatter = () => <PlacesScatter all={metroPoints()} by="wage" noun="metro" rule="[simpler match than the tool’s: to confirm]" />;
export const CitiesScatter = () => <PlacesScatter all={adminPoints()} by="home" noun="city" rule="[simpler match than the tool’s: to confirm]" />;

/* ---------- Specialization ---------- */

const INDUSTRY_MENU = COMPARED.map((name, i) => [String(i), name] as const);
/** one industry in four metros: its share of each metro's jobs, over its share of the nation's */
export function SpecialAcross() {
  const [i, setI] = useState("2");
  const k = +i;
  const rows = CITIES.map((c) => ({ name: c.name, v: c.compare[k] })).sort((a, b) => b.v - a.v);
  const max = Math.max(2, ...rows.map((r) => r.v));
  const x0 = 78;
  const pw = W - x0 - 46;
  const one = x0 + (1 / max) * pw;
  return (
    <Fig>
      <Title>{titleCase(COMPARED[k])} Across Four Metros</Title>
      <Pick label="Industry" value={i} options={INDUSTRY_MENU} onChange={setI} />
      <Chart h={rows.length * 24 + 22} label={`${COMPARED[k]}: ${rows.map((r) => `${times(r.v)} the national share of jobs in ${r.name}`).join(", ")}`}>
        <line x1={one} x2={one} y1={0} y2={rows.length * 24 + 4} stroke={C.ink} strokeDasharray="3 3" />
        {rows.map((r, n) => {
          const w = Math.max(2, (r.v / max) * pw);
          return (
            <g key={r.name}>
              <T x={x0 - 8} y={16 + n * 24} a="end">
                {r.name}
              </T>
              <rect x={x0} y={5 + n * 24} width={w} height={14} rx={3} fill={r.v >= 1.25 ? C.teal : C.mark} />
              <T x={x0 + w + 6} y={16.5 + n * 24} b halo={C.ground}>
                {r.v < 0.1 ? "almost none" : times(r.v)}
              </T>
            </g>
          );
        })}
        <T x={one} y={rows.length * 24 + 18} a={one > W - 90 ? "end" : "start"} soft>
          1×: national share
        </T>
      </Chart>
      <Read>
        {rows[0].v >= 1.25 ? `${times(rows[0].v)} the national share in ${rows[0].name}: a specialization there.` : "Near the national share in all four: a specialization of none."}
      </Read>
    </Fig>
  );
}

/* ---------- Tradability ---------- */

const TIER = [
  ["Traded", C.teal],
  ["Partly traded", C.tealSoft],
  ["Local", C.mark],
] as const;
const tierOf = (i: number) => {
  const v = (i + 0.5) / TRADABILITY.bins.length;
  return v >= TRADABILITY.cuts[1] ? 0 : v < TRADABILITY.cuts[0] ? 2 : 1;
};
/** the nation's jobs by how tradable their industry is, cut into the three tiers */
export function TradabilityJobs() {
  const [at, setAt] = useState<number | null>(null);
  const t = at == null ? null : tierOf(at);
  return (
    <Fig>
      <Title>US Jobs by Tradability</Title>
      <Chart h={132} label={`US jobs by the tradability of their industry: ${TRADABILITY.tiers.map((x, i) => `${pct(x.share)} ${TIER[i][0].toLowerCase()}`).join(", ")}`}>
        <Steps bins={TRADABILITY.bins} h={132} color={(i) => TIER[tierOf(i)][1]} ends={["sold nearby", "", "sold anywhere"]} at={at} onAt={setAt} />
      </Chart>
      <Key items={TIER.map(([name, color], i) => [color, `${name}: ${pct(TRADABILITY.tiers[i].share)}`] as const)} />
      <Read>
        {t == null ? "Most US jobs are in industries that sell where they are." : `${TIER[t][0]}, largest: ${list(TRADABILITY.tiers[t].largest.map(lower))}.`}
      </Read>
    </Fig>
  );
}

/* ---------- Complexity ---------- */

/** every sizeable industry from the least complex to the most, as large as its jobs */
export function IndustryComplexity() {
  const [at, setAt] = useState<number | null>(null);
  const x0 = 10;
  const pw = W - 20;
  const mid = 58;
  const [lo, hi] = [INDUSTRIES[0][1], INDUSTRIES[INDUSTRIES.length - 1][1]];
  const most = Math.max(...INDUSTRIES.map((r) => r[2]));
  const marks = useMemo(() => INDUSTRIES.map(([, pci, jobs], i) => [x0 + ((pci - lo) / (hi - lo)) * pw, mid + ((((i + 1) * 2654435761) % 1000) / 1000 - 0.5) * 78, 1.6 + Math.sqrt(jobs / most) * 9] as const), [lo, hi, most, pw]);
  const n = INDUSTRIES.length;
  return (
    <Fig>
      <Title>US Industries by Complexity</Title>
      <Plot h={128} label={`${n} industries from the least complex to the most, each as large as its jobs nationally; the most complex are ${list(INDUSTRIES.slice(-3).map((r) => r[0]))}`} points={marks.map(([x, y]) => [x, y] as const)} onAt={setAt}>
        <line x1={x0} x2={x0 + pw} y1={106.5} y2={106.5} stroke={C.edge} />
        {marks.map(([x, y, r], i) => (i === at ? null : <circle key={i} cx={x} cy={y} r={r} fill={C.tealSoft} opacity={0.75} />))}
        {at != null && <circle cx={marks[at][0]} cy={marks[at][1]} r={marks[at][2] + 1} fill={C.teal} stroke={C.ground} strokeWidth={1.5} />}
        <T x={x0} y={123} soft>
          ← less complex
        </T>
        <T x={x0 + pw} y={123} a="end" soft>
          more complex →
        </T>
      </Plot>
      <Read>
        {at == null ? "Each dot is an industry, sized by its jobs. Point at one." : `${INDUSTRIES[at][0]}: more complex than ${pct(at / (n - 1))} of industries.`}
      </Read>
    </Fig>
  );
}

/* ---------- RCA, and Feasibility: a small list of example countries ---------- */

const COUNTRY_SEG = EXAMPLES.map((e, i) => [String(i), e.name] as const);
/** a country's exported products counted by RCA: the line at 1 is its fair share */
export function RcaProducts() {
  const [i, setI] = useState("1");
  const [at, setAt] = useState<number | null>(null);
  const e = EXAMPLES[+i];
  const x0 = 4;
  const pw = W - 8;
  const top = 6;
  const ph = 100;
  const bw = pw / e.bins.length;
  const max = Math.max(...e.bins);
  const half = e.bins.length / 2;
  const edge = (k: number) => (k === half ? "1" : k < half ? `1/${2 ** (half - k)}` : `${2 ** (k - half)}`);
  return (
    <Fig>
      <Title>{e.name}’s Exports by RCA</Title>
      <Seg label="Country" value={i} options={COUNTRY_SEG} onChange={setI} />
      <Chart h={132} label={`${e.name}: the ${e.sold} products it exports, counted by RCA; ${e.above} are at 1 or more, its fair share`}>
        <rect x={x0 + half * bw} y={top - 4} width={pw - half * bw} height={ph + 4} rx={3} fill={C.tint} />
        <line x1={x0} x2={x0 + pw} y1={top + ph + 0.5} y2={top + ph + 0.5} stroke={C.edge} />
        {e.bins.map((v, k) => {
          const bh = max ? (v / max) * ph : 0;
          return (
            <g key={k} {...hot(setAt, k)}>
              <rect x={x0 + k * bw} y={top} width={bw} height={ph} fill="transparent" />
              <rect x={x0 + k * bw + 1} y={top + ph - bh} width={bw - 2} height={bh} rx={2} fill={k >= half ? C.teal : C.mark} opacity={at == null || at === k ? 1 : 0.55} />
            </g>
          );
        })}
        <line x1={x0 + half * bw} x2={x0 + half * bw} y1={top - 4} y2={top + ph + 4} stroke={C.ink} />
        <T x={x0} y={128} soft>
          ← less
        </T>
        <T x={x0 + half * bw} y={128} a="middle" b halo={C.ground}>
          1
        </T>
        <T x={x0 + pw} y={128} a="end" soft>
          RCA →
        </T>
      </Chart>
      <Read>
        {at == null ? `RCA of 1 or more on ${e.above} of ${e.sold.toLocaleString("en-US")} exported products.` : `RCA ${edge(at)} to ${edge(at + 1)}: ${e.bins[at]} products.`}
      </Read>
    </Fig>
  );
}

/** the products a country does not yet export competitively, by how much of what each takes is in place */
export function FeasibleProducts() {
  const [i, setI] = useState("1");
  const e = EXAMPLES[+i];
  const x0 = 26;
  const y0 = 6;
  const pw = W - x0 - 8;
  const ph = 112;
  const marks = useMemo(() => {
    const xs: number[] = [];
    const ys: number[] = [];
    for (let k = 0; k < e.open.length; k += 2) {
      xs.push(e.open[k]);
      ys.push(e.open[k + 1]);
    }
    const [xa, xb, ya, yb] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return xs.map((x, k) => [x0 + ((x - xa) / (xb - xa)) * pw, y0 + (1 - (ys[k] - ya) / (yb - ya)) * ph, x >= xa + (xb - xa) * 0.66] as const);
  }, [e, pw]);
  return (
    <Fig>
      <Title>Products {e.name} Could Add, by Feasibility</Title>
      <Seg label="Country" value={i} options={COUNTRY_SEG} onChange={setI} />
      <Chart h={y0 + ph + 22} label={`${e.name}: the ${marks.length} products it does not yet export competitively, by feasibility and by complexity; the most feasible are ${list(e.nearest)}`}>
        <rect x={x0 + pw * 0.66} y={y0} width={pw * 0.34} height={ph} rx={4} fill={C.tint} />
        <path d={`M${x0} ${y0}V${y0 + ph}`} stroke={C.edge} />
        <path d={`M${x0} ${y0 + ph}H${x0 + pw}`} stroke={C.ink} strokeWidth={2} />
        {marks.map(([x, y, near], k) => (
          <circle key={k} cx={x} cy={y} r={1.6} fill={near ? C.teal : C.mark} />
        ))}
        <text transform={`translate(13 ${y0 + ph / 2}) rotate(-90)`} textAnchor="middle" fill={C.soft}>
          complexity →
        </text>
        <T x={x0 + pw} y={y0 + ph + 17} a="end" b>
          feasibility →
        </T>
      </Chart>
      <Read>Most feasible: {list(e.nearest.map(lower))}.</Read>
    </Fig>
  );
}

/* ---------- Complexity Outlook Index ---------- */

/** every country by its complexity today and its outlook */
export function OutlookCountries() {
  const [at, setAt] = useState<number | null>(null);
  const x0 = 26;
  const y0 = 6;
  const pw = W - x0 - 8;
  const ph = 118;
  const marks = useMemo(() => {
    const xs = COUNTRIES.map((c) => c[1]);
    const ys = COUNTRIES.map((c) => c[2]);
    const [xa, xb, ya, yb] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    return COUNTRIES.map((c) => [x0 + ((c[1] - xa) / (xb - xa)) * pw, y0 + (1 - (c[2] - ya) / (yb - ya)) * ph] as const);
  }, [pw]);
  const n = COUNTRIES.length;
  return (
    <Fig>
      <Title>Countries by Complexity and Outlook</Title>
      <Plot h={y0 + ph + 22} label={`${n} countries by Economic Complexity Index and by Complexity Outlook Index; the highest outlook: ${list(COUNTRIES.slice(0, 3).map((c) => c[0]))}`} points={marks} onAt={setAt}>
        <path d={`M${x0} ${y0}V${y0 + ph}`} stroke={C.ink} strokeWidth={2} />
        <path d={`M${x0} ${y0 + ph}H${x0 + pw}`} stroke={C.edge} />
        {marks.map(([x, y], i) => (i === at ? null : <circle key={i} cx={x} cy={y} r={2.6} fill={i < 10 ? C.teal : C.tealSoft} />))}
        {at != null && <circle cx={marks[at][0]} cy={marks[at][1]} r={5.5} fill={C.orange} stroke={C.ground} strokeWidth={1.5} />}
        <text transform={`translate(13 ${y0 + ph / 2}) rotate(-90)`} textAnchor="middle" fill={C.ink} fontWeight={600}>
          outlook →
        </text>
        <T x={x0 + pw} y={y0 + ph + 17} a="end" soft>
          complexity today →
        </T>
      </Plot>
      <Key
        items={[
          [C.teal, "Ten highest outlooks"],
          [C.tealSoft, "Other countries"],
        ]}
      />
      <Read>
        {at == null ? `Highest outlook: ${list(COUNTRIES.slice(0, 3).map((c) => c[0]))}.` : `${COUNTRIES[at][0]}: ${ordinal(at + 1)} of ${n} by outlook.`}
      </Read>
    </Fig>
  );
}
