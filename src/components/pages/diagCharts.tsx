import {
  METROS,
  METRO_MEDIANS,
  homeMsa,
  homePlace,
  metroUnit,
  type MetroDatum,
} from "../../data/metros";
import { quadSideOf, type QuadSide } from "../../data/figures";
import { missingDataLabel } from "../../data/placeholderCities";
import type { Meter as MeterDef, TestChart, Tone } from "../../data/diagTree";

/* ---------- the diagnostic tree's marks (Dec 2026, the overview study) ----------
   Three kinds of drawing, all small. The plane is the first question's
   test: every US metro by the growth of its people and of its pay, the
   median metro as the crosshair, the constraint each corner is consistent
   with, the city and its MSA. A meter is one reading's figures beside its
   words: a bar from zero, or dots on a track. A test's chart (the guided
   telling, under the step's words) is a small form of what the module tool
   draws for that test: bars, a waterfall, a rank, slopes, yearly lines.
   Colours are the tree's: red where a reading is a constraint, green where
   it is not (open-diagnosis.css). */

const W = 480;
const H = 300;
const FIELD = "#c8cdd0";
const CITY = "#255862";
const METRO = "#8a9498";
export const TONE_COLOR: Record<Tone, string> = {
  bad: "#a93a17",
  good: "#1f5a23",
  neutral: "#526066",
};

const pct = (v: number) =>
  `${Math.abs(v) < 0.05 ? "" : v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)}%`;

/** each corner of the plane: where it sits, the constraint it is consistent
 *  with (the reference's own labels) and the way people and pay moved */
const CORNER: Record<
  QuadSide,
  { x: 1 | -1; y: 1 | -1; name: string; note: string; tone: Tone }
> = {
  demandpos: {
    x: 1,
    y: 1,
    name: "No Evidence of a Demand Constraint",
    note: "people and pay both fast",
    tone: "good",
  },
  supplyneg: {
    x: -1,
    y: 1,
    name: "Labor Supply Constraint",
    note: "people slow, pay fast",
    tone: "bad",
  },
  demandneg: {
    x: -1,
    y: -1,
    name: "Labor Demand Constraint",
    note: "people and pay both slow",
    tone: "bad",
  },
  supplypos: {
    x: 1,
    y: -1,
    name: "No Evidence of a Supply Constraint",
    note: "people fast, pay slow",
    tone: "good",
  },
};

export function PlaneChart({ city }: { city: string }) {
  const place = homePlace(city);
  const msa = homeMsa(city);
  if (!place) {
    const label = missingDataLabel("test", city);
    return (
      <svg className="dc-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        <text className="dc-lab dc-ph" x={W / 2} y={H / 2} textAnchor="middle">
          {`[${label}]`}
        </text>
      </svg>
    );
  }
  const side = quadSideOf(city) as QuadSide;
  const L = 50, R = 474, T = 8, B = 248;
  const cx = (L + R) / 2;
  const cy = (T + B) / 2;
  const hw = (R - L) / 2;
  const hh = (B - T) / 2;
  const at = (m: MetroDatum) => {
    const [u, v] = metroUnit(m);
    return [cx + u * hw, cy - v * hh] as const;
  };
  const [px, py] = at(place);
  const mp = msa ? at(msa) : null;
  /* the two names go on the sides away from each other */
  const cityLeft = mp ? px <= mp[0] : false;
  return (
    <svg
      className="dc-svg"
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`${city} among US metros, by the growth of its population and of its pay`}
    >
      {(() => {
        const c = CORNER[side];
        return (
          <rect
            x={c.x > 0 ? cx : L}
            y={c.y > 0 ? T : cy}
            width={hw}
            height={hh}
            fill={TONE_COLOR[c.tone]}
            opacity={0.07}
          />
        );
      })()}
      <rect x={L} y={T} width={R - L} height={B - T} fill="none" className="dc-axis" />
      {METROS.map((m) => {
        const [x, y] = at(m);
        return <circle key={m.name + m.size} cx={x} cy={y} r={2.3} fill={FIELD} />;
      })}
      <line className="dc-zero" x1={cx} x2={cx} y1={T} y2={B} />
      <line className="dc-zero" x1={L} x2={R} y1={cy} y2={cy} />
      {(Object.keys(CORNER) as QuadSide[]).map((q) => {
        const c = CORNER[q];
        const mine = q === side;
        const tx = c.x > 0 ? R - 10 : L + 10;
        const ty = c.y > 0 ? T + 18 : B - 24;
        const anchor = c.x > 0 ? "end" : "start";
        return (
          <g key={q}>
            <text
              className={"dc-lab dc-halo" + (mine ? " dc-name" : "")}
              x={tx}
              y={ty}
              textAnchor={anchor}
              style={mine ? { fill: TONE_COLOR[c.tone] } : undefined}
            >
              {c.name}
            </text>
            <text className="dc-lab dc-quiet dc-halo" x={tx} y={ty + 13} textAnchor={anchor}>
              {c.note}
            </text>
          </g>
        );
      })}
      <text className="dc-lab dc-tick" x={cx} y={B + 15} textAnchor="middle">
        median metro {pct(METRO_MEDIANS.pop)}
      </text>
      <text className="dc-lab dc-tick" x={L - 6} y={cy + 3} textAnchor="end">
        {pct(METRO_MEDIANS.wage)}
      </text>
      <text className="dc-lab" x={cx} y={B + 40} textAnchor="middle">
        Population Growth, %/yr
      </text>
      <text
        className="dc-lab"
        transform={`translate(${L - 36} ${cy}) rotate(-90)`}
        textAnchor="middle"
      >
        Pay Growth, %/yr
      </text>
      {mp && (
        <g>
          <circle cx={mp[0]} cy={mp[1]} r={6.5} fill="#fff" stroke={METRO} strokeWidth={2.2}>
            <title>{`${city} MSA · population ${pct(msa!.pop)}/yr, pay ${pct(msa!.wage)}/yr`}</title>
          </circle>
          <text
            className="dc-lab dc-halo"
            x={mp[0] + (cityLeft ? 11 : -11)}
            y={mp[1] + 4}
            textAnchor={cityLeft ? "start" : "end"}
          >
            {city} MSA
          </text>
        </g>
      )}
      <circle cx={px} cy={py} r={7.5} fill={CITY} stroke="#fff" strokeWidth={2}>
        <title>{`${city} · population ${pct(place.pop)}/yr, pay ${pct(place.wage)}/yr`}</title>
      </circle>
      <text
        className="dc-lab dc-name dc-halo"
        x={px + (cityLeft ? -12 : 12)}
        y={py + 4}
        textAnchor={cityLeft ? "end" : "start"}
      >
        {city}
      </text>
    </svg>
  );
}

