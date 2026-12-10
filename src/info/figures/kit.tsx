import { useEffect, useState, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { SPRITES, spriteUrl, type SpriteName } from "./sprites";

/* The glossary's small graphics (2026-12-08, the user's call: "iterate over
   each term and do substantial experimentation with adding very small
   graphics"). This file is what they are all drawn with: the site's colours
   by the job each does, a fixed-size SVG whose words stay at the site's 13px
   floor, and the three controls a graphic may carry (a toggle, a slider, a
   menu). The stylesheet is the gf-* block at the foot of src/styles/info.css.

   Since 2026-12-09 (the user's call: the made-up examples "less abstract",
   the Boston ones "more generalized" by default) the graphics share one
   more thing: pictograms (./icons.tsx). A made-up example names what it
   draws and draws it as the thing; a term the tool measures for Boston
   opens on a general diagram of the idea, people and places as
   pictograms, with Boston's own figures one tab along.

   A second pass that day (the user's call: "consider making use of a high
   quality icon or 3d asset pack in order to make a diagram or some other
   illustration (consider how news outlets like NYT may design graphics)",
   with the Growth Lab's Malawi and Complexity Ladder prototypes as the
   reference) brought rendered props (./sprites.ts): a product is the
   object itself and a place is a building, as those prototypes draw
   them (their soft shadows came too, and went on 2026-12-10, the user's
   call). The flat pictograms stay for what has no object (an industry, a
   measure).

   A third pass (2026-12-10, the user's call: "replace the chess-like
   figures with something else, like a flat profile silhouette (like in
   relative presence)") took the rendered figures out: a person is one
   flat silhouette everywhere, a head over shoulders, whether counted out
   of a hundred or standing by a building. The buildings that day became
   Kenney's City Kit models (see ./sprites.ts).

   Colour, as the site has it (src/legacy/v3.css, "thirteen colours"):
   - teal is the chosen thing (the place, the product a country makes);
   - the greys are everything else (the benchmark, the rest, an empty cell);
   - orange is the one accent a graphic may have (the target, the new thing);
   - brown is a third identity where three are needed (the peers' own colour).
   The dataviz validator passes teal / orange / brown on separation (worst
   pair 15.3 under colour-blind simulation, 23.4 in normal vision) and fails
   teal on its chroma floor: the house teal is a quiet one. It is kept, and
   no graphic leans on colour alone: a mark is also named, filled against
   hollow, or set apart by position. */
export const C = {
  ink: "var(--ink)",
  soft: "var(--ink-soft)",
  edge: "var(--control-edge)",
  mark: "var(--border-strong)",
  track: "var(--border)",
  ground: "var(--ground)",
  white: "var(--white)",
  teal: "var(--teal)",
  tealMid: "var(--teal-mid)",
  tealSoft: "var(--teal-soft)",
  tint: "var(--teal-tint)",
  tintDeep: "var(--teal-tint-deep)",
  orange: "var(--orange)",
  brown: "var(--peer-avg)",
  rise: "var(--rise)",
  fall: "var(--fall)",
} as const;

/** every graphic is drawn this wide and scales down only where the card is narrower */
export const W = 340;

/** Keeps --gf-k on a graphic's frame: how many times a drawing's own width (W) the frame's stage is. A layout
 *  that gives the graphic more room draws it larger (its SVG fills the stage), and the stylesheet divides the
 *  drawing's font size by this, so its words stay at the site's 13px and only the drawing grows (the user's
 *  call, 2026-12-10: "now that things are wide, the font seems too large"). */
export function useFrameScale(frame: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const set = () => {
      const stage = el.querySelector<HTMLElement>(".ip-fig-stage");
      if (stage?.clientWidth) el.style.setProperty("--gf-k", String(stage.clientWidth / W));
    };
    set();
    const watch = new ResizeObserver(set);
    watch.observe(el);
    return () => watch.disconnect();
  }, [frame]);
}

