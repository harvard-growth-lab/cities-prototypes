import { Fragment, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { stopTime, timecode, type FilmVideo, type FlatStop } from "./beats";

/* A video's timeline, for the player's transport.

   It is not to scale end to end: the tree is on screen for seconds at a
   time, minutes apart, so each BEAT is a block of its own (time runs
   evenly inside it, its cues as ticks, its timecodes under it) and the
   waits between beats are short dotted gaps. The playhead is drawn in
   whichever block or gap the clock is in. Click or drag in a block to put
   the clock there; click a tick to go to that cue. */

/** where a video's clock rests before it is played (PlayerView's START) */
const START = -1;
/** a block's cues keep this far inside its ends, in px (.ft-tl-track) */
const INSET = 8;
/** the room a cue's tick takes along the block, in px */
const TICK = 15;

interface TimelineProps {
  video: FilmVideo;
  clock: number;
  /** the stop on stage (an index into video.stops; -1: none yet) */
  on: number;
  onSeek: (clock: number) => void;
}

const frac = (t: number, from: number, to: number) => Math.max(0, Math.min(1, (t - from) / (to - from || 1)));

export function Timeline({ video, clock, on, onSeek }: TimelineProps) {
  /* dragging in a block scrubs the clock through it */
  const scrub = (from: number, to: number) => (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const el = e.currentTarget;
    const at = (ev: { clientX: number }) => {
      const r = el.getBoundingClientRect();
      onSeek(from + frac(ev.clientX, r.left + INSET, r.right - INSET) * (to - from));
    };
    at(e);
    el.setPointerCapture(e.pointerId);
    const move = (ev: PointerEvent) => at(ev);
    const up = () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };

  /* the playhead, while the clock is in [from, to); `zero` is where its
     travel starts (the opening has no start of its own to measure from) */
  const head = (from: number, to: number, zero = from) =>
    clock >= from && clock < to ? (
      <i className="ft-tl-head" style={{ left: `${(100 * frac(clock, zero, to)).toFixed(2)}%` }} />
    ) : null;

  const first = video.beats[0];
  return (
    <div className="ft-tl" role="group" aria-label={`Video ${video.id} timeline`}>
      {/* before the first beat: the video's opening, with the stage as the video finds it */}
      <button
        type="button"
        className="ft-tl-gap is-start"
        title="Start of the video"
        aria-label="Start of the video"
        onClick={() => onSeek(START)}
      >
        {head(-Infinity, first.from, START)}
      </button>
      {video.beats.map((beat, k) => {
        const stops: FlatStop[] = video.stops.filter((s) => s.b === beat.b);
        const next = video.beats[k + 1];
        const live = clock >= beat.from && clock < beat.to;
        const done = frac(clock, beat.from, beat.to);
        /* wide enough that its two closest cues do not touch */
        const span = beat.to - beat.from || 1;
        const closest = stops.reduce((m, s, i) => (i ? Math.min(m, (s.t - stops[i - 1].t) / span) : m), 1);
        const room = Math.round(Math.min(240, TICK / Math.max(closest, 0.02)) + 2 * INSET);
        return (
          <Fragment key={beat.id}>
          <div
            className="ft-tl-seg"
            style={{ "--len": Math.max(12, Math.min(40, beat.to - beat.from)), "--room": `${room}px` } as CSSProperties}
          >
            <div className={`ft-tl-block${live ? " is-live" : ""}`} onPointerDown={scrub(beat.from, beat.to)} title={beat.title}>
              <span
                className="ft-tl-fill"
                style={{ width: done <= 0 ? 0 : done >= 1 ? "100%" : `calc(${INSET}px + (100% - ${2 * INSET}px) * ${done.toFixed(4)})` }}
              />
              <div className="ft-tl-track">
              {stops.map((s) => {
                const i = video.stops.indexOf(s);
                return (
                  <button
                    key={s.id}
                    type="button"
                    className={`ft-tl-tick${i === on ? " is-on" : i < on ? " is-past" : ""}${s.suggested ? " is-suggested" : ""}`}
                    style={{ left: `${(100 * frac(s.t, beat.from, beat.to)).toFixed(2)}%` }}
                    title={`${stopTime(s)}  ${s.label}`}
                    aria-label={`${stopTime(s)} ${s.label}`}
                    aria-current={i === on ? "step" : undefined}
                    onClick={() => onSeek(s.t)}
                  />
                );
              })}
              {head(beat.from, beat.to)}
              </div>
            </div>
            <span className="ft-tl-label">{beat.time}</span>
          </div>
          {next && next.from - beat.to > 0.5 && (
            <button
              type="button"
              className="ft-tl-gap"
              title={`Nothing of the tree for ${timecode(next.from - beat.to)}: go to ${timecode(next.from)}`}
              aria-label={`Go to ${timecode(next.from)}`}
              onClick={() => onSeek(next.from)}
            >
              {head(beat.to, next.from)}
            </button>
          )}
          </Fragment>
        );
      })}
    </div>
  );
}
