import { useRef, useState } from "react";
import { FIGURES, PIXEL_FIGURES, type FigureOption } from "./figures";
import { useFrameScale } from "./figures/kit";
import type { Kind } from "./figures/look";
import { Ph } from "./Ph";

/* A term's small graphic, in the term's card (2026-12-08). A term can have
   several, each a different way of showing the same idea: the frame's tabs
   choose between them. With the graphic, one line of caption and what it
   is drawn from: an illustration, or the classification it shows. The
   graphics themselves are in ./figures.

   Which graphics the frame holds is the kind chosen on the card
   (./figures/look.ts): the term's pixel drawings, or its illustrations.

   A tab picked among the illustrations is remembered per term while the
   page is open. The Pixel Art kind's two tabs are two versions of every
   drawing (Rough Draft, the one a card opens on, and Denser Pixel Style),
   so the one picked holds from term to term, to compare them. */

const MADE_UP = "Illustration, not data";

function Notes({ opt }: { opt: FigureOption }) {
  return (
    <>
      {opt.caption && (
        <span>
          <Ph>{opt.caption}</Ph>
        </span>
      )}
      <span className="ip-fig-note">{opt.source ?? MADE_UP}</span>
    </>
  );
}

/** `kind`: which of the term's graphics the card shows (./figures/look.ts) */
export function TermFigure({ termId, kind = "pixel" }: { termId: string; kind?: Kind }) {
  const options = kind === "pixel" ? PIXEL_FIGURES[termId] : FIGURES[termId];
  const slot = kind === "pixel" ? "pixel" : termId;
  const [picked, setPicked] = useState<Record<string, string>>({});
  const frame = useRef<HTMLElement>(null);
  useFrameScale(frame);
  if (!options?.length) return null;
  const opt = options.find((o) => o.id === picked[slot]) ?? options[0];
  const pick = (id: string) => setPicked((p) => ({ ...p, [slot]: id }));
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
