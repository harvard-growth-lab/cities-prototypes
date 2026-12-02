import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Caption } from "./Caption";
import { FILMS, stopAt, stopIndex, timecode, type Clip, type FlatStop, type TimedBeat } from "./beats";
import {
  captureLive,
  canRecord,
  closeCapture,
  fitCapture,
  openCapture,
  saveBlob,
  startRecording,
  wait,
  type Capture,
} from "./recorder";
import { Timeline } from "./Timeline";
import { TreeStage } from "./TreeStage";
import { TREES, type TreeVariant } from "./tree";
import { usePlayback } from "./usePlayback";

/* The page's default view: a player.

   The stage takes the room, a transport under it plays the chosen video's
   cues at their timecodes (usePlayback.ts), and the film notes for that
   video sit in a panel beside it. From here a clip can be recorded straight
   to a file (recorder.ts), and the stage taken fullscreen.

   Keys: Space play / pause · ← → previous / next cue · F fullscreen. */

/** where a video's clock rests before it is played: just ahead of 0:00, so
 *  a cue AT 0:00 has not fired and the stage shows the video's opening */
const START = -1;
/* A recorded clip runs from its first cue's timecode to its out time, so
   its name says exactly what it holds, and it holds everything its notes
   describe, the move into its first cue included: the zoom of a clip at
   0:00 starts on the file's first frame, out of the picture before it
   (2026-12-02, the user's calls: no handles; then "all of these
   animations should be included"). The clock is parked ROLL seconds
   before the first cue, since a seek AT a cue lands on its finished state
   and the move would be lost; SETTLE lets the stage come to rest there,
   off the record. */
const ROLL = 0.02;
const SETTLE = 1800;

interface PlayerViewProps {
  variant: TreeVariant;
  /** the stop to open on; `n` changes each time the address asks for one */
  target: { id: string | null; n: number };
  onStop: (id: string | null) => void;
  /** the film notes panel is open */
  notes: boolean;
  bindingId: string;
  onPickBinding: (id: string) => void;
}

interface RecState {
  label: string;
  /** false: the browser could not crop to the stage, so the page shows only the stage */
  cropped: boolean;
}

const cls = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");

