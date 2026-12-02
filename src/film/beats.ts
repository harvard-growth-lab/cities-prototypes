/* The film's cues for the decision tree: what the stage shows, and when.

   THIS IS THE FILE TO EDIT when a timecode moves or a cue changes.

   Source: filmnotes.xlsx, first sheet ("ROUND 2 - VISUALS (CLEAN CUT)") —
   the rows whose edit note is marked DECISION TREE (89, 102, 124), the one
   that folds the 2 × 2 back into it (98), and the rows that animate the same
   asset between them (the top fork, 90; the branch splitting, 105 and 126;
   the mini-map's current node, 106 / 111 / 114 / 116; the binding one, 119).

   A BEAT is one row (or one run of rows) of the notes and carries one
   caption: `note` is the sheet's edit note, word for word; `time` is its
   clean-cut timecode range and `cue` its transcript cue.

   A STOP is one state of the stage inside a beat, and the moment it starts.
   `time` is a timecode in that video's clean cut ("m:ss", or "m:ss.s").
   Where the notes name the moment ("left branch at 0:33", or the start of a
   row's range) the time is theirs. Where they give only a range, the page
   places the stop inside it and marks it `suggested: true` — shown with a
   "~" — so it is plain which timings are the film's and which are ours.
   The first-cut timecodes "may shift" (the sheet says so): change them here.

   Playing a video runs its clock; a stop takes the stage when the clock
   reaches its time, and CSS plays the move from the state before
   (src/styles/film-tree.css). Before a video's first stop the stage shows
   that video's `initial` state.

   There are two sets, one per tree (tree.ts). "film" is the default: the
   tree the notes describe, so every cue plays as written — five nodes under
   supply, three under demand. "revised" plays the same cues on the tool's
   revised structure, and its `revised` line says how a cue lands where the
   two trees differ. `how` is said on both: where a note leaves the drawing
   open, what this page does with it. */

import { TREES, type MatrixState, type Side, type TreeVariant } from "./tree";

export type CamId =
  | "root"
  | "tree"
  | "lineup"
  | "topfork"
  | "supply"
  | "supplyDeep"
  | "demand"
  | "demandDeep"
  | "mini";

export interface StageState {
  /** how much of the tree has grown */
  root: boolean;
  fork: boolean;
  modules: boolean;
  /** the measures under a module show once its branch has split (the
   *  revised tree only: the film's has none) */
  measures: Side | null;
  cam: CamId;
  /** what stands back: a whole branch, or everything under the first fork */
  dim: Side | "lower" | null;
  lit: string[];
  /** the node that has just lit */
  focus: string | null;
  lineup: boolean;
  matrix: MatrixState | null;
  /** the mini-map's current node, while the tree is in the corner */
  mini: string | null;
  /** one node glows as the binding one (which one is the page's to say) */
  binding: boolean;
}

export type VideoId = 4 | 5 | 6;

export interface Stop {
  id: string;
  label: string;
  /** when it starts, as a timecode in its video's clean cut */
  time: string;
  /** the notes give only the row's range: this moment inside it is ours */
  suggested?: boolean;
  state: StageState;
}

export interface Beat {
  id: string;
  video: VideoId;
  videoTitle: string;
  /** the sheet's row(s) */
  rows: string;
  /** the row's clean-cut range, as the sheet writes it */
  time: string;
  cue: string;
  title: string;
  note: string;
  how?: string;
  revised?: string;
  stops: Stop[];
}

const BASE: StageState = {
  root: true,
  fork: true,
  modules: true,
  measures: null,
  cam: "tree",
  dim: null,
  lit: [],
  focus: null,
  lineup: false,
  matrix: null,
  mini: null,
  binding: false,
};
const S = (patch: Partial<StageState>): StageState => ({ ...BASE, ...patch });

/* Video 5 lives on the supply branch, Video 6 on the demand branch */
const SUPPLY = S({ dim: "demand", lit: ["supply"] });
const DEMAND = S({ dim: "supply", lit: ["demand"] });

/** what is on the stage before a video's first cue: nothing in Video 4 (the
 *  tree grows from its top node), the whole tree in Videos 5 and 6 (they
 *  open by going down one of its branches) */
