import type { TestChart, Tone } from "../../data/diagTree";

/* ---------- a test's chart, under its step's words (Dec 2026) ----------
   Guided Tests: each test's step carries a small form of what the module
   tool draws for that test: bars, a waterfall, a rank, slopes, yearly
   lines. Drawn on the text column's own width (368 inside its card), so the
   words in it are the size they are set at. The city, or its metro, is the
   teal; what it is set against is grey; a level it is read against is a
   dashed line with its name. A reading's colour is the tree's: red where
   it is a constraint, green where it is not (open-diagnosis.css). */

const TONE_COLOR: Record<Tone, string> = {
  bad: "#a93a17",
  good: "#1f5a23",
  neutral: "#526066",
};

const CW = 368;
const OWN = "#255862";
const OTHER = "#aab3b7";

type Chart<K extends TestChart["kind"]> = Extract<TestChart, { kind: K }>;

function BarsChart({ c }: { c: Chart<"bars"> }) {
  const ROW = 40;
  const TOP = c.ref ? 20 : 2;
  const H = TOP + c.rows.length * ROW;
  const vals = [...c.rows.map((r) => r.value), ...(c.ref ? [c.ref.value] : [])];
  const lo = Math.min(0, ...vals);
  const hi = Math.max(0, ...vals);
  const L = 2;
  const R = CW - 62;
  const x = (v: number) => L + ((v - lo) / (hi - lo || 1)) * (R - L);
  return (
    <svg className="tc-svg" viewBox={`0 0 ${CW} ${H}`} role="img" aria-label={c.title}>
      {c.rows.map((r, i) => {
        const y = TOP + i * ROW;
        const a = Math.min(x(0), x(r.value));
        const b = Math.max(x(0), x(r.value));
        return (
          <g key={r.label}>
            <text className="tc-lab" x={L} y={y + 12}>
              {r.label}
            </text>
            <rect x={a} y={y + 18} width={Math.max(2, b - a)} height={13} rx={2} fill={r.own ? OWN : OTHER} />
            <text className="tc-val" x={b + 6} y={y + 29}>
              {r.text}
            </text>
          </g>
        );
      })}
      {lo < 0 && <line className="tc-axis" x1={x(0)} x2={x(0)} y1={TOP + 14} y2={H} />}
      {c.ref && (
        <>
          <line className="tc-ref" x1={x(c.ref.value)} x2={x(c.ref.value)} y1={14} y2={H} />
          <text className="tc-lab" x={x(c.ref.value)} y={10} textAnchor="middle">
            {c.ref.label}
          </text>
        </>
      )}
    </svg>
  );
}

function WaterfallChart({ c }: { c: Chart<"waterfall"> }) {
  const ROW = 38;
  const H = c.rows.length * ROW + 2;
  /* where each bar runs: the trend and the total from zero, a step of the
     unit's own from where the last one ended */
  let at = 0;
  const spans = c.rows.map((r) => {
    if (r.role === "own") {
      const from = at;
      at += r.value;
      return [from, at] as const;
    }
    if (r.role === "trend") at = r.value;
    return [0, r.value] as const;
  });
  const pts = spans.flat();
  const lo = Math.min(0, ...pts);
  const hi = Math.max(0, ...pts);
  const L = 2;
  const R = CW - 62;
  const x = (v: number) => L + ((v - lo) / (hi - lo || 1)) * (R - L);
  return (
    <svg className="tc-svg" viewBox={`0 0 ${CW} ${H}`} role="img" aria-label={c.title}>
      {c.rows.map((r, i) => {
        const y = i * ROW;
        const [from, to] = spans[i];
        const a = Math.min(x(from), x(to));
        const b = Math.max(x(from), x(to));
        const fill =
          r.role === "own" ? TONE_COLOR[r.value < 0 ? "bad" : "good"] : r.role === "total" ? OWN : OTHER;
        return (
          <g key={r.label}>
            <text className="tc-lab" x={L} y={y + 12}>
              {r.label}
            </text>
            <rect x={a} y={y + 18} width={Math.max(2, b - a)} height={13} rx={2} fill={fill} />
            <text className="tc-val" x={b + 6} y={y + 29}>
              {r.text}
            </text>
            {/* where this bar ends, the next one starts */}
            {r.role !== "total" && i < c.rows.length - 2 && (
              <line className="tc-ref" x1={x(to)} x2={x(to)} y1={y + 31} y2={y + ROW + 18} />
            )}
          </g>
        );
      })}
      <line className="tc-axis" x1={x(0)} x2={x(0)} y1={14} y2={H} />
    </svg>
  );
}