export function PlayerView({ variant, target, onStop, notes, bindingId, onPickBinding }: PlayerViewProps) {
  const film = FILMS[variant];
  const tree = TREES[variant];
  const [skipGaps, setSkipGaps] = useState(true);

  const startAt = (id: string | null) => {
    const s = film.stops[stopIndex(variant, id)];
    return s ? { v: s.v, clock: s.t } : { v: 0, clock: START };
  };
  const pb = usePlayback(film, skipGaps, startAt(target.id));
  const video = film.videos[pb.v];
  const on = stopAt(video, pb.clock);
  const stop: FlatStop | null = on >= 0 ? video.stops[on] : null;
  const state = stop ? stop.state : video.initial;
  /* its place among ALL the film's stops: what the 2 × 2's resting place
     and the address go by */
  const gi = stop ? film.stops.indexOf(stop) : video.first - 1;
  const foldFirst = film.stops.findIndex((s) => s.id === "fold-matrix");
  const beat: TimedBeat | undefined = stop ? video.beats.find((b) => b.b === stop.b) : undefined;

  /* the address asked for a stop (a hand-edited hash, Back / Forward) */
  const first = useRef(true);
  const targetId = useRef(target.id);
  targetId.current = target.id;
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const s = FILMS[variant].stops[stopIndex(variant, targetId.current)];
    pb.seek(s ? s.v : 0, s ? s.t : START);
  }, [target.n]); // eslint-disable-line react-hooks/exhaustive-deps

  /* …and the address follows the stop on stage */
  /* (a video resting on its opening is addressed by its first cue; the
     film's very first stop is the page's bare address) */
  const stopId = stop ? (gi === 0 ? null : stop.id) : pb.v === 0 ? null : video.stops[0].id;
  useEffect(() => {
    onStop(stopId);
  }, [stopId, onStop]);

  /* ---- moving about ---- */
  const goCue = useCallback(
    (dir: 1 | -1) => {
      const vid = FILMS[variant].videos[pb.v];
      const at = stopAt(vid, pb.clock);
      if (dir > 0) {
        if (at + 1 < vid.stops.length) pb.seek(pb.v, vid.stops[at + 1].t);
        return;
      }
      /* back: to the start of this cue if it is well under way, else the one before */
      const here = at >= 0 && pb.clock - vid.stops[at].t > 1.5 ? at : at - 1;
      pb.seek(pb.v, here >= 0 ? vid.stops[here].t : START);
    },
    [variant, pb],
  );
  const pickVideo = (v: number) => {
    pb.pause();
    pb.seek(v, START);
  };

  /* ---- fullscreen: the player alone, its transport out of the way ---- */
  const player = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const [ui, setUi] = useState(true);
  const uiTimer = useRef(0);
  /* in fullscreen the transport shows while the pointer moves, then goes */
  const wake = useCallback(() => {
    setUi(true);
    window.clearTimeout(uiTimer.current);
    uiTimer.current = window.setTimeout(() => setUi(false), 2200);
  }, []);
  useEffect(() => {
    const onChange = () => {
      const on = document.fullscreenElement === player.current;
      setFull(on);
      /* shown on the way in, then gone unless the pointer moves */
      if (on) wake();
    };
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, [wake]);
  const toggleFull = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void player.current?.requestFullscreen?.();
  }, []);
  useEffect(() => () => window.clearTimeout(uiTimer.current), []);

  /* ---- recording a clip ---- */
  const capture = useRef<Capture | null>(null);
  const [rec, setRec] = useState<RecState | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => () => closeCapture(capture.current), []);

  const record = async (which: Clip | "video") => {
    if (rec) return;
    if (!canRecord()) {
      setMsg("Recording needs Chrome or Edge on a computer. Elsewhere: go fullscreen (F) and use a screen recorder.");
      return;
    }
    const frame = player.current?.querySelector(".ft-frame");
    if (!frame) return;
    const v = pb.v;
    const vid = film.videos[v];
    const from = which === "video" ? 0 : which.from;
    const to = which === "video" ? vid.duration : which.to;
    const label = which === "video" ? `Video ${vid.id}` : `${timecode(from)}–${timecode(to)}`;
    pb.pause();
    try {
      if (!captureLive(capture.current)) capture.current = await openCapture(frame);
    } catch {
      setMsg("Recording was not started: the browser was not given this tab to capture.");
      return;
    }
    const cap = capture.current!;
    setMsg(null);
    setRec({ label, cropped: cap.cropped });
    /* the state before the clip, at rest (and the capture held to the
       stage's size as it now is), then the camera rolls and the first cue
       fires on its first frames */
    pb.seek(v, Math.max(START, from - ROLL));
    await wait(SETTLE / 2);
    await fitCapture(cap, frame);
    await wait(SETTLE / 2);
    const recording = startRecording(cap);
    await Promise.race([recording.started, wait(500)]);
    await pb.play(to);
    const blob = await recording.stop();
    const name = clipName(vid, which === "video" ? { from: 0, to: vid.duration } : which);
    saveBlob(blob, `${name}.${recording.ext}`);
    setRec(null);
    setMsg(
      `Saved ${name}.${recording.ext}` +
        (cap.width && cap.height ? ` (${cap.width} \u00d7 ${cap.height} px)` : "") +
        (cap.cropped ? "" : " — this browser cannot crop to the stage, so the whole tab was recorded."),
    );
  };
  /* the name a clip is saved under, without its extension: the video, its in
     and out timecodes ("video5_0m56-4m21"). One place, so the cue sheet
     names the same files the recorder writes. */
  const clipName = (vid: (typeof film.videos)[number], span: { from: number; to: number }) =>
    [
      `video${vid.id}`,
      `${timecode(span.from).replace(":", "m")}-${timecode(span.to).replace(":", "m")}`,
      variant === "revised" ? "revised" : null,
    ]
      .filter(Boolean)
      .join("_");

  /* every cue of every video as rows for a spreadsheet: when, what, whose
     timing, which row of the notes, the clip it falls in, a link to it */
  const copySheet = async () => {
    const base = `${location.origin}${location.pathname}${location.search}#decision-tree${variant === "revised" ? "/revised" : ""}`;
    const rows = [["Video", "Timecode", "Cue", "Timing", "Notes row", "Beat", "Beat in", "Beat out", "Clip file", "Link"]];
    film.videos.forEach((vid) =>
      vid.stops.forEach((s) => {
        const b = vid.beats.find((x) => x.b === s.b)!;
        rows.push([
          `Video ${vid.id}`,
          s.time,
          s.label,
          s.suggested ? "suggested" : "film notes",
          b.rows,
          b.title,
          timecode(b.from),
          timecode(b.to),
          clipName(vid, vid.clips.find((c) => c.beats.includes(b))!),
          `${base}/${s.id}`,
        ]);
      }),
    );
    try {
      await navigator.clipboard.writeText(rows.map((r) => r.join("\t")).join("\n"));
      setMsg(`Cue sheet copied (${rows.length - 1} cues): paste it into a spreadsheet.`);
    } catch {
      setMsg("The cue sheet could not be copied: the browser did not allow the clipboard.");
    }
  };

  const stopSharing = () => {
    closeCapture(capture.current);
    capture.current = null;
    setMsg("Tab capture ended.");
  };

  /* ---- keys ---- */
  const keys = useRef({ toggle: pb.toggle, goCue, toggleFull });
  keys.current = { toggle: pb.toggle, goCue, toggleFull };
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLInputElement | null;
      if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && t.type !== "checkbox") return;
      if (document.querySelector(".journey-overlay.open")) return;
      if (e.key === " " || e.key === "k") {
        /* Space on a button or a checkbox is that control's own */
        if (e.key === " " && t && /^(BUTTON|INPUT|A)$/.test(t.tagName)) return;
        keys.current.toggle();
      } else if (e.key === "ArrowRight") keys.current.goCue(1);
      else if (e.key === "ArrowLeft") keys.current.goCue(-1);
      else if (e.key === "f" || e.key === "F") keys.current.toggleFull();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* the notes panel keeps the beat on stage in view, under its held
     heading. Only the panel is scrolled, and only where it is a scroller:
     on a narrow window the notes lie under the stage in the page's own
     scroll, and following the beat there would take the stage off screen
     (scrollIntoView scrolls every scroller above it, the page included). */
  const panel = useRef<HTMLElement>(null);
  const beatId = beat?.id ?? null;
  useLayoutEffect(() => {
    const el = panel.current;
    if (!el || el.scrollHeight <= el.clientHeight + 1) return;
    const on = beatId ? el.querySelector(`[data-beat="${beatId}"]`) : null;
    if (!on) {
      el.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    const box = el.getBoundingClientRect();
    const top = box.top + (el.querySelector<HTMLElement>(".ft-notes-head")?.offsetHeight ?? 0);
    const r = on.getBoundingClientRect();
    const dy = r.top < top ? r.top - top : r.bottom > box.bottom ? Math.min(r.top - top, r.bottom - box.bottom) : 0;
    if (dy) el.scrollBy({ top: dy, behavior: "smooth" });
  }, [beatId, pb.v]);

  const atStart = !pb.playing && on < 0;
  const canRec = !rec;
  /* "Record clip" is the clip the beat on stage is in, or the video's first
     while it rests on its opening */
  const recClip = (beat && video.clips.find((c) => c.beats.includes(beat))) ?? video.clips[0];

  return (
    <div className={cls("ft-playerwrap", !notes && "is-wide")}>
      <div
        ref={player}
        className={cls(
          "ft-player",
          full && "is-full",
          /* in fullscreen the transport lies over the stage: out of the way
             when the pointer rests, and always while the stage is recorded */
          full && (!ui || rec) && "is-idle",
          rec && "is-rec",
          rec && !rec.cropped && "is-solo",
        )}
        onPointerMove={full ? wake : undefined}
      >
        <div className="ft-stagewrap">
          <TreeStage
            key={variant}
            tree={tree}
            state={state}
            matrixRest={gi < foldFirst ? "full" : "dealt"}
            bindingId={bindingId}
            onPickBinding={onPickBinding}
          />
          {atStart && !rec && (
            <button
              type="button"
              /* centred on an empty stage; under the tree where a video opens on one */
              className={cls("ft-bigplay", state.root && "is-low")}
              onClick={() => void pb.play()}
              aria-label={`Play Video ${video.id}`}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M8 5.5v13l11-6.5z" />
              </svg>
              Play Video {video.id}
            </button>
          )}
        </div>

        <div className="ft-transport">
          <div className="ft-tp-row">
            <div className="ft-tp-buttons">
              <button type="button" onClick={() => goCue(-1)} aria-label="Previous cue" title="Previous cue (←)" disabled={!!rec}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 6v12M18 6l-8 6 8 6z" />
                </svg>
              </button>
              <button
                type="button"
                className="ft-tp-play"
                onClick={pb.toggle}
                aria-label={pb.playing ? "Pause" : "Play"}
                title={pb.playing ? "Pause (Space)" : "Play (Space)"}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {pb.playing ? <path d="M7 5.5h3.5v13H7zM13.5 5.5H17v13h-3.5z" /> : <path d="M8 5.5v13l11-6.5z" />}
                </svg>
              </button>
              <button
                type="button"
                onClick={() => goCue(1)}
                aria-label="Next cue"
                title="Next cue (→)"
                disabled={!!rec || on + 1 >= video.stops.length}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M17 6v12M6 6l8 6-8 6z" />
                </svg>
              </button>
            </div>
            <p className="ft-tp-clock" aria-live="off">
              <b>{timecode(pb.clock)}</b>
              <span className="ft-tp-of">/ {timecode(video.duration)}</span>
            </p>
            {/* the cue on stage (the clock beside it has the time) */}
            <p className="ft-tp-now" aria-live="polite">
              {stop?.label}
            </p>
            <div className="ft-tp-right">
              {rec ? (
                <>
                  <span className="ft-tp-rec" role="status">
                    <i /> Recording {rec.label}
                  </span>
                  <button type="button" className="ft-tp-btn" onClick={pb.pause}>
                    Stop and save
                  </button>
                </>
              ) : (
                <>
                  <label className="ft-check" title="Cut the long waits between cues short. Off: the clock runs straight through, in sync with the cut.">
                    <input type="checkbox" checked={skipGaps} onChange={(e) => setSkipGaps(e.target.checked)} />
                    Skip waits
                  </label>
                  <button
                    type="button"
                    className="ft-tp-btn is-rec"
                    disabled={!canRec}
                    title={`Record ${timecode(recClip.from)}–${timecode(recClip.to)} to a file`}
                    onClick={() => void record(recClip)}
                  >
                    <i /> Record clip
                  </button>
                  <button
                    type="button"
                    className="ft-tp-btn"
                    disabled={!canRec}
                    title={`Record all of Video ${video.id} to a file`}
                    onClick={() => void record("video")}
                  >
                    Record video
                  </button>
                </>
              )}
              <button
                type="button"
                className="ft-tp-btn is-icon"
                onClick={toggleFull}
                aria-label={full ? "Leave fullscreen" : "Fullscreen"}
                title={full ? "Leave fullscreen (F)" : "Fullscreen (F)"}
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {full ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}
                </svg>
              </button>
            </div>
          </div>

          <div className="ft-tp-row">
            <div className="ft-vtabs" role="tablist" aria-label="Video">
              {film.videos.map((vd, k) => (
                <button
                  key={vd.id}
                  type="button"
                  role="tab"
                  aria-selected={k === pb.v}
                  className={k === pb.v ? "is-on" : undefined}
                  title={vd.title}
                  disabled={!!rec}
                  onClick={() => pickVideo(k)}
                >
                  Video {vd.id}
                </button>
              ))}
            </div>
            <Timeline video={video} clock={pb.clock} on={on} onSeek={(c) => !rec && pb.seek(pb.v, c)} />
          </div>

          {(msg || (captureLive(capture.current) && !rec)) && (
            <p className="ft-tp-msg" role="status">
              {msg}
              {captureLive(capture.current) && !rec && (
                <button type="button" className="ft-linkbtn" onClick={stopSharing}>
                  Stop sharing this tab
                </button>
              )}
            </p>
          )}
        </div>
      </div>

      {notes && (
        <aside ref={panel} className="ft-notes" aria-label={`Film notes, Video ${video.id}`}>
          <div className="ft-notes-head">
            <b>
              Video {video.id} · {video.title}
            </b>
            <p>
              <span title="The film notes time the row but not this moment, so the page places it inside the row’s range">
                <i>~</i> suggested timing
              </span>
              <button type="button" className="ft-linkbtn" onClick={() => void copySheet()}>
                Copy cue sheet
              </button>
            </p>
          </div>
          {video.beats.map((b) => (
            <section key={b.id} data-beat={b.id} className={`ft-beat${beat?.id === b.id ? " is-on" : ""}`}>
              <Caption
                beat={b}
                variant={variant}
                stops={video.stops.filter((s) => s.b === b.b)}
                currentId={stop?.id ?? null}
                isPast={(s) => video.stops.indexOf(s) < on}
                onPick={(s) => !rec && pb.seek(pb.v, s.t)}
              />
            </section>
          ))}
        </aside>
      )}
    </div>
  );
}
