import { useEffect, useRef, type ReactNode } from "react";
import { PX_W, Px } from "./px";

/* The frame a pixel drawing stands in (see ./px.ts). The scene paints a
   grid PX_W pixels wide (a map; a drawing that is not one may be narrower,
   `w`, so its pixels are fewer and larger); the frame puts it on the page
   as wide as the card's panel. At the panel's usual width one of the grid's pixels is
   about one pixel of a dense screen, so the drawing is as fine as the
   screen allows; where the panel is much wider the grid is first doubled
   with hard edges and the browser eases that down, so its pixels stay
   square and of one size.

   What a drawing SAYS is not painted: its lines, labels and marks are an
   SVG laid over the grid (`children`), in the site's own type and colours,
   so they are sharp at any size and a reader can point at them. The SVG's
   units are NOTE to a pixel of the grid, which makes a map's 288 wide, as
   the glossary's other drawings nearly are, and its words are held at 13px on
   the page whatever the grid's size (--gp-k, the stylesheet's .gp-over).

   A line that lies ON THE GROUND (a metro's line, a city's limits, the
   edge of the table a small city stands on) is given apart, as `under`
   (the user's call, 2026-12-15: "prevent the pixel city buildings from
   going underneath the lines", and of a table's edge, not "on top of the
   buildings"). It is drawn over the grid and then the grid's buildings are
   drawn over it again, on a second canvas, so the line runs behind
   whatever stands in front of it, as it would. */

/** how many of the grid's pixels one unit of the notes over it is */
export const NOTE = 3;
/** the notes' own width */
export const NW = PX_W / NOTE;

export function PixelStage({
  h,
  w = PX_W,
  paint,
  stamp = "",
  label,
  under,
  children,
}: {
  /** the grid's height in its own pixels */
  h: number;
  /** its width, where a drawing is not a map and reads better with fewer, larger pixels: PX_W unless given */
  w?: number;
  /** paints the scene */
  paint: (px: Px) => void;
  /** whatever the painting depends on: it is painted again when this changes */
  stamp?: string | number;
  /** what the drawing shows, for a reader who cannot see it */
  label: string;
  /** what lies on the ground, in the notes' units: the buildings stand in front of it */
  under?: ReactNode;
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  latest.current = paint;
  /* the grid as painted, on a canvas of its own, pixel for pixel; and its buildings alone, on another */
  const own = useRef<HTMLCanvasElement | null>(null);
  const front = useRef<HTMLCanvasElement>(null);
  const ownFront = useRef<HTMLCanvasElement | null>(null);
  const layered = under != null;

  const show = () => {
    for (const [el, from] of [
      [canvas.current, own.current],
      [front.current, ownFront.current],
    ]) {
      if (!el || !from) continue;
      const ctx = el.getContext("2d")!;
      ctx.imageSmoothingEnabled = false;
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.drawImage(from, 0, 0, el.width, el.height);
    }
  };
  /** a canvas the grid's own size holding these pixels */
  const held = (d: Uint32Array) => {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    const img = new ImageData(w, h);
    new Uint32Array(img.data.buffer).set(d);
    cv.getContext("2d")!.putImageData(img, 0, 0);
    return cv;
  };
  /* painted when the scene changes */
  useEffect(() => {
    const px = new Px(w, h);
    latest.current(px);
    own.current = held(px.d);
    /* the same pixels wherever a building stands, and nothing elsewhere */
    ownFront.current = layered ? held(px.d.map((c, i) => (px.tall[i] ? c : 0))) : null;
    show();
  }, [h, w, stamp, layered]);
  /* the canvas holds the grid enlarged by a whole number, enough for the panel's width on this screen */
  useEffect(() => {
    const el = box.current;
    if (!el || !canvas.current) return;
    const fit = () => {
      const wide = el.clientWidth;
      if (!wide) return;
      const k = Math.max(1, Math.min(4, Math.ceil((wide * (window.devicePixelRatio || 1)) / w - 0.1)));
      for (const cv of [canvas.current, front.current]) {
        if (cv && (cv.width !== w * k || cv.height !== h * k)) {
          cv.width = w * k;
          cv.height = h * k;
        }
      }
      el.style.setProperty("--gp-k", String((wide * NOTE) / w));
      show();
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [h, w, layered]);

  return (
    <div className="gp" ref={box} role="img" aria-label={label} style={{ aspectRatio: `${w} / ${h}` }}>
      <canvas ref={canvas} aria-hidden="true" />
      {layered && (
        <>
          <svg className="gp-over gp-under" viewBox={`0 0 ${w / NOTE} ${h / NOTE}`} preserveAspectRatio="none" aria-hidden="true">
            {under}
          </svg>
          <canvas ref={front} className="gp-front" aria-hidden="true" />
        </>
      )}
      <svg className="gp-over" viewBox={`0 0 ${w / NOTE} ${h / NOTE}`} preserveAspectRatio="none">
        {children}
      </svg>
    </div>
  );
}

const urls = new WeakMap<Px, string>();
/** a painting as a picture an SVG can show among its notes (an <image>, drawn with hard edges by the
 *  stylesheet's .gp-pic): made once for each painting */
export function pictureOf(px: Px): string {
  let url = urls.get(px);
  if (!url) {
    const cv = document.createElement("canvas");
    cv.width = px.w;
    cv.height = px.h;
    const img = new ImageData(px.w, px.h);
    new Uint32Array(img.data.buffer).set(px.d);
    cv.getContext("2d")!.putImageData(img, 0, 0);
    urls.set(px, (url = cv.toDataURL()));
  }
  return url;
}
