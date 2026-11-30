import { useCallback, useEffect, useRef, useState } from "react";
import { stopAt, type Film } from "./beats";

/* The player's clock.

   A video plays in real time: its clock runs in seconds of the clean cut,
   and a cue takes the stage when the clock reaches it (the page derives the
   stage from `v` and `clock` with stopAt()).

   Most of a video is not this asset — the tree is on screen for a few
   seconds at a time, minutes apart. With `skipGaps` (the default) a long
   wait is cut short: the state is held HOLD seconds, then the clock jumps
   to LEAD seconds before the next cue. Timecodes are never altered, only
   skipped, so the clock always reads the cut's time. Without it the clock
   runs straight through, in sync with the cut from 0:00.

   React state changes when a cue is crossed, when play starts or stops, on
   a seek, and a few times a second for the clock's display — not on every
   frame. */

/** how long a state is held before a long wait is skipped */
export const HOLD = 3;
/** how long before the next cue the clock lands */
export const LEAD = 1;
/** a wait is only skipped if that saves at least this much */
const MIN_SKIP = 4;
/** how often the clock's display is refreshed while playing, in ms */
const TICK = 100;
/** how far before 0:00 the clock may rest */
const LEAD_IN = 2;

export interface Playhead {
  /** which video (an index into film.videos) */
  v: number;
  /** seconds into it */
  clock: number;
  playing: boolean;
}

export interface Playback extends Playhead {
  play(until?: number): Promise<void>;
  pause(): void;
  toggle(): void;
  /** put the clock somewhere, in the same or another video; playing carries on */
  seek(v: number, clock: number): void;
}

export function usePlayback(film: Film, skipGaps: boolean, start: { v: number; clock: number }): Playback {
  const [head, setHead] = useState<Playhead>({ ...start, playing: false });
  const live = useRef(head);
  const filmRef = useRef(film);
  filmRef.current = film;
  const skipRef = useRef(skipGaps);
  skipRef.current = skipGaps;
  /* the clock time from which the current state has been held: the last cue
     crossed, or where a jump or a seek landed */
  const anchor = useRef(-Infinity);
  const until = useRef<number | null>(null);
  const done = useRef<(() => void) | null>(null);
  const raf = useRef(0);

  const commit = useCallback((next: Playhead) => {
    live.current = next;
    setHead(next);
  }, []);

  const finish = useCallback(() => {
    cancelAnimationFrame(raf.current);
    until.current = null;
    const resolve = done.current;
    done.current = null;
    resolve?.();
  }, []);

  const pause = useCallback(() => {
    if (!live.current.playing) return;
    commit({ ...live.current, playing: false });
    finish();
  }, [commit, finish]);

  const play = useCallback(
    (end?: number) =>
      new Promise<void>((resolve) => {
        finish();
        const video = filmRef.current.videos[live.current.v];
        /* play from the top if the clock is already at the end */
        const from = live.current.clock >= (end ?? video.duration) - 0.05 ? 0 : live.current.clock;
        const on = stopAt(video, from);
        /* a state that has already been held is not held again */
        anchor.current = on >= 0 && from - video.stops[on].t < HOLD ? video.stops[on].t : -Infinity;
        until.current = end ?? null;
        done.current = resolve;
        commit({ v: live.current.v, clock: from, playing: true });

        let last = performance.now();
        let shown = last;
        const frame = (now: number) => {
          const cur = live.current;
          const vid = filmRef.current.videos[cur.v];
          const stopHere = until.current ?? vid.duration;
          const before = stopAt(vid, cur.clock);
          let clock = cur.clock + Math.min(0.25, (now - last) / 1000);
          last = now;

          /* a cue crossed on this frame starts its own hold, before any
             thought of skipping ahead */
          const after = stopAt(vid, clock);
          if (after !== before && after >= 0) anchor.current = vid.stops[after].t;
          if (skipRef.current && clock - anchor.current >= HOLD) {
            const next = vid.stops[after + 1];
            const target = next ? next.t - LEAD : stopHere;
            if (target - clock > MIN_SKIP) {
              clock = target;
              anchor.current = clock;
            }
          }

          if (clock >= stopHere) {
            commit({ ...cur, clock: stopHere, playing: false });
            finish();
            return;
          }
          live.current = { ...cur, clock };
          if (after !== before || now - shown >= TICK) {
            shown = now;
            setHead(live.current);
          }
          raf.current = requestAnimationFrame(frame);
        };
        raf.current = requestAnimationFrame(frame);
      }),
    [commit, finish],
  );

  const toggle = useCallback(() => {
    if (live.current.playing) pause();
    else void play();
  }, [pause, play]);

  const seek = useCallback(
    (v: number, clock: number) => {
      const video = filmRef.current.videos[v];
      /* a little before 0:00 is allowed: the lead-in a video rests on, so a
         cue AT 0:00 has not fired yet */
      const c = Math.max(-LEAD_IN, Math.min(video.duration, clock));
      const on = stopAt(video, c);
      /* landing on a cue starts its hold; landing in a wait does not */
      anchor.current = on >= 0 && c - video.stops[on].t < 0.05 ? video.stops[on].t : -Infinity;
      commit({ v, clock: c, playing: live.current.playing });
    },
    [commit],
  );

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  return { ...head, play, pause, toggle, seek };
}