export function Svg({ h, w = W, label, children }: { h: number; w?: number; label: string; children: ReactNode }) {
  return (
    <svg className="gf-svg" viewBox={`0 0 ${w} ${h}`} width={w} height={h} role="img" aria-label={label}>
      {children}
    </svg>
  );
}

interface TProps {
  x: number;
  y: number;
  /** anchor */
  a?: "start" | "middle" | "end";
  soft?: boolean;
  /** semibold */
  b?: boolean;
  fill?: string;
  /** a rim in this colour, for a word that lies over marks */
  halo?: string;
  children: ReactNode;
}
/** a word in a graphic: ink (or soft ink) at the site's floor, never the data's colour */
export function T({ x, y, a = "start", soft, b, fill, halo, children }: TProps) {
  return (
    <text
      x={x}
      y={y}
      textAnchor={a}
      fill={fill ?? (soft ? C.soft : C.ink)}
      fontWeight={b ? 600 : 400}
      {...(halo ? { stroke: halo, strokeWidth: 4, strokeLinejoin: "round" as const, paintOrder: "stroke" } : {})}
    >
      {children}
    </text>
  );
}

/** a graphic's parts, stacked: its controls, the drawing, what it reads out. `hold`: what a graphic that plays
 *  by itself listens for on the whole of it (useAutoAdvance). */
export function Fig({ children, hold }: { children: ReactNode; hold?: HTMLAttributes<HTMLDivElement> }) {
  return (
    <div className="gf" {...hold}>
      {children}
    </div>
  );
}

/** A graphic's toggle that plays by itself (2026-12-10, the user's call: "automatically advance between
 *  illustration/sketch buttons (i.e. boat building, restaurants, farming for specialization)"). The choice
 *  moves on to the next every `ms`, round and round, until the reader picks one, which stops it for as long as
 *  the graphic is open. It waits while the pointer or the keyboard is on the graphic (so a reader can stay on
 *  one) and while the page is hidden, and it does not start at all under prefers-reduced-motion.
 *
 *  Gives back `auto` (the interval while it is playing, for Seg's timer bar and Read), `pick` (the reader's
 *  own choice) and `hold` (for Fig). `set` must keep its identity from render to render: a state setter. */
export function useAutoAdvance(count: number, at: number, set: (i: number) => void, ms = 5000) {
  const [own, setOwn] = useState(false);
  const [held, setHeld] = useState(false);
  const [calm] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const playing = !own && !held && !calm && count > 1;
  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => {
      if (!document.hidden) set((at + 1) % count);
    }, ms);
    return () => window.clearInterval(timer);
  }, [playing, at, count, ms, set]);
  return {
    auto: playing ? ms : undefined,
    pick: (i: number) => {
      setOwn(true);
      set(i);
    },
    hold: {
      onMouseEnter: () => setHeld(true),
      onMouseLeave: () => setHeld(false),
      onFocus: () => setHeld(true),
      onBlur: () => setHeld(false),
    } satisfies HTMLAttributes<HTMLDivElement>,
  };
}

/** a graphic's own toggle between a few states. `auto`: it is playing by itself, a step every so many
 *  milliseconds, and the chosen button shows the time running (the stylesheet's .is-auto). */
