import { useState } from "react";
import { Fig, Key, Read, Seg, T, press } from "../kit";
import { listed } from "../engines";
import { CANDIDATES, IN_PLACE, LETTERS, OUTLOOKS, OUTLOOK_KEY, PRESETS, RACKS, WORDS, isLong, madeLook, outlookOf, reachLook, spells, type Rack, type TileLook, type Word, type WordLook } from "../letters";
import { PixelStage } from "./PixelStage";
import { P, THINGS, ghost } from "./art";
import { PX_W, Px, mix } from "./px";

/* Complexity, the outlook index and feasibility, as pixel boards: the
   letters toy of ../letters.tsx (know-how as letters, products as words, a
   place can only make what it can spell) drawn as the tiles and the made
   things of a small game. The words, the racks and what is read out are
   that file's own: only the drawing is new. */

/** a tile is this wide and tall, and tiles stand this far apart */
const TW = 11;
const TH = 13;
const PITCH = 12;

/** one letter tile, its corner at (x, y): held and in use, held in a word not yet spelled, missing, or the one
 *  letter a word still lacks */
function tile(px: Px, x: number, y: number, ch: string, look: TileLook) {
  if (look === "on") {
    px.pill(x, y, TW, TH, P.teal);
    px.rect(x + 1, y + TH - 1, TW - 2, 1, P.deep);
    px.text(ch, x + 3, y + 3, P.white);
  } else if (look === "part") {
    px.pill(x, y, TW, TH, P.soft);
    px.rect(x + 1, y + TH - 1, TW - 2, 1, P.mid);
    px.text(ch, x + 3, y + 3, P.ink);
  } else if (look === "next") {
    px.pill(x, y, TW, TH, P.white, P.orange);
    px.frame(x + 1, y + 1, TW - 2, TH - 2, P.orangePale);
    px.text(ch, x + 3, y + 3, P.orangeDeep);
  } else {
    /* an empty place: a dotted edge */
    px.pill(x, y, TW, TH, P.white);
    for (let i = 1; i < TW - 1; i += 2) {
      px.set(x + i, y, P.edge);
      px.set(x + i, y + TH - 1, P.edge);
    }
    for (let j = 1; j < TH - 1; j += 2) {
      px.set(x, y + j, P.edge);
      px.set(x + TW - 1, y + j, P.edge);
    }
    px.text(ch, x + 3, y + 3, P.mark);
  }
}
/** the rack: the fifteen letters on a tray, the held ones solid */
const RACK_Y = 13;
function rack(px: Px, held: Rack) {
  px.pill(0, RACK_Y - 2, LETTERS.length * PITCH + 3, TH + 5, P.tintDeep);
  px.rect(1, RACK_Y + TH + 2, LETTERS.length * PITCH + 1, 1, P.mark);
  LETTERS.forEach((ch, i) => tile(px, 2 + i * PITCH, RACK_Y, ch, held.has(ch) ? "on" : "miss"));
}
/** one word: the thing it spells, then its tiles. A thing not made yet is a ghost; a word that steps back is
 *  paler; a long word one letter short is ringed whole. */
function word(px: Px, x: number, y: number, w: Word, look: WordLook) {
  px.blit(THINGS[w.key], x, y, false, look.ghost ? ghost : undefined);
  [...w.w].forEach((ch, i) => tile(px, x + 17 + i * PITCH, y, ch, look.tile(ch)));
  if (look.dim) for (let j = -1; j < TH + 1; j++) for (let i = 0; i < 17 + w.w.length * PITCH; i++) px.set(x + i, y + j, mix(px.get(x + i, y + j) || P.paper, P.paper, 0.5));
  if (look.ring) {
    px.frame(x + 15, y - 2, w.w.length * PITCH + 3, TH + 4, P.orange);
    px.set(x + 15, y - 2, 0);
  }
}
const COLS = [WORDS.filter((w) => !isLong(w)), WORDS.filter(isLong)];
const COL_X = [0, 96];
const HEAD_Y = 41;
const ROW0 = 46;
const ROW = 17;
const BOARD_H = ROW0 + 5 * ROW + 1;

/** a place's rack over the nine words: the short ones in one column, the long ones in the other */
function board(px: Px, held: Rack, look: (w: Word) => WordLook) {
  rack(px, held);
  COLS.forEach((list, c) => list.forEach((w, r) => word(px, COL_X[c], ROW0 + r * ROW, w, look(w))));
}
const Heads = ({ over }: { over: string }) => (
  <>
    <T x={0} y={8} soft>
      {over}
    </T>
    <T x={COL_X[0]} y={HEAD_Y} soft>
      Short words: simple
    </T>
    <T x={COL_X[1]} y={HEAD_Y} soft>
      Long words: complex
    </T>
  </>
);

