import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { DEFAULT_BINDING } from "./beats";
import { PlayerView } from "./PlayerView";
import { ScrollView } from "./ScrollView";
import { TREES, type TreeVariant } from "./tree";

/* The Decision Tree page: the film's master asset for Videos 4, 5 and 6,
   made to be handed to whoever cuts the videos (src/film/README.md is the
   guide that goes with it).

   It opens as a PLAYER (PlayerView.tsx): pick a video, press Play, and its
   cues run at the clean cut's timecodes; a clip can be recorded to a file,
   and the stage taken fullscreen. "Manual scroll" swaps the player for the
   scroll-driven view (ScrollView.tsx), where the reader's scrolling plays
   each move.

   By default the tree is the one the film notes describe; "Revised tree"
   swaps in the tool's revised structure and plays the same cues on it.

   The address names the tree and the stop on stage
   (#decision-tree/<stop>, #decision-tree/revised/<stop>). */

/** the stage's background: paper for reading, or a flat key colour to pull
 *  the tree off in an editor (the footage placeholder goes with it) */
const BACKGROUNDS = [
  ["paper", "Paper"],
  ["green", "Green key"],
  ["blue", "Blue key"],
  ["black", "Black"],
] as const;
type Background = (typeof BACKGROUNDS)[number][0];

interface DecisionTreePageProps {
  /** which tree: the film notes' (the default) or the tool's revised one */
  variant: TreeVariant;
  onVariant: (variant: TreeVariant) => void;
  /** the stop the address asks for; `n` changes on every such request */
  target: { id: string | null; n: number };
  /** the stop on stage (null for the first, which is the page's bare address) */
  onStop: (id: string | null) => void;
  /** back to the tool */
  onClose: () => void;
}

export function DecisionTreePage({ variant, onVariant, target, onStop, onClose }: DecisionTreePageProps) {
  const scroller = useRef<HTMLDivElement>(null);
  const [manual, setManual] = useState(false);
  const [notes, setNotes] = useState(true);
  const [bg, setBg] = useState<Background>("paper");
  const [bindingId, setBindingId] = useState(DEFAULT_BINDING);
  /* the binding one has to be a node of the tree on stage */
  const binding = TREES[variant].node[bindingId] ? bindingId : DEFAULT_BINDING;

  /* The stop on stage, as the view in charge last reported it: the address
     follows it, and the other view opens on it when the reader changes
     views (each view is mounted fresh, with this as its target). */
  const cur = useRef<string | null>(target.id);
  const report = useCallback(
    (id: string | null) => {
      cur.current = id;
      onStop(id);
    },
    [onStop],
  );
  const [view, setView] = useState({ id: target.id, n: 0 });
  /* the address asked for a stop: pass it on */
  const seen = useRef(target.n);
  if (seen.current !== target.n) {
    seen.current = target.n;
    setView((v) => ({ id: target.id, n: v.n + 1 }));
  }
  const pickManual = (on: boolean) => {
    setView((v) => ({ id: cur.current, n: v.n + 1 }));
    setManual(on);
  };

  useEffect(() => {
    scroller.current?.focus({ preventScroll: true });
  }, []);

  /* the top bar is held while the manual view scrolls under it, so the
     stylesheet has to know how tall it is (it wraps on a narrower window) */
  const bar = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const el = bar.current;
    const page = scroller.current;
    if (!el || !page) return;
    const measure = () => page.style.setProperty("--ft-bar-h", `${el.offsetHeight}px`);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={scroller}
      className={`ft-page ${manual ? "is-scroll" : "is-play"}${notes ? "" : " is-clean"}`}
      data-bg={bg}
      tabIndex={-1}
      aria-label="The Decision Tree"
    >
      <header ref={bar} className="ft-topbar">
        <button className="ft-back" onClick={onClose}>
          ← City Diagnosis
        </button>
        <h1>The Decision Tree</h1>
        <div className="ft-topbar-tools">
          {/* off (the default): the tree the film notes describe; on: the tool's revised structure */}
          <label className="ft-check" title="Play the same cues on the tool's revised tree">
            <input
              type="checkbox"
              checked={variant === "revised"}
              onChange={(e) => onVariant(e.target.checked ? "revised" : "film")}
            />
            Revised tree
          </label>
          {/* off (the default): the player, timed to the cut; on: scrolling plays each move */}
          <label className="ft-check" title="Scroll through the cues by hand instead of playing them to the clock">
            <input type="checkbox" checked={manual} onChange={(e) => pickManual(e.target.checked)} />
            Manual scroll
          </label>
          <label className="ft-check" title="Show the film notes beside the stage">
            <input type="checkbox" checked={notes} onChange={(e) => setNotes(e.target.checked)} />
            Film notes
          </label>
          <label className="ft-select" title="The stage's background. A key colour drops the footage placeholder, so the tree can be pulled off in an editor.">
            Background
            <select value={bg} onChange={(e) => setBg(e.target.value as Background)}>
              {BACKGROUNDS.map(([id, label]) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      {manual ? (
        <ScrollView
          key={`scroll-${view.n}`}
          variant={variant}
          scroller={scroller}
          target={view}
          onStop={report}
          bindingId={binding}
          onPickBinding={setBindingId}
        />
      ) : (
        <PlayerView
          key={`play-${manual}`}
          variant={variant}
          target={view}
          onStop={report}
          notes={notes}
          bindingId={binding}
          onPickBinding={setBindingId}
        />
      )}
    </div>
  );
}