const nth = (n: number) => {
  const tens = n % 100;
  return `${n}${tens >= 11 && tens <= 13 ? "th" : (["th", "st", "nd", "rd"][n % 10] ?? "th")}`;
};

/** a rank on two strips: among every metro, then close up, where a move of
 *  a place or two can be seen. First is at the right on both. */
function RankChart({ c }: { c: Chart<"rank"> }) {
  const H = 136;
  const L = 8;
  const R = CW - 8;
  const near = Math.max(1, Math.min(c.from.rank, c.to.rank) - 4);
  const far = Math.min(c.of, Math.max(near + 9, Math.max(c.from.rank, c.to.rank) + 4));
  const strip = (y: number, last: number, first: number, ticks: boolean) => {
    const x = (rank: number) => L + (1 - (rank - first) / (last - first || 1)) * (R - L);
    return (
      <g>
        <line className="tc-axis" x1={L} x2={R} y1={y} y2={y} />
        {ticks &&
          Array.from({ length: last - first + 1 }, (_, i) => first + i).map((r) => (
            <line key={r} className="tc-axis" x1={x(r)} x2={x(r)} y1={y - 3} y2={y + 3} />
          ))}
        <text className="tc-lab" x={L} y={y + 19}>
          {nth(last)}
        </text>
        <text className="tc-lab" x={R} y={y + 19} textAnchor="end">
          {nth(first)}
        </text>
        <line x1={x(c.from.rank)} x2={x(c.to.rank)} y1={y} y2={y} stroke={OWN} strokeWidth={2} />
        <circle cx={x(c.from.rank)} cy={y} r={5} fill="#fff" stroke={OWN} strokeWidth={2} />
        <circle cx={x(c.to.rank)} cy={y} r={6} fill={OWN} stroke="#fff" strokeWidth={1.5} />
      </g>
    );
  };
  return (
    <svg className="tc-svg" viewBox={`0 0 ${CW} ${H}`} role="img" aria-label={c.title}>
      <circle cx={L + 5} cy={8} r={5} fill="#fff" stroke={OWN} strokeWidth={2} />
      <text className="tc-val" x={L + 16} y={12}>
        {c.from.year}: {nth(c.from.rank)}
      </text>
      <circle cx={L + 126} cy={8} r={6} fill={OWN} />
      <text className="tc-val" x={L + 138} y={12}>
        {c.to.year}: {nth(c.to.rank)}
      </text>
      <text className="tc-lab" x={L} y={40}>
        Every metro
      </text>
      {strip(54, c.of, 1, false)}
      <text className="tc-lab" x={L} y={96}>
        Close up
      </text>
      {strip(110, far, near, true)}
    </svg>
  );
}