/* ---------- Complexity: the rack to press ---------- */

const same = (a: Rack, b: Rack) => a.size === b.size && [...a].every((ch) => b.has(ch));
/** the shelf what a place makes stands on, at the board's right */
const SHELF_X = 216;
function shelf(px: Px, made: readonly Word[]) {
  for (let r = 0; r < 3; r++) {
    const y = ROW0 + 16 + r * 24;
    px.rect(SHELF_X, y, PX_W - SHELF_X, 2, P.wood);
    px.rect(SHELF_X, y + 2, PX_W - SHELF_X, 1, P.brown);
  }
  px.rect(SHELF_X, ROW0 - 4, 2, 72, P.woodPale);
  px.rect(PX_W - 2, ROW0 - 4, 2, 72, P.woodPale);
  WORDS.forEach((w, k) => {
    const s = THINGS[w.key];
    const on = made.includes(w);
    px.blit(s, SHELF_X + 6 + (k % 3) * 22, ROW0 + 16 + Math.floor(k / 3) * 24 - s.h, false, on ? undefined : ghost);
  });
}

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
  return (
    <Fig>
      <Seg label="Letters held" value={PRESETS.find(([k]) => same(RACKS[k], held))?.[0] ?? ""} options={PRESETS} onChange={(k) => k && setHeld(RACKS[k])} />
      <PixelStage
        h={BOARD_H}
        paint={(px) => {
          board(px, held, (w) => madeLook(w, held));
          shelf(px, made);
        }}
        label={`Fifteen letters, each a kind of know-how, and nine products spelled with them. With the letters held the place can spell ${made.length ? listed(made.map((w) => w.say)) : "none of them"}.`}
      >
        <Heads over="A place’s know-how, as letters: press one" />
        <T x={PX_W} y={HEAD_Y} a="end" soft>
          What it makes
        </T>
        {LETTERS.map((ch, i) => (
          <rect key={ch} x={2 + i * PITCH} y={RACK_Y} width={TW} height={TH} fill="transparent" {...press(() => toggle(ch))} aria-label={`${ch}: ${held.has(ch) ? "held" : "not held"}`} aria-pressed={held.has(ch)} />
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
  return (
    <Fig>
      <Seg label="Place" value={String(i)} options={OUTLOOKS.map((o, k) => [String(k), o.name] as const)} onChange={(v) => setI(+v)} />
      <PixelStage h={BOARD_H} paint={(px) => board(px, held, (w) => reachLook(w, held))} label={`A place's know-how as letters, and the products it is one letter from. ${outlookOf(held)}`}>
        <Heads over="What the place knows how to do" />
      </PixelStage>
      <Key items={OUTLOOK_KEY} />
      <Read>{outlookOf(held)} Both places hold the same number of letters; what differs is which ones.</Read>
    </Fig>
  );
}

/* ---------- Feasibility: the letters already in hand ---------- */

const FROW = 22;
const FEAS_H = ROW0 + 3 * FROW;
/** a place's rack and three products it could take up: the tiles of each that the place already holds are solid,
 *  and a bar under them is as full as the word is */
export function PxFeasible() {
  const held = RACKS.place;
  const paint = (px: Px) => {
    rack(px, held);
    CANDIDATES.forEach((w, r) => {
      const y = ROW0 + r * FROW;
      px.blit(THINGS[w.key], 0, y, false, ghost);
      [...w.w].forEach((ch, k) => tile(px, 17 + k * PITCH, y, ch, held.has(ch) ? "on" : "miss"));
      /* how much of the word is in hand, as a bar: a pixel for a pixel of its tiles */
      const full = w.w.length * PITCH - 1;
      const have = [...w.w].filter((ch) => held.has(ch)).length;
      px.rect(17, y + TH + 2, full, 2, P.track);
      px.rect(17, y + TH + 2, Math.round((full * have) / w.w.length), 2, P.mid);
    });
  };
  return (
    <Fig>
      <PixelStage h={FEAS_H} paint={paint} label="A place's know-how as letters, and three products it could start making: it holds most of the letters robots need, about half of those clocks need and few of those forklifts need">
        <T x={0} y={8} soft>
          What the place already knows how to do
        </T>
        <T x={0} y={HEAD_Y} soft>
          Three products it could take up
        </T>
        {CANDIDATES.map((w, r) => (
          <T key={w.w} x={PX_W} y={ROW0 + r * FROW + 10} a="end" soft>
            {IN_PLACE[r]}
          </T>
        ))}
      </PixelStage>
      <Read>A solid tile is know-how the place already holds. The more of a product’s tiles are solid, the more feasible it is: robots lack one letter, forklifts most of theirs.</Read>
    </Fig>
  );
}
