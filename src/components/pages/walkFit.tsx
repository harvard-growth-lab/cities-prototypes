/** The two pieces the walk's small-stage modes need on screen: a readout of
 *  how hard the stage is squeezing the tree, and the minimap that gives back
 *  the context "follow the path" zooms away from.
 *
 *  Both are deliberately dumb — they take geometry and draw it. What the
 *  frame should be at a given beat is walkShapes' job (wholeBox / rootBox /
 *  branchBox / fitTransform); what mode is on is the section's. */

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type RefObject,
} from "react";

/* the stage the tree is authored against */
const W = 1180;
const H = 640;

/** watch the stage and report the scale its viewBox is being drawn at */
export function useStageScale(ref: RefObject<SVGSVGElement | null>) {
  const [scale, setScale] = useState(1);
  const seen = useRef(1);
  /* a LAYOUT effect: the first paint already decides whether the stage is
     tight, and measuring after paint would flash the whole tree for a frame
     before the responsive answer lands */
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const { width: w, height: h } = el.getBoundingClientRect();
      if (!w || !h) return;
      /* the svg is `meet`-fitted: whichever axis is tighter sets the scale.
         A stage wider than the tree's own proportion (a phone on its side,
         the stacked layouts) is HEIGHT-bound, and reading the width there
         over-reported the scale by the letterbox — 3× in landscape. The
         viewBox grows to the stage's aspect (dx/dy in the narrative), so
         on a stage that is taller the height term never binds. */
      const k = Math.min(w / W, h / H);
      /* a threshold, not a continuous read — re-rendering the whole stage on
         every pixel of a drag would cost more than it tells anyone */
      if (Math.abs(k - seen.current) > 0.02) {
        seen.current = k;
        setScale(k);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return scale;
}

/** How much taller the stage is than its viewBox needs at the width it has:
 *  the headroom a chart-phase zoom can spend without leaving the stage. The
 *  zoom is a transform on the whole svg, so on a height-bound stage (the
 *  narrow layouts, where the rail sits under it) any zoom at all runs into
 *  the head above and the rail below — there the headroom is exactly 1. */
export function useStageHeadroom(ref: RefObject<SVGSVGElement | null>) {
  const [room, setRoom] = useState(1);
  const seen = useRef(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      /* a ratio, so the chart-phase transform already on the element
         cancels out of it */
      const { width: w, height: h } = el.getBoundingClientRect();
      if (!w || !h) return;
      const k = Math.max(1, h / ((w * H) / W));
      if (Math.abs(k - seen.current) > 0.02) {
        seen.current = k;
        setRoom(k);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return room;
}

/** The sideways twin of the headroom: how much WIDER the stage is than its
 *  viewBox needs at the height it has — the room a short, wide stage (a
 *  phone on its side, a stacked stage on a short window) has beside the
 *  tree. Exactly 1 on a stage that is taller than the tree's proportion,
 *  where the headroom above does the growing instead. */
export function useStageWidthroom(ref: RefObject<SVGSVGElement | null>) {
  const [room, setRoom] = useState(1);
  const seen = useRef(1);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      const { width: w, height: h } = el.getBoundingClientRect();
      if (!w || !h) return;
      const k = Math.max(1, w / ((h * W) / H));
      if (Math.abs(k - seen.current) > 0.02) {
        seen.current = k;
        setRoom(k);
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return room;
}

/** The two breakpoints the section shares with its stylesheets
 *  (src/components/figures.css, src/legacy/port.css): below NARROW the stage
 *  stacks over the captions; below PHONE it is one column with 16px gutters
 *  and the stage is a camera rather than a map. */
export const NARROW_QUERY = "(max-width: 920px)";
export const PHONE_QUERY = "(max-width: 640px)";

/** a media query, live: the section's narrow layout is a CSS breakpoint, and
 *  the stage geometry that layout implies has to follow the same line */
export function useMediaQuery(query: string) {
  const [on, setOn] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches,
  );
  useLayoutEffect(() => {
    const mq = window.matchMedia(query);
    const sync = () => setOn(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, [query]);
  return on;
}

/** Reports whether `ref`'s element is on screen inside the tool's scroller
 *  (`.pages`): true while any of it shows inside the root (shrunk by
 *  `rootMargin`, if given), false once it has left. The first reading
 *  arrives on mount. The callback is read through a ref, so a new function
 *  each render does not re-arm the observer. Used by the walks to say when
 *  their pinned stage — the tree — has scrolled away, which is what lets
 *  the analysis's schematic float up. */
export function useInScroller(
  ref: RefObject<Element | null>,
  onChange: ((inView: boolean) => void) | undefined,
  rootMargin?: string,
) {
  const cb = useRef(onChange);
  cb.current = onChange;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => cb.current?.(e.isIntersecting)),
      { root: el.closest(".pages"), rootMargin, threshold: 0 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin]);
}

/** When the walk's stage counts as gone: not at its last pixel — the tree is
 *  drawn above the stage's foot, so by the time the box has fully left the
 *  reader has been looking at the analysis for a while — but once only its
 *  bottom quarter is still in the scroller, which is about when the leaf row
 *  goes. One number to tune; the analysis's schematic floats up when the
 *  stage has crossed it, and drops the moment it comes back. */
export const STAGE_GONE_MARGIN = "-25% 0px 0px 0px";
