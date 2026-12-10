import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from "react";
import { WHY, type Term } from "./glossaryContent";
import { useFrameScale } from "./figures/kit";
import { STORIES, type StoryStep } from "./figures/stories";
import { WIDE } from "./figures/storiesWide";

/* A term's scroll explainer (2026-12-10, the "Scroll Explainer" kind of
   graphic; ./figures/stories.tsx has the steps).

   Two shapes, by the room there is:

   - WIDE (1200px and up; the user's call, later that day: "feel
     comfortable with making significantly more immersive graphics for
     this version (can break from current layout)"). The explainer is a
     stage pinned across the whole card and nearly the height of the
     window, holding one large scene (./figures/storiesWide.tsx); each
     step's words are a card that scrolls up over the stage's left side,
     and the scene changes as a card comes to the middle. The glossary
     gives it the page's full width (GlossaryPage.tsx folds the term list
     into its menu while this kind of graphic is chosen).
   - COMPACT (under 1200px): the site's own scrolly in small, as first
     built. A column of short steps that scroll like the page under a
     drawing that holds the top of the card (the illustrations' own
     parts, driven by the step).

   Either way the first step is the term's definition and the last is why
   it matters to a city, both the card's own words. The step is read off
   the page's scroll: the last one whose top has passed a line across the
   window. The dots under the drawing are the same steps as buttons, for a
   keyboard or where the window is too tall to scroll through them. */

export const hasStory = (term: Term) => !!STORIES[term.id] && !!term.why;

/** the window is wide enough for the pinned stage (the stylesheet's own step) */
const WIDE_QUERY = "(min-width: 1200px)";
const watchWide = (fn: () => void) => {
  const mq = window.matchMedia(WIDE_QUERY);
  mq.addEventListener("change", fn);
  return () => mq.removeEventListener("change", fn);
};
const useWide = () => useSyncExternalStore(watchWide, () => window.matchMedia(WIDE_QUERY).matches);

/** where the wide stage is held under the top of the window, in px (the stylesheet's .gx--wide .gx-side) */
const PIN = 16;

