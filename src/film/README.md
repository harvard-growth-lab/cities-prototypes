# The Decision Tree: film asset

This folder is the animated decision tree for Videos 4, 5 and 6 ("The Decision Tree", "When
Supply Binds", "When Demand Binds"). It is a web page that plays the tree's animations at the
timecodes in the film notes, so you can preview them against the cut, record them as clips, and
change them.

Everything here was built from `filmnotes.xlsx`, first sheet (Round 2, clean cut): the rows
marked DECISION TREE (89, 102, 124), the row that folds the 2 × 2 back into the tree (98), and
the rows that animate the same asset between them (90, 105, 106 / 111 / 114 / 116, 119, 126).

## Open it

You need Node 20 or newer and **Chrome or Edge** (recording uses features only they have).

```bash
npm install
npm run dev
```

Then open the address it prints with `#decision-tree` on the end, for example
`http://localhost:5173/#decision-tree`. Inside the site, the page is **Decision Tree** in the top
navigation.

## The player

The page opens as a player: the stage (a 16:9 frame), a transport under it, and the film notes
for the chosen video beside it.

| Control | What it does |
| --- | --- |
| **Video 4 / 5 / 6** | Picks the video. Each has its own clock, in that video's clean-cut time. |
| **Play** (Space) | Runs the clock. Each cue takes the stage when the clock reaches its timecode. |
| **Previous / next cue** (← / →) | Jumps to a cue and plays its move. |
| **Timeline** | One block per beat (a row of the notes) with its timecodes under it, a dot per cue, and a short dotted gap for each wait between beats. Click or drag in a block to put the clock there; click a dot to go to that cue. |
| **Skip waits** (on by default) | Holds each state three seconds, then jumps to one second before the next cue. Timecodes are never changed, only skipped. Turn it off and the clock runs straight through, in sync with the cut from 0:00. |
| **Record clip / Record video** | Saves a clip of the stage to a file. See below. |
| **Fullscreen** (F) | The stage fills the screen. The transport shows while the pointer moves and hides when it rests. |
| **Film notes** | Shows or hides the notes panel. Hidden, the stage takes the whole window. |
| **Background** | Paper (white), or a flat key colour (green, blue, black) to pull the tree off its background in an editor. |
| **Revised tree** | Off: the tree exactly as the film notes describe it. On: the tool's revised structure, playing the same cues. |
| **Manual scroll** | Swaps the player for a page you scroll: scrolling into a cue plays its move, at your own pace. Nothing is timed there. |

Every cue has its own address, so you can link to one: `#decision-tree/supply-housing`, or
`#decision-tree/revised/supply-housing` on the revised tree. **Copy cue sheet** (top of the notes
panel) copies every cue as spreadsheet rows: video, timecode, label, whose timing it is, notes
row, the clip file it falls in, and its link.

## Timecodes

Timecodes are the clean cut's, as the film notes give them. The sheet says they "may shift".

- A time **without** a mark is the notes': either a moment they name ("left branch at 0:33") or
  the start of a row's range.
- A time with **`~`** is a suggestion. The notes time the row but not that moment, so the page
  places it inside the row's range. On the timeline these are the dotted dots.

To move any of them, edit `beats.ts` (see "Changing things").

## Recording a clip

1. Set the stage up the way you want the file: tick or untick **Film notes** (hidden gives a
   bigger picture), pick a **Background**, pick the tree.
2. Go to the beat you want (click one of its cues in the notes panel, or its dot on the
   timeline) and press **Record clip**. **Record video** takes the whole video.
   A clip is the beat on stage, joined with the beats either side of it when no more than ten
   seconds separate them (in Video 4, 0:06–0:23 and 0:23–0:51 are one clip, 0:06–0:51), so
   there is no cut where the tree simply carries on.
3. The first time, the browser asks to share **this tab**. Allow it. It keeps sharing until you
   press **Stop sharing this tab** or close the page, so later clips start at once.
4. The page plays the clip and saves the file to your downloads when it ends. **Stop and save**
   (or Space) ends it early.

What you get:

- **Only the stage.** The capture is cropped to the 16:9 frame, with no page controls in it.
- **Exactly the clip, every move in it.** The file starts at the clip's in timecode and ends at
  its out timecode, so its 0:00 is the in timecode in the cut. Everything the notes describe
  for the clip is in it, the move into its first cue included: a zoom at 0:00 starts on the
  file's first frame, out of the picture before it (the whole tree, or the mini-map).
- **File name:** `video5_0m56-4m21.mp4` is the video and the clip's in and out timecodes,
  exactly what the file holds. The revised tree adds `_revised`.
- **Format:** MP4 (H.264) where the browser can write it, otherwise WebM. The MP4 plays in
  QuickTime and opens in Final Cut, Premiere and Resolve as it is.
- **Size:** the stage as it is on screen, in device pixels. On a Retina display the default
  window gives about 2080 × 1170; with the notes hidden about 2530 × 1420. For 1080p on a
  non-Retina display, hide the notes and make the window at least 1920 wide. The saved message
  states the size.
- **Waits:** recording follows **Skip waits**. Leave it on for compact clips. Turn it off to
  record in real time, in sync with the cut (a whole video is then as long as the video).

Things to know:

- Recording in **fullscreen** works, but the transport is hidden while it records. Press Space
  to stop.
- **Do not resize the window while a clip records.** A picture that changes size partway makes
  the MP4 unplayable.
- If the browser cannot crop to the stage (anything but Chrome or Edge on a computer), the page
  shows only the stage while recording and the file is the whole tab. If it cannot record at
  all, go fullscreen and use a screen recorder.
- For ProRes, convert on a Mac with no extra software:
  `avconvert -s clip.mp4 -p PresetAppleProRes422LPCM -o clip.mov` (or with ffmpeg:
  `ffmpeg -i clip.mp4 -c:v prores_ks -profile:v 3 clip.mov`).
- On the "binding one" cue, click any node to choose which glows red before recording.

## The two trees

- **Film notes' tree (default).** Growth question → Exports (labor demand) and People (labor
  supply) → External shocks, Production inputs, Coordination failures | Housing, Transport,
  Education, Security, Amenities. Every cue plays as the notes describe it.