/* ---------- a reading's figures, beside its words ----------
   A strip 20px tall and as wide as it is given (open-diagnosis.css): the
   positions along it are percentages and the marks are in pixels, so a
   dot is the same dot on a strip of any width. Hidden from a screen
   reader: the words say the figures. */

const MH = 20;
/** the strip's ends stand in from its edges, so a dot at either end is whole */
const PAD = 5;
const at = (t: number) => `${PAD + Math.max(0, Math.min(1, t)) * (100 - 2 * PAD)}%`;

export function Meter({ meter, tone }: { meter: MeterDef; tone: Tone }) {
  const color = TONE_COLOR[tone];
  const mid = MH / 2;
  const track = <line className="od-meter-track" x1={at(0)} x2={at(1)} y1={mid} y2={mid} />;
  if (meter.kind === "bar") {
    /* zero in the middle; the bar runs from it to the value */
    const reach = Math.max(0.02, Math.min(Math.abs(meter.value), meter.span) / meter.span) / 2;
    const from = meter.value < 0 ? 0.5 - reach : 0.5;
    return (
      <svg className="od-meter" height={MH} aria-hidden="true">
        {track}
        <rect
          x={at(from)}
          y={mid - 4.5}
          width={`${reach * (100 - 2 * PAD)}%`}
          height={9}
          rx={1.5}
          fill={color}
        />
        <line className="od-meter-ref" x1={at(0.5)} x2={at(0.5)} y1={2} y2={MH - 2} />
      </svg>
    );
  }
  const x = (v: number) => {
    const t = (v - meter.min) / (meter.max - meter.min);
    return at(meter.flip ? 1 - t : t);
  };
  return (
    <svg className="od-meter" height={MH} aria-hidden="true">
      {track}
      {meter.ref != null && (
        <line className="od-meter-ref" x1={x(meter.ref)} x2={x(meter.ref)} y1={2} y2={MH - 2} />
      )}
      {meter.dots.map((d, i) => (
        <g key={i}>
          {d.was != null && (
            <>
              <line x1={x(d.was)} x2={x(d.v)} y1={mid} y2={mid} stroke={color} strokeWidth={2} />
              <circle cx={x(d.was)} cy={mid} r={3.2} fill="#fff" stroke={color} strokeWidth={1.5} />
            </>
          )}
          <circle cx={x(d.v)} cy={mid} r={4.6} fill={color} stroke="#fff" strokeWidth={1.3} />
        </g>
      ))}
    </svg>
  );
}

/* ---------- a test's chart, under its step's words ----------
   Drawn on the text column's own width (368 inside its card), so the words
   in it are the size they are set at. The city, or its metro, is the teal;
   what it is set against is grey; a level it is read against is a dashed
   line with its name. */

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
