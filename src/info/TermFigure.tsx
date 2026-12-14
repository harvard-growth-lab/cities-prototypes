import { useRef, useState } from "react";
import { CHART_FIGURES, CITY_FIGURES, FIGURES, PIXEL_FIGURES, type FigureOption } from "./figures";
import { useFrameScale } from "./figures/kit";
import type { Kind } from "./figures/look";

/* A term's small graphic, in the term's card (2026-12-08). A term can have
   two, each a different way of showing the same idea: the frame's tabs
   choose between them, and remember the choice per term while the page is
   open. With the graphic, one line of caption and what it is drawn from:
   an illustration, or the data it charts. The graphics themselves are in
   ./figures.

   Which graphics the frame holds is the kind chosen on the card
   (./figures/look.ts): the term's illustrations, its graphic with a city
   menu, or its chart of data. Sketch is the illustrations hatched by hand,
   which is the stylesheet's alone (the style is on the page's root as
   data-fig-style), so the frame is drawn one way here. */

const MADE_UP = "Illustration, not data";

function Notes({ opt }: { opt: FigureOption }) {
  return (
    <>
      {opt.caption && <span>{opt.caption}</span>}
      <span className="ip-fig-note">{opt.source ?? MADE_UP}</span>
    </>
  );
}

/** `kind`: which of the term's graphics the card shows (./figures/look.ts). A term has one graphic with a city
 *  menu and one chart, and one or two illustrations, which the frame's tabs switch between. */
export function TermFigure({ termId, kind = "idea" }: { termId: string; kind?: Kind }) {
  const own = kind === "pixel" ? PIXEL_FIGURES[termId] : kind === "city" ? CITY_FIGURES[termId] : kind === "chart" ? CHART_FIGURES[termId] : undefined;
  const options = own ? [own] : FIGURES[termId];
  const [picked, setPicked] = useState<Record<string, string>>({});
  const frame = useRef<HTMLElement>(null);
  useFrameScale(frame);
  if (!options?.length) return null;
  const opt = options.find((o) => o.id === picked[termId]) ?? options[0];
  const pick = (id: string) => setPicked((p) => ({ ...p, [termId]: id }));
  return (
    <figure className="ip-fig" ref={frame}>
      {options.length > 1 && (
        <div className="ip-fig-tabs" role="group" aria-label="Graphic">
          {options.map((o) => (
            <button key={o.id} type="button" aria-pressed={o.id === opt.id} onClick={() => pick(o.id)}>
              {o.label}
            </button>
          ))}
        </div>
      )}
      {/* keyed: a graphic's own state (its slider, what is picked) starts again with the graphic */}
      <div className="ip-fig-stage" key={`${termId}/${opt.id}`}>
        <opt.Body />
      </div>
      <figcaption>
        <Notes opt={opt} />
      </figcaption>
    </figure>
  );
}

/* What the Sketch style draws with: a hatch for each of the site's colours
   a graphic fills with, and the wobble of a line drawn by hand. Drawn once
   on the page; the stylesheet points fills and the filter at them. */
export function FigureDefs() {
  const hatch = (id: string, color: string, deg: number, gap: number, w: number) => (
    <pattern id={id} width={gap} height={gap} patternUnits="userSpaceOnUse" patternTransform={`rotate(${deg})`}>
      <rect width={gap} height={gap} fill="var(--white)" />
      <line x1={gap / 2} y1={0} x2={gap / 2} y2={gap} stroke={color} strokeWidth={w} />
    </pattern>
  );
  return (
    <svg className="gf-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        {hatch("gf-hatch-teal", "var(--teal)", 45, 3.4, 1.5)}
        {hatch("gf-hatch-mid", "var(--teal-mid)", 45, 4.6, 1.3)}
        {hatch("gf-hatch-soft", "var(--teal-soft)", 45, 4.6, 1.3)}
        {hatch("gf-hatch-orange", "var(--orange)", -45, 3.8, 1.5)}
        {hatch("gf-hatch-brown", "var(--peer-avg)", 0, 3.8, 1.4)}
        {hatch("gf-hatch-ink", "var(--ink-soft)", -45, 3, 1.5)}
        <filter id="gf-rough" x="-30%" y="-30%" width="160%" height="160%">
          <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="7" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.4" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>
    </svg>
  );
}
