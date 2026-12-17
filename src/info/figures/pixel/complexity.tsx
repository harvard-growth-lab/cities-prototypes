import { useState } from "react";
import { C, Fig, Key, Read, Seg, T, press } from "../kit";
import { listed } from "../engines";
import { CANDIDATES, IN_PLACE, LETTERS, OUTLOOKS, OUTLOOK_KEY, PRESETS, RACKS, WORDS, isLong, madeLook, outlookOf, reachLook, spells, type Rack, type TileLook, type Word, type WordLook } from "../letters";
import { NOTE, PixelStage } from "./PixelStage";
import { PAPER, Px, col, mix } from "./px";
import { ghost, object, type ObjectName } from "./things";

/* Complexity, the outlook index and feasibility, as pixel boards: the
   letters toy of ../letters.tsx (know-how as letters, products as words, a
   place can only make what it can spell) as the tiles and the made things
   of a small game.

   Until 2026-12-17 the three were set in a map of a works district, each
   product's works under its word. The user's call that day: "for complexity
   related terms, isometric map doesn't add much, so evaluate other ways of
   improving the styling of rough draft". So this is the rough draft's board
   (../pixel-draft/complexity.tsx: a rack of letters over the words, the
   short ones in one column and the long ones in the other) drawn finer,
   and what I judged weak in the draft put right:

   - the things made were a dozen pixels each, and a thing not yet made all
     but invisible. Each is now drawn as itself (./things.ts: a toaster with
     its toast, a forklift under its load), in colour once the place can
     spell it and a pale ghost of itself until then;
   - a tile was a flat square. It is a block with a face and a side, so a
     held letter stands up from the board and a missing one is an empty
     place in it; the rack is a tray the tiles sit in;
   - a letter was a few chunky pixels, hard to read in a missing tile. The
     letters are the site's own type, as every word over a pixel drawing is
     (./note.tsx), and a tile is large enough to press;
   - the shelf that showed the things a second time, smaller, is gone: a
     word's own thing lights up beside it.

   The words, the racks and what is read out are ../letters.tsx's own. Not a
   map, so the grid is narrower than a map's: fewer, larger pixels. */

const BW = 720;
/** how far a tile's side shows under its face */
const SIDE = 4;
/** the rack's tiles, and a word's: where the first stands, how far apart, how large a face */
const RACK = { x: 17, y: 34, pitch: 46, w: 42, h: 40 };
const TILE = { pitch: 40, w: 36, h: 34 };
/** the two columns of words: where each begins, and where a row's tiles begin after its thing */
const COL_X = [15, 300];
const THING = 76;
const HEAD_Y = 110;
const ROW0 = 122;
const ROW = 68;
const BOARD_H = ROW0 + 5 * ROW + 2;

const P = {
  teal: col("#255862"),
  deep: col("#183c43"),
  mid: col("#467e89"),
  soft: col("#a9c2c7"),
  softSide: col("#86a5ac"),
  white: col("#ffffff"),
  slot: col("#fbfcfc"),
  edge: col("#9aaab0"),
  mark: col("#d5dcde"),
  tray: col("#e3eaeb"),
  trayLip: col("#c3ccce"),
  orange: col("#e76565"),
  orangePale: col("#f3b4ad"),
  track: col("#e2e7e8"),
};

/** a block with its corners taken off: a face, and under it a side */
function block(px: Px, x: number, y: number, w: number, h: number, face: number, side: number) {
  const corner = (i: number, j: number, hh: number) => (i < 2 || i >= w - 2) && (j < 2 || j >= hh - 2) && Math.min(i, w - 1 - i) + Math.min(j, hh - 1 - j) < 2;
  for (let j = 0; j < h + SIDE; j++) for (let i = 0; i < w; i++) if (!corner(i, j, h + SIDE)) px.put(x + i, y + j, side, 0);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (!corner(i, j, h)) px.put(x + i, y + j, j === 1 && i > 1 && i < w - 2 ? mix(face, P.white, 0.28) : face, 0);
}
/** one letter tile, its corner at (x, y): held and in use, held in a word not yet spelled, missing, or the one
 *  letter a word still lacks */