export function TermStory({ term, scroller }: { term: Term; scroller: RefObject<HTMLDivElement | null> }) {
  const story = STORIES[term.id];
  const Wide = WIDE[term.id];
  const wide = useWide() && !!Wide;
  const steps: StoryStep[] = [{ title: "What It Is", text: term.def }, ...story.mid, { title: WHY, text: term.why ?? "" }];
  const [at, setAt] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLElement>(null);
  useFrameScale(frame);

  /* the wide scene is drawn on an 800 by 600 canvas fitted inside the stage: --gw-k says how many times its own
     size it is on screen, so its words keep theirs */
  useEffect(() => {
    const el = frame.current;
    const canvas = el?.querySelector<HTMLElement>(".gx-canvas");
    if (!wide || !el || !canvas) return;
    const set = () => {
      const k = Math.min(canvas.clientWidth / 800, canvas.clientHeight / 600);
      if (k > 0) el.style.setProperty("--gw-k", String(k));
    };
    set();
    const watch = new ResizeObserver(set);
    watch.observe(canvas);
    return () => watch.disconnect();
  }, [wide, term.id]);

  /** the line a step's top passes to become the one on screen. Wide: a little over halfway down the pinned
   *  stage. Compact: under the middle of the window beside the drawing, a little under the drawing where it
   *  lies over the steps (`held`: where the line will be once the drawing is held at the top of the window,
   *  which it is by the time the second step comes up) */
  const lineOf = (sc: HTMLElement, held = false) => {
    const view = sc.getBoundingClientRect();
    const list = root.current?.querySelector(".gx-steps")?.getBoundingClientRect();
    const band = side.current?.getBoundingClientRect();
    if (wide && band) return (held ? view.top + PIN : band.top) + band.height * 0.56;
    /* stacked (a narrow card): the drawing and the steps share a column */
    if (!band || !list || band.left >= list.right - 1 || band.right <= list.left + 1) return view.top + view.height * 0.45;
    const under = held ? view.top + band.height : band.bottom;
    return under + (view.bottom - under) * 0.3;
  };
  const blocks = () => Array.from(root.current?.querySelectorAll<HTMLElement>(".gx-step") ?? []);

  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    /* another term was picked from further down the page: its explainer starts from its first step */
    const card = root.current?.closest<HTMLElement>(".ip-term-card");
    if (card) {
      const top = card.getBoundingClientRect().top - sc.getBoundingClientRect().top;
      if (top < 0) sc.scrollTop += top - 16;
    }
    let frame = 0;
    const read = () => {
      frame = 0;
      const els = blocks();
      if (!els.length) return;
      const line = lineOf(sc);
      let k = 0;
      els.forEach((el, i) => {
        if (el.getBoundingClientRect().top <= line) k = i;
      });
      /* the foot of the page: the last step, however little room is left under it */
      if (sc.scrollTop > 0 && sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2) k = els.length - 1;
      setAt(k);
    };
    const ask = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    setAt(0);
    read();
    sc.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    return () => {
      cancelAnimationFrame(frame);
      sc.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
    /* lineOf and blocks read the page as it is when called, so the effect only restarts with the term or the shape */
  }, [scroller, term.id, wide]);

  /** bring a step to the line (the scroll then makes it the one on screen); the first, back to the explainer's top */
  const go = (k: number) => {
    const sc = scroller.current;
    const el = blocks()[k];
    if (!sc || !el || !root.current) return;
    setAt(k);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const view = sc.getBoundingClientRect();
    const top = wide
      ? /* the step's card at the head of the pinned stage, and no further than the stage stays pinned */
        Math.min(sc.scrollTop + el.getBoundingClientRect().top - view.top - PIN, sc.scrollTop + root.current.getBoundingClientRect().bottom - view.top - PIN - (side.current?.offsetHeight ?? 0))
      : k === 0
        ? Math.min(sc.scrollTop, sc.scrollTop + root.current.getBoundingClientRect().top - view.top - 96)
        : sc.scrollTop + el.getBoundingClientRect().top - lineOf(sc, true) + 24;
    sc.scrollTo({ top, behavior: calm ? "auto" : "smooth" });
  };

  const list = (
    <ol className="gx-steps">
      {steps.map((s, k) => (
        <li key={k} className={"gx-step" + (k === at ? " is-on" : "") + (k === steps.length - 1 ? " gx-step--why" : "")} aria-current={k === at ? "step" : undefined} onClick={k === at ? undefined : () => go(k)}>
          <div className="gx-card">
            <p className="gx-count">
              {k + 1} / {steps.length}
            </p>
            <h3>{s.title}</h3>
            <p>{s.text}</p>
          </div>
        </li>
      ))}
    </ol>
  );
  const dots = (
    <div className="gx-dots" role="group" aria-label="Steps">
      {steps.map((s, k) => (
        <button key={k} type="button" aria-label={`Step ${k + 1} of ${steps.length}: ${s.title}`} aria-current={k === at ? "step" : undefined} onClick={() => go(k)} />
      ))}
      <span>{steps[at].title}</span>
    </div>
  );

  if (wide)
    return (
      <div className="gx gx--wide" ref={root}>
        <div className="gx-side" ref={side}>
          <figure className="gx-pane" ref={frame}>
            <div className="gx-canvas">
              <Wide step={at} />
            </div>
            <figcaption>
              {dots}
              <span className="ip-fig-note">Illustration, not data</span>
            </figcaption>
          </figure>
        </div>
        {list}
      </div>
    );

  return (
    <div className="gx" ref={root}>
      {list}
      <div className="gx-side" ref={side}>
        <figure className="ip-fig gx-stage" ref={frame}>
          <div className="ip-fig-stage" style={{ "--gx-h": story.h } as CSSProperties}>
            <story.Scene step={at} />
          </div>
          <figcaption>
            {dots}
            <span className="ip-fig-note">Illustration, not data</span>
          </figcaption>
        </figure>
      </div>
    </div>
  );
}