const VIDEOS: { id: VideoId; title: string; initial: StageState }[] = [
  { id: 4, title: "The Decision Tree", initial: S({ root: false, fork: false, modules: false }) },
  { id: 5, title: "When Supply Binds", initial: S({}) },
  { id: 6, title: "When Demand Binds", initial: S({}) },
];
const TITLE = Object.fromEntries(VIDEOS.map((v) => [v.id, v.title])) as Record<VideoId, string>;

function beatsFor(variant: TreeVariant): Beat[] {
  const tree = TREES[variant];
  const film = variant === "film";
  /* the measures exist on the revised tree only */
  const measures = (side: Side): Side | null => (tree.measuresOf(side).length ? side : null);
  const supplySplit = (lit: string[], focus: string | null = lit[lit.length - 1] ?? null): StageState => ({
    ...SUPPLY,
    cam: "supplyDeep",
    measures: measures("supply"),
    lit: ["supply", ...lit],
    focus,
  });
  const demandSplit = (lit: string[], focus: string | null = null): StageState => ({
    ...DEMAND,
    cam: "demandDeep",
    measures: measures("demand"),
    lit: ["demand", ...lit],
    focus,
  });
  const supplyMini = (current: string): StageState => ({
    ...SUPPLY,
    cam: "mini",
    measures: measures("supply"),
    lit: tree.subtreeOf("supply"),
    mini: current,
  });
  const supplyAll = tree.subtreeOf("supply").filter((id) => id !== "supply");

  /* The supply branch lights in the order the script names its nodes, at
     the times the notes give (row 105). On the film's tree those are its
     five nodes. On the revised one Transport is Job access, Security is
     Crime, and "other amenities" is Amenities with the two measures the
     script does not name. */
  const SUPPLY_ORDER: [id: string, label: string, time: string, lights: string[]][] = film
    ? [
        ["housing", "Housing", "0:58", ["housing"]],
        ["transport", "Transport", "1:00", ["transport"]],
        ["education", "Education", "1:03", ["education"]],
        ["security", "Security", "1:05", ["security"]],
        ["amenities", "Amenities", "1:07", ["amenities"]],
      ]
    : [
        ["housing", "Housing", "0:58", ["housing"]],
        ["transport", "Transport → Job access", "1:00", ["access"]],
        ["education", "Education", "1:03", ["education"]],
        ["security", "Security → Crime", "1:05", ["crime"]],
        ["amenities", "Amenities", "1:07", ["climate", "vitality", "amenity"]],
      ];
  /* the mini-map's four moments (rows 106, 111, 114, 116) */
  const MAP_ORDER: [id: string, label: string, time: string, node: string][] = film
    ? [
        ["housing", "Housing", "1:16", "housing"],
        ["transport", "Transport", "3:10", "transport"],
        ["education", "Education", "3:40", "education"],
        ["security", "Security", "4:18", "security"],
      ]
    : [
        ["housing", "Housing", "1:16", "housing"],
        ["transport", "Transport → Job access", "3:10", "access"],
        ["education", "Education", "3:40", "education"],
        ["security", "Security → Crime", "4:18", "crime"],
      ];
  /* The demand branch: the script's three causes on the film's tree; on the
     revised one its six modules in the tree's order, each with its
     measures. The notes time the row (0:34–0:45), not its nodes, so every
     one of these moments is suggested: spread through the line as it is
     spoken. */
  const DEMAND_ORDER: [id: string, label: string, time: string, lights: string[]][] = film
    ? [
        ["external", "External shocks", "0:36", ["external"]],
        ["inputs", "Production inputs", "0:39", ["inputs"]],
        ["coordination", "Coordination failures", "0:42", ["coordination"]],
      ]
    : [
        ["place", "The place against its metro", "0:35.5", ["place"]],
        ["metro", "The metro’s industries", "0:37", ["metro"]],
        ["complexity", "Complexity", "0:38.5", ["complexity"]],
        ["firms", "Firm creation", "0:40", ["firms"]],
        ["innovation", "Innovation", "0:41.5", ["innovation", "publications", "patents"]],
        ["inputs", "Input intensity", "0:43", ["inputs", "water", "electricity"]],
      ];

  return [
    {
      id: "grow",
      video: 4,
      videoTitle: TITLE[4],
      rows: "row 89",
      time: "0:06–0:23",
      cue: "“...a nested set of questions... a set of suspects...”",
      title: "The tree grows, then its leaves line up",
      note: "DECISION TREE (master asset for 4, 5, 6). The tree grows from the top node “Growth question.” At 0:17 the leaf nodes become a lineup of suspects with question marks.",
      revised: "The leaves here are the revised tree’s eight modules: six under demand, two under supply.",
      stops: [
        { id: "grow-root", label: "Top node", time: "0:06", state: S({ fork: false, modules: false, cam: "root" }) },
        { id: "grow-fork", label: "First fork", time: "0:09", suggested: true, state: S({ modules: false }) },
        { id: "grow-leaves", label: "Leaves", time: "0:12", suggested: true, state: S({}) },
        { id: "grow-suspects", label: "Line-up of suspects", time: "0:17", state: S({ cam: "lineup", lineup: true }) },
      ],
    },
    {
      id: "fork",
      video: 4,
      videoTitle: TITLE[4],
      rows: "row 90",
      time: "0:23–0:51",
      cue: "“...the first fork... Is it the market for exports or is it the market for the supply of labor?”",
      title: "The top fork lights, one branch at a time",
      note: "Top fork highlights: left branch “Exports (labor demand)” at 0:33, right branch “People (labor supply)” at 0:40.",
      stops: [
        { id: "fork-top", label: "The first fork", time: "0:23", state: S({ cam: "topfork", dim: "lower" }) },
        {
          id: "fork-left",
          label: "Left branch: Exports",
          time: "0:33",
          state: S({ cam: "topfork", dim: "lower", lit: ["demand"], focus: "demand" }),
        },
        {
          id: "fork-right",
          label: "Right branch: People",
          time: "0:40",
          state: S({ cam: "topfork", dim: "lower", lit: ["demand", "supply"], focus: "supply" }),
        },
      ],
    },
    {
      id: "fold",
      video: 4,
      videoTitle: TITLE[4],
      rows: "row 98",
      time: "3:51–4:00",
      cue: "“So four quadrants, four very different situations.”",
      title: "The 2 × 2 folds back into the tree",
      note: "Full 2x2 with all four insets visible, then the matrix folds back into the decision tree to set up Videos 5 and 6.",
      how: "The fold sorts the quadrants by market: the two export shocks go to Exports, the other two to People.",
      stops: [
        {
          id: "fold-matrix",
          label: "Full 2 × 2",
          time: "3:51",
          state: S({ root: false, fork: false, modules: false, matrix: "full" }),
        },
        { id: "fold-sorted", label: "Sorted by market", time: "3:54", suggested: true, state: S({ modules: false, matrix: "sorted" }) },
        {
          id: "fold-tree",
          label: "Folded into the tree",
          time: "3:56",
          suggested: true,
          state: S({ matrix: "dealt", lit: ["demand", "supply"] }),
        },
      ],
    },
    {
      id: "supply-zoom",
      video: 5,
      videoTitle: TITLE[5],
      rows: "row 102",
      time: "0:00–0:21",
      cue: "“So let’s now dig deeper into the supply side.”",
      title: "Down the supply branch, then into the corner",
      note: "DECISION TREE: zoom down the “People (labor supply)” branch; the demand branch greys out. Then shrink the tree to a corner mini-map that stays on screen through the video, highlighting the current node.",
      stops: [
        { id: "supply-zoom", label: "Zoom down the branch", time: "0:00", state: { ...SUPPLY, cam: "supply", focus: "supply" } },
        { id: "supply-mini", label: "Corner mini-map", time: "0:12", suggested: true, state: { ...SUPPLY, cam: "mini", mini: "supply" } },
      ],
    },
    {
      id: "supply-split",
      video: 5,
      videoTitle: TITLE[5],
      rows: "row 105",
      time: "0:56–1:10",
      cue: "“First, housing. Second, transportation... education... security... other amenities.”",
      title: "The supply branch splits, each node lighting as named",
      note: "The supply branch splits into five sub-nodes, each lighting as named: Housing (0:58), Transport (1:00), Education (1:03), Security (1:05), Amenities (1:07).",
      revised:
        "The revised branch splits in two, Housing and Amenities, and Amenities into five measures. Transport lights Job access, Security lights Crime, and “other amenities” lights Amenities with the two left over.",
      stops: [
        { id: "supply-split", label: "The branch splits", time: "0:56", state: supplySplit([], null) },
        ...SUPPLY_ORDER.map(([id, label, time], i): Stop => ({
          id: `supply-${id}`,
          label,
          time,
          state: supplySplit(
            SUPPLY_ORDER.slice(0, i + 1).flatMap(([, , , lights]) => lights),
            SUPPLY_ORDER[i][3][SUPPLY_ORDER[i][3].length - 1],
          ),
        })),
      ],
    },
    {
      id: "supply-map",
      video: 5,
      videoTitle: TITLE[5],
      rows: "rows 106, 111, 114, 116",
      time: "1:16–4:18",
      cue: "“First, let’s deal with housing.”",
      title: "The mini-map follows the current node",
      note: "Mini-map: Housing node active. Mini-map: Transport node active. Mini-map: Education node active. Mini-map: Security node active.",
      revised: "Transport is Job access on the revised tree; Security is Crime.",
      stops: MAP_ORDER.map(([id, label, time, node]): Stop => ({ id: `map-${id}`, label, time, state: supplyMini(node) })),
    },
    {
      id: "supply-binding",
      video: 5,
      videoTitle: TITLE[5],
      rows: "row 119",
      time: "5:25–5:41",
      cue: "“...a source of information to where does your city face challenges...”",
      title: film ? "All five nodes on screen; one glows red" : "Every node on screen; one glows red",
      note: "All five nodes on screen; one glows red as “the binding one” (illustrative).",
      how: "Which node is red is illustrative: click any node to move it.",
      revised: "Seven nodes on the revised branch.",
      stops: [
        { id: "binding-all", label: "All nodes on screen", time: "5:25", state: supplySplit(supplyAll, null) },
        {
          id: "binding-one",
          label: "The binding one",
          time: "5:31",
          suggested: true,
          state: { ...supplySplit(supplyAll, null), binding: true },
        },
      ],
    },
    {
      id: "demand-zoom",
      video: 6,
      videoTitle: TITLE[6],
      rows: "row 124",
      time: "0:04–0:22",
      cue: "“Now let’s dig deeper onto the oxygen side...”",
      title: "Down the demand branch; the mini-map stays",
      note: "DECISION TREE: zoom down the “Exports (labor demand)” branch; the supply branch greys out. Corner mini-map persists, as in Video 5.",
      stops: [
        { id: "demand-zoom", label: "Zoom down the branch", time: "0:04", state: { ...DEMAND, cam: "demand", focus: "demand" } },
        { id: "demand-mini", label: "Corner mini-map", time: "0:14", suggested: true, state: { ...DEMAND, cam: "mini", mini: "demand" } },
      ],
    },
    {
      id: "demand-split",
      video: 6,
      videoTitle: TITLE[6],
      rows: "row 126",
      time: "0:34–0:45",
      cue: "“External shocks, production inputs and coordination failures.”",
      title: film
        ? "The demand branch splits, each node lighting as named"
        : "The demand branch splits, each node lighting in turn",
      note: "The demand branch splits into three sub-nodes, lighting as named.",
      revised:
        "The revised branch has six modules, two with measures of their own, where the script names three causes. They light here in the tree’s order; which module each cause lights is still to settle.",
      stops: [
        { id: "demand-split", label: "The branch splits", time: "0:34", state: demandSplit([]) },
        ...DEMAND_ORDER.map(([id, label, time], i): Stop => ({
          id: `demand-${id}`,
          label,
          time,
          suggested: true,
          state: demandSplit(
            DEMAND_ORDER.slice(0, i + 1).flatMap(([, , , lights]) => lights),
            id,
          ),
        })),
      ],
    },
  ];
}