function tile(px: Px, x: number, y: number, w: number, h: number, look: TileLook) {
  if (look === "on") block(px, x, y, w, h, P.teal, P.deep);
  else if (look === "part") block(px, x, y, w, h, P.soft, P.softSide);
  else if (look === "next") {
    block(px, x, y, w, h, P.orange, P.orangePale);
    for (let j = 2; j < h - 2; j++) for (let i = 2; i < w - 2; i++) px.put(x + i, y + j, P.white, 0);
  } else {
    /* an empty place in the board: a dotted edge, its floor a shade down at the top */
    const [x0, y0] = [x, y + SIDE];
    for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) px.put(x0 + i, y0 + j, j < 3 ? P.mark : P.slot, 0);
    for (let i = 2; i < w - 2; i++) if (i % 3 < 2) for (const j of [0, h - 1]) px.put(x0 + i, y0 + j, P.edge, 0);
    for (let j = 2; j < h - 2; j++) if (j % 3 < 2) for (const i of [0, w - 1]) px.put(x0 + i, y0 + j, P.edge, 0);
  }
}
/** the rack: the fifteen letters in a tray, the held ones standing in it */
function rack(px: Px, held: Rack) {
  const [x, y, w, h] = [RACK.x - 9, RACK.y - 8, (LETTERS.length - 1) * RACK.pitch + RACK.w + 18, RACK.h + SIDE + 17];
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const cut = Math.min(i, w - 1 - i) + Math.min(j, h - 1 - j) < 4;
      if (!cut) px.put(x + i, y + j, j >= h - 4 ? P.trayLip : j < 2 ? mix(P.tray, P.white, 0.6) : P.tray, 0);
    }
  LETTERS.forEach((ch, i) => tile(px, RACK.x + i * RACK.pitch, RACK.y, RACK.w, RACK.h, held.has(ch) ? "on" : "miss"));
}
/** where a word's row begins, and where its k-th tile stands */
const rowOf = (w: Word) => {
  const c = isLong(w) ? 1 : 0;
  return { x: COL_X[c], y: ROW0 + WORDS.filter((o) => isLong(o) === isLong(w)).indexOf(w) * ROW };
};
const TILE_DY = 18;
/** one word at (x, y): the thing it spells, then its tiles. A thing not made yet is a ghost of itself; a word
 *  that steps back is paler; a long word one letter short is ringed whole. */
function word(px: Px, x: number, y: number, w: Word, look: WordLook) {
  /* every word's thing is one of ./things.ts's objects, under the same name */
  const thing = object(w.key as ObjectName);
  const wide = THING + w.w.length * TILE.pitch;
  px.lay(thing, x + ((THING - 8 - thing.w) >> 1), y + TILE_DY + TILE.h + SIDE - thing.h, look.ghost ? ghost : undefined);
  [...w.w].forEach((ch, i) => tile(px, x + THING + i * TILE.pitch, y + TILE_DY, TILE.w, TILE.h, look.tile(ch)));
  if (look.dim) for (let j = y - 6; j < y + ROW - 6; j++) for (let i = x; i < x + wide; i++) if (px.d[j * px.w + i]) px.d[j * px.w + i] = mix(px.d[j * px.w + i], PAPER, 0.55);
  if (look.ring) {
    const [rx, ry, rw, rh] = [x + THING - 7, y + TILE_DY - 7, w.w.length * TILE.pitch + 10, TILE.h + SIDE + 14];
    for (let j = 0; j < rh; j++) for (let i = 0; i < rw; i++) if ((i < 3 || i >= rw - 3 || j < 3 || j >= rh - 3) && Math.min(i, rw - 1 - i) + Math.min(j, rh - 1 - j) > 2) px.put(rx + i, ry + j, P.orange, 1);
  }
}
/** a place's rack over the nine words: the short ones in one column, the long ones in the other */
function board(px: Px, held: Rack, look: (w: Word) => WordLook) {
  rack(px, held);
  for (const w of WORDS) word(px, rowOf(w).x, rowOf(w).y, w, look(w));
}