- **Revised tree.** The structure the live tool now uses (cities.taimur.sh, a place's
  "4 Diagnosis" section, read 2026-11-30): six modules under demand, two under supply, and nine
  measures under three of them. The notes panel's "On the revised tree" lines say how each cue
  lands where the two trees differ. One thing is still open there: which revised module each of
  the script's three demand causes should light. They light in the tree's order for now.

## Changing things

| To change | Edit |
| --- | --- |
| A timecode, or which cues exist | `beats.ts`. Each stop has `time: "m:ss"`. Add `suggested: true` if the notes do not give that moment. |
| What a cue shows (camera, what is lit, greyed, in the corner) | `beats.ts`. Each stop's `state`; `StageState` at the top lists the options. |
| A node's name, or the nodes under a branch | `tree.ts`, the `SPECS` block. Layout follows by itself. |
| Sizes and spacing of the tree | `tree.ts`, the constants under `STAGE_W` (`BRANCH`, `MOD`, `MEAS`, `GROUP_GAP`). |
| Colours | `../styles/film-tree.css`, the `--ft-*` variables at the top (`--ft-demand`, `--ft-supply`, `--ft-bind`, and the key backgrounds under `data-bg`). |
| Animation speed and easing | `../styles/film-tree.css`: the camera is `.ft-tree` (0.95s), a node growing in is `.ft-card`, a connector drawing is `.ft-edge`, the 2 × 2's fold is `.ft-q`. |
| Camera framings | `TreeStage.tsx`, `makeCams`. |
| Skip-waits timing (hold 3s, land 1s early) | `usePlayback.ts`, `HOLD` and `LEAD`. |
| Where a recorded clip starts and ends (at its first cue and its out time, no handles) | `PlayerView.tsx`, `record`. |
| Which beats are joined into one clip (10 seconds apart or closer) | `beats.ts`, `JOIN`. |
| The margin around the whole tree | `TreeStage.tsx`, `SIDE`. |
| Recording format and quality | `recorder.ts`. |

How the pieces fit: `tree.ts` lays each tree out once in a 1280 × 720 stage. `beats.ts` says
what the stage shows at each cue and when. `TreeStage.tsx` draws one state; moving between
states is CSS transitions, so a cue only changes classes and the camera's transform.
`usePlayback.ts` is the clock. `PlayerView.tsx` is the player, `ScrollView.tsx` the manual
scroll view, `DecisionTreePage.tsx` the page around them.

After any change, check it:

```bash
npx tsc -p tsconfig.app.json --noEmit   # types (plain `tsc` checks nothing in this repo)
npm run build                           # the production build
```

Then play the video you changed, in both trees.

## Working with Claude

Point Claude at this folder and say what you want in the film's terms. It can find the rest
from this file. For example:

- "In Video 5, move the Security light from 1:05 to 1:06."
- "Rename 'Coordination failures' to 'Coordination problems' on the film tree."
- "Make the camera moves slower, about 1.3 seconds."
- "Add a cue at 0:45 in Video 4 that lights both branches."
- "On the revised tree, light Input intensity when the script says 'production inputs'."

Ask it to run the two checks above and to play the changed video before it says it is done.
`CLAUDE.md` in this folder carries the few rules it needs.

## Limits

- Recording needs Chrome or Edge on a computer.
- The picture is as large as the stage is on screen: there is no fixed 1080p or 4K export.
- Clips have a solid background (use a key colour to remove it). There is no transparent export.
- Scrubbing the timeline jumps between states; it does not scrub through a move frame by frame.
- On a phone the page works but the full tree is too small to read. It is made for a computer.