export function Seg<V extends string>({
  label,
  value,
  options,
  onChange,
  auto,
}: {
  label: string;
  value: V;
  options: readonly (readonly [V, string])[];
  onChange: (v: V) => void;
  auto?: number;
}) {
  return (
    <div className={"gf-seg" + (auto ? " is-auto" : "")} role="group" aria-label={label} style={auto ? ({ "--gf-auto": `${auto}ms` } as CSSProperties) : undefined}>
      {options.map(([v, text]) => (
        <button key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** a graphic's own menu, where a toggle would not fit */
export function Pick<V extends string>({ label, value, options, onChange }: { label: string; value: V; options: readonly (readonly [V, string])[]; onChange: (v: V) => void }) {
  return (
    <label className="gf-pick">
      <span>{label}</span>
      <select className="dd" value={value} onChange={(e) => onChange(e.target.value as V)}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

/** a chart's title: a few words in Title Case over the drawing, saying what is charted */
export function Title({ children }: { children: ReactNode }) {
  return <p className="gf-title">{children}</p>;
}

/** the line a graphic reads out: what the pointer is on, or what the control now says. `quiet`: the graphic is
 *  playing by itself, and a screen reader is not told of every step. */
export function Read({ children, quiet }: { children: ReactNode; quiet?: boolean }) {
  return (
    <p className="gf-read" aria-live={quiet ? "off" : "polite"}>
      {children}
    </p>
  );
}

/** a key: the colours named, in the order they are drawn */
export function Key({ items }: { items: readonly (readonly [string, string, ("hollow" | "ring")?])[] }) {
  return (
    <ul className="gf-key">
      {items.map(([color, text, kind]) => (
        <li key={text}>
          <i
            style={
              kind === "hollow"
                ? { background: C.white, boxShadow: `inset 0 0 0 1.5px ${color}` }
                : kind === "ring"
                  ? { background: C.white, boxShadow: `inset 0 0 0 3px ${color}` }
                  : { background: color }
            }
          />
          {text}
        </li>
      ))}
    </ul>
  );
}

/** a mark that says what it is under the pointer, a finger or the Tab key */
export const hot = <V,>(set: (v: V | null) => void, v: V) => ({
  tabIndex: 0,
  onMouseEnter: () => set(v),
  onMouseLeave: () => set(null),
  onFocus: () => set(v),
  onBlur: () => set(null),
  onClick: () => set(v),
});

/** the same, where the last mark touched stays the one read out */
export const stick = <V,>(set: (v: V) => void, v: V) => ({
  tabIndex: 0,
  onMouseEnter: () => set(v),
  onFocus: () => set(v),
  onClick: () => set(v),
});

/** a mark that is pressed */
export const press = (fn: () => void) => ({
  role: "button" as const,
  tabIndex: 0,
  onClick: fn,
  onKeyDown: (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  },
  style: { cursor: "pointer" } as CSSProperties,
});

/* ---------- numbers, as the site writes them (the two kinds drawn from data use them) ---------- */

/** 718571 → "719K", 5025517 → "5.0M", 10000000 → "10M" */
export const big = (n: number) =>
  Math.abs(n) >= 1e6
    ? (n / 1e6).toFixed(n % 1e6 === 0 ? 0 : 1) + "M"
    : Math.abs(n) >= 1e3
      ? Math.round(n / 1e3) + "K"
      : String(Math.round(n));
export const pct = (x: number, d = 0) => (x * 100).toFixed(d) + "%";
/** 1.847 → "1.8×" */
export const times = (x: number) => (x >= 10 ? x.toFixed(0) : x.toFixed(1)) + "×";

/* ---------- rendered props ---------- */

/** the white objects: on the panel's pale ground they are given a little more tone (the stylesheet's .is-pale) */
const PALE: ReadonlySet<SpriteName> = new Set<SpriteName>(["fork", "lamp"]);

/** a rendered prop standing at (x, base): held by its bottom centre, fitted inside h (and w where given). It
 *  casts no shadow (the user's call, 2026-12-10: "remove shadows of 3d objects"). `ghost` is the thing that is
 *  not there: grey and faint. */
export function Sprite({ name, x, base, h, w, ghost, opacity }: { name: SpriteName; x: number; base: number; h: number; w?: number; ghost?: boolean; opacity?: number }) {
  const [sw, sh] = SPRITES[name];
  const k = Math.min(h / sh, w ? w / sw : Infinity);
  const dw = sw * k;
  const dh = sh * k;
  return (
    <g className={"gf-sprite" + (ghost ? " is-ghost" : "") + (PALE.has(name) ? " is-pale" : "")} opacity={opacity}>
      <image href={spriteUrl(name)} x={x - dw / 2} y={base - dh} width={dw} height={dh} preserveAspectRatio="none" />
    </g>
  );
}

/* ---------- people, as the unit a diagram counts in ---------- */

/** one person as a flat silhouette, a head over shoulders: 7.6 by 11.1 at k = 1, the middle at (x, y) */
export const personPath = (x: number, y: number, k = 1) =>
  `M${x - 2.3 * k} ${y - 3.3 * k}a${2.3 * k} ${2.3 * k} 0 1 0 ${4.6 * k} 0a${2.3 * k} ${2.3 * k} 0 1 0 ${-4.6 * k} 0ZM${x - 3.8 * k} ${y + 5.5 * k}a${3.8 * k} ${4.6 * k} 0 0 1 ${7.6 * k} 0Z`;

/** who a standing person is, as the site's colours name them (a key beside the drawing uses the same ones) */
export type Tone = "teal" | "soft" | "grey" | "orange" | "brown";
export const TONE: Record<Tone, string> = { teal: C.teal, soft: C.tealSoft, grey: C.soft, orange: C.orange, brown: C.brown };

/** one person standing at (x, base), h tall. `ghost` is the one who is not there: an outline, filled with the
 *  ground it stands on where one is given. A pictogram, so the Sketch style leaves it as drawn. */
export function Person({ x, base, h = 16, tone = "teal", ghost, ground = "none" }: { x: number; base: number; h?: number; tone?: Tone; ghost?: boolean; ground?: string }) {
  const k = h / 11.1;
  const d = personPath(x, base - 5.5 * k, k);
  return (
    <g className="gf-ic" data-solid="">
      {ghost ? <path d={d} fill={ground} stroke={C.mark} strokeWidth={1.2} strokeLinejoin="round" /> : <path d={d} fill={TONE[tone]} />}
    </g>
  );
}

/** n people in rows from (x, y), the first `on` of them in the colour and the rest in grey (or hollow).
 *  Pictograms: the Sketch style leaves them as drawn. */
export function People({
  x,
  y,
  n,
  on = n,
  per = 99,
  dx = 13,
  dy = 14,
  k = 1,
  color = C.teal,
  off = C.mark,
  hollow,
}: {
  x: number;
  y: number;
  n: number;
  on?: number;
  /** people to a row */
  per?: number;
  dx?: number;
  dy?: number;
  k?: number;
  color?: string;
  off?: string;
  /** the ones past `on` drawn as outlines instead of in grey */
  hollow?: boolean;
}) {
  return (
    <g className="gf-ic" data-solid="">
      {Array.from({ length: n }, (_, i) => {
        const d = personPath(x + (i % per) * dx, y + Math.floor(i / per) * dy, k);
        return i < on ? <path key={i} d={d} fill={color} /> : hollow ? <path key={i} d={d} fill={C.white} stroke={off} strokeWidth={1.2} /> : <path key={i} d={d} fill={off} />;
      })}
    </g>
  );
}

/** The line between someone standing at (x, y) and the thing at (cx, cy) they deal with: from `gap` short of
 *  the person's middle to `from` out of the thing's, on the straight run between the two middles. So a line
 *  points at the whole figure and stops clear of it, instead of running into its head. Given from the person's
 *  end, so a dashed line opens with a whole dash beside the person and a moving one runs in toward the thing. */
export const spoke = (cx: number, cy: number, x: number, y: number, gap: number, from = 0) => {
  const d = Math.hypot(x - cx, y - cy) || 1;
  const ux = (x - cx) / d;
  const uy = (y - cy) / d;
  return { x1: x - ux * gap, y1: y - uy * gap, x2: cx + ux * from, y2: cy + uy * from };
};

/** an arrow head at (x, y) pointing along the angle (degrees, 0 = right) */
export function Head({ x, y, deg = 0, color = C.soft, size = 5 }: { x: number; y: number; deg?: number; color?: string; size?: number }) {
  return (
    <path
      d={`M${-size} ${-size * 0.8}L0 0L${-size} ${size * 0.8}`}
      transform={`translate(${x} ${y}) rotate(${deg})`}
      fill="none"
      stroke={color}
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  );
}