function SlopesChart({ c }: { c: Chart<"slopes"> }) {
  const H = 150;
  const T = 44;
  const B = 118;
  const top = Math.max(...c.series.flatMap((s) => [s.from, s.to])) * 1.2;
  const y = (v: number) => B - (v / top) * (B - T);
  const pw = CW / c.series.length;
  return (
    <svg className="tc-svg" viewBox={`0 0 ${CW} ${H}`} role="img" aria-label={c.title}>
      {c.series.map((s, i) => {
        const x0 = i * pw + 34;
        const x1 = (i + 1) * pw - 34;
        const color = TONE_COLOR[s.tone];
        return (
          <g key={s.label}>
            <text className="tc-val" x={i * pw + pw / 2} y={12} textAnchor="middle">
              {s.label}
            </text>
            <line className="tc-axis" x1={i * pw + 10} x2={(i + 1) * pw - 10} y1={B} y2={B} />
            <line x1={x0} x2={x1} y1={y(s.from)} y2={y(s.to)} stroke={color} strokeWidth={2.5} />
            <circle cx={x0} cy={y(s.from)} r={4.5} fill="#fff" stroke={color} strokeWidth={2} />
            <circle cx={x1} cy={y(s.to)} r={5.5} fill={color} />
            <text className="tc-val" x={x0} y={y(s.from) - 10} textAnchor="middle">
              {s.from.toFixed(2)}%
            </text>
            <text className="tc-val" x={x1} y={y(s.to) - 11} textAnchor="middle" style={{ fill: color }}>
              {s.to.toFixed(2)}%
            </text>
            <text className="tc-lab" x={x0} y={B + 17} textAnchor="middle">
              {c.years[0]}
            </text>
            <text className="tc-lab" x={x1} y={B + 17} textAnchor="middle">
              {c.years[1]}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function LinesChart({ c }: { c: Chart<"lines"> }) {
  const H = 176;
  const L = 42;
  const R = CW - 10;
  const T = 34;
  const B = 146;
  const all = [
    ...c.series.flatMap((s) => s.values.filter((v): v is number => v != null)),
    ...(c.ref ? [c.ref.value] : []),
  ];
  const min = Math.min(...all);
  const max = Math.max(...all);
  const pad = (max - min || 1) * 0.12;
  const lo = min - pad;
  const hi = max + pad;
  const n = c.years.length;
  const x = (i: number) => L + (i / (n - 1)) * (R - L);
  const y = (v: number) => B - ((v - lo) / (hi - lo)) * (B - T);
  const say = (v: number) =>
    c.fmt === "sd" ? `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v).toFixed(2)}` : `${Math.round(v)}`;
  /* a line breaks where a year has no value */
  const path = (values: (number | null)[]) =>
    values
      .map((v, i) => (v == null ? "" : `${i === 0 || values[i - 1] == null ? "M" : "L"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`))
      .join(" ");
  const last = (values: (number | null)[]) => {
    for (let i = values.length - 1; i >= 0; i--) if (values[i] != null) return i;
    return -1;
  };
  let legendX = L;
  return (
    <svg className="tc-svg" viewBox={`0 0 ${CW} ${H}`} role="img" aria-label={c.title}>
      {c.series.map((s) => {
        const at = legendX;
        legendX += 30 + s.label.length * 6.6;
        return (
          <g key={s.label}>
            <line x1={at} x2={at + 16} y1={9} y2={9} stroke={s.own ? OWN : OTHER} strokeWidth={s.own ? 2.5 : 2} />
            <text className={s.own ? "tc-val" : "tc-lab"} x={at + 21} y={13}>
              {s.label}
            </text>
          </g>
        );
      })}
      {[min, max].map((v) => (
        <g key={v}>
          <line className="tc-grid" x1={L} x2={R} y1={y(v)} y2={y(v)} />
          <text className="tc-lab" x={L - 6} y={y(v) + 4} textAnchor="end">
            {say(v)}
          </text>
        </g>
      ))}
      {[...c.series].reverse().map((s) => {
        const e = last(s.values);
        return (
          <g key={s.label}>
            <path d={path(s.values)} fill="none" stroke={s.own ? OWN : OTHER} strokeWidth={s.own ? 2.5 : 2} strokeLinejoin="round" strokeLinecap="round" />
            {e >= 0 && s.own && <circle cx={x(e)} cy={y(s.values[e]!)} r={4.5} fill={OWN} stroke="#fff" strokeWidth={1.5} />}
          </g>
        );
      })}
      {c.ref && (
        <>
          <line className="tc-ref" x1={L} x2={R} y1={y(c.ref.value)} y2={y(c.ref.value)} />
          <text className="tc-lab tc-halo" x={L + 4} y={y(c.ref.value) - 5}>
            {c.ref.label}
          </text>
        </>
      )}
      <text className="tc-lab" x={L} y={B + 20}>
        {c.years[0]}
      </text>
      <text className="tc-lab" x={R} y={B + 20} textAnchor="end">
        {c.years[n - 1]}
      </text>
    </svg>
  );
}

/** a test's chart in its card: what it shows, then the drawing */
export function TestChartView({ chart }: { chart: TestChart }) {
  return (
    <figure className="tc">
      <figcaption>
        <span>{chart.title}</span>
        {chart.placeholder && chart.kind !== "none" && <i>Placeholder Data</i>}
      </figcaption>
      {chart.kind === "bars" ? (
        <BarsChart c={chart} />
      ) : chart.kind === "waterfall" ? (
        <WaterfallChart c={chart} />
      ) : chart.kind === "rank" ? (
        <RankChart c={chart} />
      ) : chart.kind === "slopes" ? (
        <SlopesChart c={chart} />
      ) : chart.kind === "lines" ? (
        <LinesChart c={chart} />
      ) : (
        <p className="tc-none">
          <span className="ph">{chart.note}</span>
        </p>
      )}
    </figure>
  );
}
