import { useEffect, useRef, useState, type ReactNode } from "react";
import { PX_W, Px } from "./px";

/* The frame a pixel drawing stands in (see ./px.ts). The scene paints a
   grid PX_W pixels wide; the frame puts it on the page as wide as the
   card's panel.

   A grid of pixels can only be made larger cleanly by a whole number, and
   the panel is whatever width the window leaves it. So the grid is first
   enlarged by the next whole number up, with hard edges, and the browser
   then eases that down to the panel: every pixel stays a square of one
   size, and its edges are a hair soft instead of some pixels coming out
   wider than others.

   Words are not pixels: a scene's labels are the site's own type, in an
   SVG laid over the grid in the grid's own units (`children`), held at
   13px on the page whatever the grid's size (--gp-k, the stylesheet's
   .gp-over). The same SVG carries what the pointer finds.

   `play`: the scene moves (people on a road, water). It is painted about
   twelve times a second while it is on screen, and once, standing still,
   under prefers-reduced-motion. */

const FRAME_MS = 84;

export function PixelStage({
  h,
  paint,
  play,
  label,
  children,
}: {
  /** the grid's height in its own pixels */
  h: number;
  /** paints the scene: `t` is the seconds it has been playing (0 where it stands still) */
  paint: (px: Px, t: number) => void;
  play?: boolean;
  /** what the drawing shows, for a reader who cannot see it */
  label: string;
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(paint);
  latest.current = paint;
  const [calm] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const moves = !!play && !calm;
  /* the grid, the canvas it is first put on pixel for pixel, and when the scene began to play */
  const board = useRef<{ px: Px; own: HTMLCanvasElement; img: ImageData; t0: number } | null>(null);

  const show = (t: number) => {
    const el = canvas.current;
    if (!el) return;
    if (!board.current || board.current.px.h !== h) {
      const own = document.createElement("canvas");
      own.width = PX_W;
      own.height = h;
      board.current = { px: new Px(PX_W, h), own, img: new ImageData(PX_W, h), t0: board.current?.t0 ?? performance.now() };
    }
    const { px, own, img } = board.current;
    px.clear();
    latest.current(px, t);
    new Uint32Array(img.data.buffer).set(px.d);
    own.getContext("2d")!.putImageData(img, 0, 0);
    const ctx = el.getContext("2d")!;
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, el.width, el.height);
    ctx.drawImage(own, 0, 0, el.width, el.height);
  };
  const now = () => (board.current ? (performance.now() - board.current.t0) / 1000 : 0);

  /* the canvas holds the grid enlarged by a whole number, enough for the panel's width on this screen */
  useEffect(() => {
    const el = box.current;
    const cv = canvas.current;
    if (!el || !cv) return;
    const fit = () => {
      const wide = el.clientWidth;
      if (!wide) return;
      const k = Math.max(1, Math.min(8, Math.ceil((wide * (window.devicePixelRatio || 1)) / PX_W - 0.02)));
      if (cv.width !== PX_W * k || cv.height !== h * k) {
        cv.width = PX_W * k;
        cv.height = h * k;
      }
      el.style.setProperty("--gp-k", String(wide / PX_W));
      show(moves ? now() : 0);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [h]);

  /* a scene that stands still is painted again whenever what it shows changes */
  useEffect(() => {
    show(moves ? now() : 0);
  });

  /* a scene that moves: a frame every so often while it is on screen and the page is in view */
  useEffect(() => {
    const el = box.current;
    if (!moves || !el) return;
    let seen = true;
    let frame = 0;
    let last = 0;
    const eye = new IntersectionObserver(([e]) => (seen = e.isIntersecting));
    eye.observe(el);
    const tick = (at: number) => {
      frame = requestAnimationFrame(tick);
      if (!seen || document.hidden || at - last < FRAME_MS) return;
      last = at;
      show(now());
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      eye.disconnect();
    };
  }, [moves, h]);

  return (
    <div className="gp" ref={box} role="img" aria-label={label} style={{ aspectRatio: `${PX_W} / ${h}` }}>
      <canvas ref={canvas} aria-hidden="true" />
      <svg className="gp-over" viewBox={`0 0 ${PX_W} ${h}`} preserveAspectRatio="none">
        {children}
      </svg>
    </div>
  );
}