/* ---------- timecodes ---------- */

/** "1:07" → 67, "0:35.5" → 35.5 */
export function seconds(time: string): number {
  const [m, s] = time.trim().split(":");
  return Number(m) * 60 + Number(s);
}
/** 67 → "1:07" (whole seconds: the notes' grain) */
export function timecode(t: number): string {
  const s = Math.max(0, Math.floor(t + 1e-6));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
/** a stop's time as the page shows it: "~" marks one the notes do not give */
export const stopTime = (s: Stop) => (s.suggested ? "~" : "") + s.time;

/** how long a beat stays after its last stop begins, if the notes' range
 *  ends sooner: the move has to finish and be seen */
const TAIL = 3;
/** beats this many seconds apart or closer are recorded as one clip, so the
 *  editor is not handed a cut where the tree simply carries on */
export const JOIN = 10;

/* ---------- the two films, flattened and timed ---------- */

/** a stop that knows its beat (b: the beat's index, j: its own inside it),
 *  its video (v: the video's index) and its time in seconds (t) */
export type FlatStop = Stop & { beat: Beat; b: number; j: number; v: number; t: number };
/** a beat with the seconds it runs from and to in its video */
export type TimedBeat = Beat & { b: number; from: number; to: number };
/** what is recorded as one file: a beat, or a run of beats with no more
 *  than JOIN seconds between one and the next */
export interface Clip {
  from: number;
  to: number;
  beats: TimedBeat[];
}

export interface FilmVideo {
  id: VideoId;
  title: string;
  initial: StageState;
  beats: TimedBeat[];
  clips: Clip[];
  stops: FlatStop[];
  /** the index, among ALL the film's stops, of this video's first */
  first: number;
  /** the end of its last beat */
  duration: number;
}

export interface Film {
  beats: Beat[];
  /** every stop in order */
  stops: FlatStop[];
  videos: FilmVideo[];
}

const makeFilm = (variant: TreeVariant): Film => {
  const beats = beatsFor(variant);
  const vIndex = (id: VideoId) => VIDEOS.findIndex((v) => v.id === id);
  const stops: FlatStop[] = beats.flatMap((beat, b) =>
    beat.stops.map((stop, j) => ({ ...stop, beat, b, j, v: vIndex(beat.video), t: seconds(stop.time) })),
  );
  const videos: FilmVideo[] = VIDEOS.map((video, v) => {
    const own = stops.filter((s) => s.v === v);
    const timed: TimedBeat[] = beats
      .map((beat, b) => ({ beat, b }))
      .filter(({ beat }) => beat.video === video.id)
      .map(({ beat, b }) => {
        const mine = own.filter((s) => s.b === b);
        const rangeEnd = seconds(beat.time.split("–")[1] ?? beat.time);
        return { ...beat, b, from: mine[0].t, to: Math.max(rangeEnd, mine[mine.length - 1].t + TAIL) };
      });
    const clips: Clip[] = [];
    timed.forEach((beat) => {
      const last = clips[clips.length - 1];
      if (last && beat.from - last.to <= JOIN) {
        last.to = Math.max(last.to, beat.to);
        last.beats.push(beat);
      } else clips.push({ from: beat.from, to: beat.to, beats: [beat] });
    });
    return {
      ...video,
      beats: timed,
      clips,
      stops: own,
      first: stops.findIndex((s) => s.v === v),
      duration: timed[timed.length - 1].to,
    };
  });
  return { beats, stops, videos };
};
export const FILMS: Record<TreeVariant, Film> = { film: makeFilm("film"), revised: makeFilm("revised") };

export const stopIndex = (variant: TreeVariant, id: string | null) =>
  id ? FILMS[variant].stops.findIndex((s) => s.id === id) : -1;

/** the stop a video is on at `clock`: the last one that has started, as its
 *  index among the video's stops (-1: none yet, the video's initial state) */
export function stopAt(video: FilmVideo, clock: number): number {
  let i = -1;
  while (i + 1 < video.stops.length && video.stops[i + 1].t <= clock + 1e-6) i++;
  return i;
}

/** the stop on the other tree that stands where stop `i` of `from` stands:
 *  the same stop if it has one, else the same place in the same beat */
export function sameStop(from: TreeVariant, i: number, to: TreeVariant): number {
  const here = FILMS[from].stops[i];
  const there = FILMS[to];
  if (!here) return 0;
  const exact = there.stops.findIndex((s) => s.id === here.id);
  if (exact >= 0) return exact;
  const beat = there.beats[here.b];
  return there.stops.findIndex((s) => s.b === here.b && s.j === Math.min(here.j, beat.stops.length - 1));
}

/** the node that glows red when nothing else has been picked: illustrative,
 *  as the notes say. Housing is on both trees. */
export const DEFAULT_BINDING = "housing";