/* ---------- the letters, in the site's own type ---------- */

const INK: Record<TileLook, string> = { on: C.white, part: C.ink, miss: C.soft, next: C.orange };
/** the letter on a tile whose corner is at (x, y) on the grid: a part of its tile, so it is sized with the
 *  drawing (as the letters of ../letters.tsx's own tiles are) */
function Letter({ x, y, w, h, ch, look, dim }: { x: number; y: number; w: number; h: number; ch: string; look: TileLook; dim?: boolean }) {
  return (
    <text x={(x + w / 2) / NOTE} y={(y + (look === "miss" ? SIDE : 0) + h / 2) / NOTE} dy="0.36em" textAnchor="middle" fontSize={w / NOTE / 1.75} fontWeight={700} fill={INK[look]} opacity={dim ? 0.5 : 1} aria-hidden="true">
      {ch}
    </text>
  );
}
const RackLetters = ({ held }: { held: Rack }) => (
  <>
    {LETTERS.map((ch, i) => (
      <Letter key={ch} x={RACK.x + i * RACK.pitch} y={RACK.y} w={RACK.w} h={RACK.h} ch={ch} look={held.has(ch) ? "on" : "miss"} />
    ))}
  </>
);
const WordLetters = ({ w, x, y, look }: { w: Word; x: number; y: number; look: WordLook }) => (
  <>
    {[...w.w].map((ch, i) => (
      <Letter key={i} x={x + THING + i * TILE.pitch} y={y + TILE_DY} w={TILE.w} h={TILE.h} ch={ch} look={look.tile(ch)} dim={look.dim} />
    ))}
  </>
);
/** everything a board says in words: what its rack is, its two columns, every letter */
function Words({ over, held, look }: { over: string; held: Rack; look: (w: Word) => WordLook }) {
  return (
    <>
      <T x={RACK.x / NOTE - 3} y={7} soft>
        {over}
      </T>
      <T x={COL_X[0] / NOTE} y={HEAD_Y / NOTE} soft>
        Short words: simple
      </T>
      <T x={COL_X[1] / NOTE} y={HEAD_Y / NOTE} soft>
        Long words: complex
      </T>
      <RackLetters held={held} />
      {WORDS.map((w) => (
        <WordLetters key={w.w} w={w} x={rowOf(w).x} y={rowOf(w).y} look={look(w)} />
      ))}
    </>
  );
}
/** a board is painted again when what it shows changes: the letters held, and which board it is */
const stampOf = (held: Rack, kind: string) => kind + LETTERS.map((ch) => (held.has(ch) ? ch : "")).join("");

/* ---------- Complexity: the rack to press ---------- */

const same = (a: Rack, b: Rack) => a.size === b.size && [...a].every((ch) => b.has(ch));

/** the idea of it: the more letters a place holds, the more words it spells, and the long ones come last */
export function PxLetters() {
  const [held, setHeld] = useState<Rack>(RACKS.few);
  const toggle = (ch: string) =>
    setHeld((h) => {
      const next = new Set(h);
      if (next.has(ch)) next.delete(ch);
      else next.add(ch);
      return next;
    });
  const made = WORDS.filter((w) => spells(w, held));
  const longLeft = WORDS.some((w) => isLong(w) && !spells(w, held));
  const look = (w: Word) => madeLook(w, held);
  return (
    <Fig>
      <Seg label="Letters held" value={PRESETS.find(([k]) => same(RACKS[k], held))?.[0] ?? ""} options={PRESETS} onChange={(k) => k && setHeld(RACKS[k])} />
      <PixelStage
        h={BOARD_H}
        w={BW}
        stamp={stampOf(held, "made")}
        paint={(px) => board(px, held, look)}
        label={`Fifteen letters, each a kind of know-how, and nine products spelled with them. With the letters held the place can spell ${made.length ? listed(made.map((w) => w.say)) : "none of them"}.`}
      >
        <Words over="A place’s know-how, as letters: press one" held={held} look={look} />
        {LETTERS.map((ch, i) => (
          <rect key={ch} x={(RACK.x + i * RACK.pitch) / NOTE} y={RACK.y / NOTE} width={RACK.w / NOTE} height={(RACK.h + SIDE) / NOTE} fill="transparent" {...press(() => toggle(ch))} aria-label={`${ch}: ${held.has(ch) ? "held" : "not held"}`} aria-pressed={held.has(ch)} />
        ))}
      </PixelStage>
      <Read>
        {!made.length
          ? "These letters spell nothing yet. Press a letter to add it."
          : !longLeft
            ? "With every letter in hand the place can spell every word. The long ones came last: they need nearly every letter at once."
            : `A place can only make what it can spell: with these letters, ${listed(made.map((w) => w.say))}. Long words need more letters at once, so fewer places can spell them.`}
      </Read>
    </Fig>
  );
}

