import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type RefObject } from "react";
import { Caption } from "./Caption";
import { FILMS, sameStop, stopIndex, stopTime } from "./beats";
import { TreeStage } from "./TreeStage";
import { TREES, type TreeVariant } from "./tree";

/* The page's manual view ("Manual scroll" in the top bar): the film notes
   down the left, a caption per beat, and the stage held in view on the
   right. Each beat is as tall as its stops, and the stop the reading line
   (the middle of the window) is inside is the stage's state — so scrolling
   into a stop plays the move the notes describe, and scrolling back plays
   it in reverse, at whatever pace the reader scrolls. ← and → move one stop
   at a time. Timecodes are shown but nothing is timed here: the player
   (the page's default view) is what plays to the clock. */

/** where in the window a stop is read: the stop under this line is on stage */
const LINE = 0.5;

interface ScrollViewProps {
  variant: TreeVariant;
  /** the page's scroller: this view is laid out inside it */
  scroller: RefObject<HTMLDivElement | null>;
  /** the stop to open on; `n` changes each time the address asks for one */
  target: { id: string | null; n: number };
  onStop: (id: string | null) => void;
  bindingId: string;
  onPickBinding: (id: string) => void;
}

export function ScrollView({ variant, scroller, target, onStop, bindingId, onPickBinding }: ScrollViewProps) {
  const sections = useRef<(HTMLElement | null)[]>([]);

  /* The stop on stage, kept with the tree it is a stop of: the two trees
     have different stops, so when the tree changes the place is carried
     across in the same render (the same stop where the other tree has it,
     else the same place in the same beat). */
  const [pos, setPos] = useState(() => ({ variant, at: Math.max(0, stopIndex(variant, target.id)) }));
  let at = pos.at;
  if (pos.variant !== variant) {
    at = sameStop(pos.variant, pos.at, variant);
    setPos({ variant, at });
  }
  const { beats, stops } = FILMS[variant];
  const tree = TREES[variant];
  const variantRef = useRef(variant);
  variantRef.current = variant;

  /* ---- scroll → stop ---- */
  const read = useCallback(() => {
    const sc = scroller.current;
    if (!sc) return;
    const v = variantRef.current;
    const film = FILMS[v];
    const top = sc.getBoundingClientRect().top;
    const line = sc.clientHeight * LINE;
    let found = 0;
    film.beats.forEach((beat, b) => {
      const el = sections.current[b];
      if (!el) return;
      const r = el.getBoundingClientRect();
      const y = line - (r.top - top);
      if (y < 0) return;
      const j = Math.min(beat.stops.length - 1, Math.floor((y / r.height) * beat.stops.length));
      found = film.stops.findIndex((s) => s.b === b && s.j === j);
    });
    setPos((p) => (p.variant === v && p.at === found ? p : { variant: v, at: found }));
  }, [scroller]);

  useEffect(() => {
    const sc = scroller.current;
    if (!sc) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(read);
    };
    sc.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      sc.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [read, scroller]);

  /* ---- stop → scroll: the middle of the stop's slice on the reading line ---- */
  const goTo = useCallback(
    (i: number, behavior: ScrollBehavior = "smooth") => {
      const sc = scroller.current;
      const all = FILMS[variantRef.current].stops;
      const stop = all[Math.max(0, Math.min(all.length - 1, i))];
      const el = stop && sections.current[stop.b];
      if (!sc || !el) return;
      const r = el.getBoundingClientRect();
      const y = r.top - sc.getBoundingClientRect().top + sc.scrollTop;
      const slice = r.height / stop.beat.stops.length;
      sc.scrollTo({ top: Math.max(0, y + (stop.j + 0.5) * slice - sc.clientHeight * LINE), behavior });
    },
    [scroller],
  );

  /* the address asked for a stop (on arrival, or a hand-edited hash) */
  const targetId = useRef(target.id);
  targetId.current = target.id;
  useLayoutEffect(() => {
    const i = stopIndex(variantRef.current, targetId.current);
    if (i > 0) goTo(i, "instant");
    else scroller.current?.scrollTo({ top: 0, behavior: "instant" });
    read();
  }, [target.n, goTo, read, scroller]);

  /* the tree changed under the reader: the beats are other heights now, so
     the scroll is put where the carried-over stop is */
  const atRef = useRef(at);
  atRef.current = at;
  const firstTree = useRef(true);
  useLayoutEffect(() => {
    if (firstTree.current) {
      firstTree.current = false;
      return;
    }
    if (atRef.current > 0) goTo(atRef.current, "instant");
    else scroller.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [variant, goTo, scroller]);

  /* …and the address follows the stop on stage */
  const stopId = at === 0 ? null : stops[at].id;
  useEffect(() => {
    onStop(stopId);
  }, [stopId, onStop]);

  /* ← → step; the wheel, the trackpad and the usual keys scroll as they do */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLInputElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== "checkbox") return;
      /* a dialog of the tool's (the glossary, the journey) is over the page */
      if (document.querySelector(".journey-overlay.open")) return;
      if (e.key === "ArrowRight") goTo(atRef.current + 1);
      else if (e.key === "ArrowLeft") goTo(atRef.current - 1);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goTo]);

  const stop = stops[at];
  const foldFirst = stops.findIndex((s) => s.id === "fold-matrix");

  return (
    <div className="ft-scrolly">
      <div className="ft-text">
        {beats.map((beat, b) => (
          <section
            key={beat.id}
            ref={(el) => {
              sections.current[b] = el;
            }}
            className={`ft-beat${stop.b === b ? " is-on" : ""}`}
            style={{ "--n": beat.stops.length } as CSSProperties}
          >
            <Caption
              beat={beat}
              showVideo
              variant={variant}
              stops={stops.filter((s) => s.b === b)}
              currentId={stop.id}
              isPast={(s) => stops.indexOf(s) < at}
              onPick={(s) => goTo(stops.indexOf(s))}
            />
          </section>
        ))}
      </div>

      <div className="ft-stagecol">
        <div className="ft-stagepin">
          <TreeStage
            key={variant}
            tree={tree}
            state={stop.state}
            matrixRest={at < foldFirst ? "full" : "dealt"}
            bindingId={bindingId}
            onPickBinding={onPickBinding}
          />
          <div className="ft-bar">
            <div className="ft-step">
              <button type="button" onClick={() => goTo(at - 1)} disabled={at === 0} aria-label="Previous stop">
                ←
              </button>
              <span className="ft-step-n">
                <b>{at + 1}</b>/{stops.length}
              </span>
              <button type="button" onClick={() => goTo(at + 1)} disabled={at === stops.length - 1} aria-label="Next stop">
                →
              </button>
            </div>
            <p className="ft-now" aria-live="polite">
              <span className="ft-now-v">
                Video {stop.beat.video} · {stopTime(stop)}
              </span>
              {stop.label}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
