/* Recording the stage to a video file, in the browser.

   The page asks the browser to capture THIS TAB (the same permission a
   video call asks for to share a tab), crops the capture to the stage's
   16:9 frame, and records it while a clip plays. Nothing leaves the
   machine: the file is assembled in memory and saved through a download.

   Needs a Chromium browser on a desktop (Chrome, Edge, Arc, Brave): they
   have tab capture, and Region Capture (CropTarget) to crop it to an
   element. Where the crop is missing the whole tab is recorded, so the page
   shows nothing but the stage while it records (see `cropped`).

   The picture is the stage as it is on screen, in device pixels: a bigger
   window (or fullscreen) and a HiDPI display make a bigger file. */

/* the parts of these APIs TypeScript's DOM library does not carry yet */
interface CropTargetStatic {
  fromElement(el: Element): Promise<unknown>;
}
type CroppableTrack = MediaStreamTrack & { cropTo?: (target: unknown) => Promise<void> };

export const canRecord = () =>
  typeof navigator !== "undefined" &&
  typeof navigator.mediaDevices?.getDisplayMedia === "function" &&
  typeof MediaRecorder !== "undefined";

export interface Capture {
  stream: MediaStream;
  /** the capture is cropped to the stage; false: it is the whole tab */
  cropped: boolean;
  /** the picture's size in pixels, as the browser reports it */
  width: number;
  height: number;
}

/** the stage's size in device pixels: what a capture cropped to it should
 *  be, pixel for pixel (even numbers: H.264 wants them) */
export function pixelSize(frame: Element): { width: number; height: number } {
  const r = frame.getBoundingClientRect();
  const even = (n: number) => 2 * Math.round((n * window.devicePixelRatio) / 2);
  return { width: even(r.width), height: even(r.height) };
}

/** ask to capture this tab, and crop the capture to `frame` */
export async function openCapture(frame: Element): Promise<Capture> {
  const stream = await navigator.mediaDevices.getDisplayMedia({
    /* ask for more than any tab has, so the tab comes at its own size */
    video: { frameRate: { ideal: 60 }, width: { ideal: 7680 }, height: { ideal: 4320 }, displaySurface: "browser", cursor: "never" },
    audio: false,
    /* Chrome: offer this tab first, and let it be captured at all */
    preferCurrentTab: true,
    selfBrowserSurface: "include",
  } as DisplayMediaStreamOptions);
  const track = stream.getVideoTracks()[0] as CroppableTrack;
  let cropped = false;
  const CropTarget = (window as unknown as { CropTarget?: CropTargetStatic }).CropTarget;
  if (CropTarget && track.cropTo && track.getSettings().displaySurface === "browser") {
    try {
      await track.cropTo(await CropTarget.fromElement(frame));
      cropped = true;
    } catch {
      /* not this tab, or the element cannot be a target: the whole surface */
    }
  }
  await fitCapture({ stream, cropped, width: 0, height: 0 }, frame);
  const { width = 0, height = 0 } = track.getSettings();
  return { stream, cropped, width, height };
}

/** Hold a cropped capture to the stage's own pixel size. Left alone, Chrome
 *  scales the cropped picture back up to the tab's width — a soft picture,
 *  and a size that changes a few frames in. Call again before each clip:
 *  the window may have been resized since. */
export async function fitCapture(capture: Capture, frame: Element): Promise<void> {
  if (!capture.cropped) return;
  const track = capture.stream.getVideoTracks()[0];
  const { width, height } = pixelSize(frame);
  try {
    await track.applyConstraints({ width: { ideal: width }, height: { ideal: height }, frameRate: { ideal: 60 } });
  } catch {
    /* the browser's own size, then */
  }
  capture.width = track.getSettings().width ?? width;
  capture.height = track.getSettings().height ?? height;
}

export const closeCapture = (c: Capture | null) => c?.stream.getTracks().forEach((t) => t.stop());
export const captureLive = (c: Capture | null): c is Capture =>
  !!c && c.stream.getVideoTracks().some((t) => t.readyState === "live");

/* MP4 (H.264) where the browser can write it — editing software reads it
   without a conversion — else WebM.

   The H.264 is asked for as "avc1" first: macOS (QuickTime, Final Cut,
   avconvert) cannot play "avc3" at all. An avc1 file whose picture size
   changes partway cannot be decoded, which is why fitCapture holds a
   cropped capture to the stage's size before each clip; resizing the
   window while recording would still break one. "avc3" (which survives a
   size change, but only plays outside macOS) is the fallback. */
const FORMATS: [mime: string, ext: string][] = [
  ["video/mp4;codecs=avc1.640033", "mp4"],
  ["video/mp4;codecs=avc3.640033", "mp4"],
  ["video/webm;codecs=vp9", "webm"],
  ["video/webm", "webm"],
];
export const recordingFormat = () =>
  FORMATS.find(([mime]) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported(mime)) ??
  FORMATS[FORMATS.length - 1];

export interface Recording {
  ext: string;
  /** resolves once the recorder is rolling */
  started: Promise<void>;
  /** stop, and hand back the file */
  stop(): Promise<Blob>;
}

export function startRecording(capture: Capture): Recording {
  const [mimeType, ext] = recordingFormat();
  const rec = new MediaRecorder(capture.stream, { mimeType, videoBitsPerSecond: 24_000_000 });
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => {
    if (e.data.size) chunks.push(e.data);
  };
  const started = new Promise<void>((resolve) => {
    rec.onstart = () => resolve();
  });
  rec.start(250);
  return {
    ext,
    started,
    stop: () =>
      new Promise<Blob>((resolve) => {
        rec.onstop = () => resolve(new Blob(chunks, { type: mimeType.split(";")[0] }));
        if (rec.state === "inactive") resolve(new Blob(chunks, { type: mimeType.split(";")[0] }));
        else rec.stop();
      }),
  };
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));