/* ---------- Complexity Outlook Index: what is one letter away ---------- */

/** two places that hold the same number of letters: what each is one letter from */
export function PxOutlook() {
  const [i, setI] = useState(0);
  const held = OUTLOOKS[i].held;
  const look = (w: Word) => reachLook(w, held);
  return (
    <Fig>
      <Seg label="Place" value={String(i)} options={OUTLOOKS.map((o, k) => [String(k), o.name] as const)} onChange={(v) => setI(+v)} />
      <PixelStage h={BOARD_H} w={BW} stamp={stampOf(held, "reach")} paint={(px) => board(px, held, look)} label={`A place's know-how as letters, and the products it is one letter from. ${outlookOf(held)}`}>
        <Words over="What the place knows how to do" held={held} look={look} />
      </PixelStage>
      <Key items={OUTLOOK_KEY} />
      <Read>{outlookOf(held)} Both places hold the same number of letters; what differs is which ones.</Read>
    </Fig>
  );
}

/* ---------- Feasibility: the letters already in hand ---------- */

const FROW = 76;
const FEAS_H = ROW0 + 3 * FROW - 8;
/** a place's rack and three products it could take up: the tiles of each that the place already holds are solid,
 *  and a bar under them is as full as the word is */
export function PxFeasible() {
  const held = RACKS.place;
  const look = (): WordLook => ({ tile: (ch) => (held.has(ch) ? "on" : "miss"), ghost: true });
  const paint = (px: Px) => {
    rack(px, held);
    CANDIDATES.forEach((w, r) => {
      const [x, y] = [COL_X[0], ROW0 + r * FROW];
      word(px, x, y, w, look());
      /* how much of the word is in hand, as a bar: a pixel for a pixel of its tiles */
      const full = w.w.length * TILE.pitch - (TILE.pitch - TILE.w);
      const have = [...w.w].filter((ch) => held.has(ch)).length;
      px.rect(x + THING, y + TILE_DY + TILE.h + SIDE + 6, full, 5, P.track, 0);
      px.rect(x + THING, y + TILE_DY + TILE.h + SIDE + 6, Math.round((full * have) / w.w.length), 5, P.mid, 0);
    });
  };
  return (
    <Fig>
      <PixelStage h={FEAS_H} w={BW} paint={paint} label="A place's know-how as letters, and three products it could start making: it holds most of the letters robots need, about half of those clocks need and few of those forklifts need">
        <T x={RACK.x / NOTE - 3} y={7} soft>
          What the place already knows how to do
        </T>
        <T x={COL_X[0] / NOTE} y={HEAD_Y / NOTE} soft>
          Three products it could take up
        </T>
        <RackLetters held={held} />
        {CANDIDATES.map((w, r) => (
          <g key={w.w}>
            <WordLetters w={w} x={COL_X[0]} y={ROW0 + r * FROW} look={look()} />
            <T x={BW / NOTE} y={(ROW0 + r * FROW + TILE_DY + TILE.h / 2) / NOTE + 3} a="end" soft>
              {IN_PLACE[r]}
            </T>
          </g>
        ))}
      </PixelStage>
      <Read>A solid tile is know-how the place already holds. The more of a product’s tiles are solid, the more feasible it is: robots lack one letter, forklifts most of theirs.</Read>
    </Fig>
  );
}
