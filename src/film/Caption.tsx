import { stopTime, type Beat, type FlatStop } from "./beats";
import type { TreeVariant } from "./tree";

/* One beat of the film notes, as the page words it in both of its views:
   the row's timecode and transcript cue, the edit note word for word, what
   the page does where the note leaves the drawing open, and its stops —
   each a button that goes to it. */

interface CaptionProps {
  beat: Beat;
  /** name the beat's video over its title: for a list that runs through
   *  all three (the manual view); the player's panel is one video's */
  showVideo?: boolean;
  variant: TreeVariant;
  /** this beat's stops, in order */
  stops: FlatStop[];
  /** the stop on stage, and whether each of these comes before it */
  currentId: string | null;
  isPast: (stop: FlatStop) => boolean;
  onPick: (stop: FlatStop) => void;
}

export function Caption({ beat, showVideo, variant, stops, currentId, isPast, onPick }: CaptionProps) {
  return (
    <div className="ft-cap">
      {showVideo && (
        <p className="ft-cap-kicker">
          Video {beat.video} · {beat.videoTitle}
        </p>
      )}
      <h2>{beat.title}</h2>
      <p className="ft-cap-meta">
        {beat.time} · {beat.rows}
      </p>
      <p className="ft-cap-cue">{beat.cue}</p>
      <dl className="ft-cap-notes">
        <dt>Edit note</dt>
        <dd>{beat.note}</dd>
        {beat.how && (
          <>
            <dt>How it is drawn</dt>
            <dd>{beat.how}</dd>
          </>
        )}
        {variant === "revised" && beat.revised && (
          <>
            <dt>On the revised tree</dt>
            <dd>{beat.revised}</dd>
          </>
        )}
      </dl>
      <ol className="ft-stops">
        {stops.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              className={s.id === currentId ? "is-on" : isPast(s) ? "is-past" : undefined}
              aria-current={s.id === currentId ? "step" : undefined}
              title={s.suggested ? "Suggested: the notes time the row, not this moment" : undefined}
              onClick={() => onPick(s)}
            >
              <span className="ft-stop-time">{stopTime(s)}</span>
              <span className="ft-stop-label">{s.label}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
