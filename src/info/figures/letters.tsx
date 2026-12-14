import { useState, type ReactNode } from "react";
import { C, Fig, Key, Read, Seg, Sprite, Svg, T, W, press, stick } from "./kit";
import { Icon, type IconName } from "./icons";
import type { SpriteName } from "./sprites";
import { listed } from "./engines";
import { FLAT, Lot, Pic, type IsoName } from "./iso";

/* Know-how as letters, products as words (2026-12-10, the user's call on
   the complexity terms: "can directly pull from this page more", the
   Growth Lab's Complexity Ladder explainer,
   harvard-growth-lab.github.io/explainer-prototypes/complexity-ladder/).

   The explainer's own toy, as Hausmann and Hidalgo tell it in the Atlas
   (2011): each piece of know-how is a letter, each product a word, and a
   place can only make what it can spell. The nine words and the fifteen
   letters they use are the explainer's, and so are its objects (the fork
   and the lamp came back into ./sprites for it). Short words need few
   letters, so many places spell them; the long ones need nearly every
   letter at once, so few do: those are the complex products.

   Three terms are drawn with it, so a reader learns the picture once:
   - Complexity: a rack to press letters into, and the words it spells;
   - Feasibility: how many of a new word's letters are already in hand;
   - Complexity Outlook Index: how many long words are one letter away.

   It is a toy, not data: which letters a place holds is written here, and
   a word's length stands in for the know-how a product needs. Nothing is
   counted out in figures: a drawing shows the tiles and says "most of it",
   "one letter away". */

export interface Word {
  /** the product, as it is spelled on its tiles */
  w: string;
  key: SpriteName;
  /** the product inside a sentence */
  say: string;
}
/** the explainer's nine words, from the shortest to the longest */
export const WORDS: readonly Word[] = [
  { w: "CORN", key: "corn", say: "corn" },
  { w: "SOAP", key: "soap", say: "soap" },
  { w: "FORK", key: "fork", say: "forks" },
  { w: "LAMP", key: "lamp", say: "lamps" },
  { w: "ROBOT", key: "robot", say: "robots" },
  { w: "CLOCK", key: "clock", say: "clocks" },
  { w: "CAMERA", key: "camera", say: "cameras" },
  { w: "TOASTER", key: "toaster", say: "toasters" },
  { w: "FORKLIFT", key: "forklift", say: "forklifts" },
];
/** the fifteen letters those words use, in the order they are first needed: C O R N S A P F K L M B T E I */
export const LETTERS: readonly string[] = [...new Set(WORDS.flatMap((x) => [...x.w]))];

export type Rack = ReadonlySet<string>;
const rack = (s: string): Rack => new Set(s);
/** the letters of a word that a rack lacks */
export const lacks = (w: Word, held: Rack) => [...new Set(w.w)].filter((ch) => !held.has(ch));
export const spells = (w: Word, held: Rack) => lacks(w, held).length === 0;
/** how many of a word's tiles are in hand, from 0 to 1 */
export const inHand = (w: Word, held: Rack) => [...w.w].filter((ch) => held.has(ch)).length / w.w.length;
/** a long word stands for a complex product */
export const isLong = (w: Word) => w.w.length > 4;
export const wordOf = (w: string) => WORDS.find((x) => x.w === w)!;
/** "Forklifts" */
export const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

/* The racks the drawings use. `well` and `edge` hold the same number of letters: what differs is which ones,
   and so how many long words each is one letter from. */
export const RACKS = {
  /** four letters: one word */
  few: rack("CORN"),
  /** eleven: every short word and one long one */
  more: rack("CORNSAPFKLM"),
  all: rack(LETTERS.join("")),
  /** Feasibility's place: it makes corn, soap and cameras */
  place: rack("CORNSAPMBE"),
  /** the outlook's two places */
  well: rack("CORNSAPBE"),
  edge: rack("CORNSAPFI"),
} as const;

/** six places from the one that holds every letter to the one that holds few: who can spell what */
export const PLACES: readonly Rack[] = [RACKS.all, rack("CORNSAPFKLMBTE"), rack("CORNSAPFKLMBT"), rack("CORNSAPFKLM"), rack("CORNSAPFK"), rack("CORNSAP")];

/* ---------- a tile ---------- */

/** how far a held tile's side shows under it, as a share of the tile; and the side of a solid tile */
const TILE_SIDE = 0.13;
const TEAL_DEEP = "color-mix(in srgb, var(--teal) 62%, black)";

/** how a tile stands: held and in use (solid), held in a word not yet spelled (pale), missing (hollow), or the
 *  one letter a word still lacks (ringed in the accent) */
export type TileLook = "on" | "part" | "miss" | "next";

/** one letter tile, its corner at (x, y). `fs` sets the letter's size in the drawing's own units, for a scene
 *  whose tiles are drawn large; without it the letter is a word like any other, at the site's floor. */
export function Tile({ x, y, s = 16, ch, look, fs, raised }: { x: number; y: number; s?: number; ch: string; look: TileLook; fs?: number; raised?: boolean }) {
  const edge = look === "miss" ? { stroke: C.edge, strokeWidth: Math.max(1, s / 18), strokeDasharray: `${s / 6.4} ${s / 8}` } : look === "next" ? { stroke: C.orange, strokeWidth: Math.max(1.75, s / 10) } : {};
  /* `raised`: a tile that is held is a thing with a thickness, its side showing under it a shade darker (the side
     is the tile's own edge, not a shadow); a missing tile is an empty place and stays flat. The Complexity term's
     own drawings only (2026-12-14): the outlook's and Feasibility's tiles, and the wide stage's, are flat. */
  const held = raised && (look === "on" || look === "part");
  const d = s * TILE_SIDE;
  /* data-solid: a held tile stays solid in the Sketch style, where a hatch would run through its letter */
  return (
    <g data-solid={look === "on" ? "" : undefined}>
      {held && <rect x={x} y={y + d} width={s} height={s} rx={s * 0.17} fill={look === "on" ? TEAL_DEEP : C.tealMid} />}
      <rect x={x} y={y} width={s} height={s} rx={s * 0.17} fill={look === "on" ? C.teal : look === "part" ? C.tealSoft : C.white} {...edge} />
      <text x={x + s / 2} y={y + s / 2} dy="0.35em" textAnchor="middle" fontWeight={600} fontSize={fs} fill={look === "on" ? C.white : look === "miss" ? C.soft : C.ink}>
        {ch}
      </text>
    </g>
  );
}

/** how a word is drawn: each of its tiles, whether its object is there yet, whether it steps back, and whether
 *  the whole of it is ringed */
export interface WordLook {
  tile: (ch: string) => TileLook;
  ghost?: boolean;
  dim?: boolean;
  ring?: boolean;
}

/** a word spelled or not: what a rack makes of it */
export const madeLook = (w: Word, held: Rack): WordLook => {
  const made = spells(w, held);
  return { tile: (ch) => (made ? "on" : held.has(ch) ? "part" : "miss"), ghost: !made };
};
/** the same, with the words one letter short picked out: the missing letter ringed, the long ones ringed whole
 *  (`near`, `count` turn the two on, so a scroll explainer can bring them in step by step) */
export const reachLook = (w: Word, held: Rack, near = true, count = true): WordLook => {
  const made = spells(w, held);
  const one = !made && lacks(w, held).length === 1;
  return {
    tile: (ch) => (made ? "on" : held.has(ch) ? "part" : one && near ? "next" : "miss"),
    ghost: !made,
    dim: near && !made && !one,
    ring: one && near && count && isLong(w),
  };
};

/* ---------- the board: a rack, and the nine words in two columns ---------- */

const S = 16;
const P = 18;
const COL = [0, 128];
/* Two layouts. The plain one: fifteen rack tiles from edge to edge of the drawing. The raised one (the Complexity
   term's, 2026-12-14): the tiles have a thickness and stand on a tray that reaches from edge to edge, and the
   rows sit a little lower to make room. */
interface BoardLayout {
  /** a rack tile's size, and how far in from the tray's edge the first stands */
  rs: number;
  inset: number;
  /** where the columns' heads and the first row of words stand, and the step between rows */
  head: number;
  row0: number;
  rowh: number;
}
const PLAIN: BoardLayout = { rs: 18, inset: 0, head: 64, row0: 76, rowh: 26 };
const RAISED: BoardLayout = { rs: 17.5, inset: 4.5, head: 68, row0: 80, rowh: 27 };
const boardH = (L: BoardLayout) => L.row0 + 4 * L.rowh + S + 4;
export const BOARD_H = boardH(PLAIN);

/** a rack of the fifteen letters across the drawing: held ones solid. With `onToggle` each is pressed in or out. */
function RackRow({ held, onToggle, y = 22, raised }: { held: Rack; onToggle?: (ch: string) => void; y?: number; raised?: boolean }) {
  const L = raised ? RAISED : PLAIN;
  const pitch = (W - 2 * L.inset - L.rs) / (LETTERS.length - 1);
  return (
    <>
      {/* the tray the tiles stand in: a board with a lip along its foot */}
      {raised && (
        <>
          <rect x={0} y={y - 4} width={W} height={L.rs + 12} rx={5} fill={C.mark} />
          <rect x={0} y={y - 4} width={W} height={L.rs + 8.5} rx={5} fill={C.tintDeep} />
        </>
      )}
      {LETTERS.map((ch, i) => {
        const on = held.has(ch);
        const tile = <Tile x={L.inset + i * pitch} y={y} s={L.rs} ch={ch} look={on ? "on" : "miss"} raised={raised} />;
        return onToggle ? (
          <g key={ch} {...press(() => onToggle(ch))} aria-pressed={on} aria-label={`Letter ${ch}: ${on ? "held" : "not held"}`}>
            {tile}
          </g>
        ) : (
          <g key={ch}>{tile}</g>
        );
      })}
    </>
  );
}

function WordRow({ word, x, y, look, raised }: { word: Word; x: number; y: number; look: WordLook; raised?: boolean }) {
  const n = word.w.length;
  return (
    <g opacity={look.dim ? 0.45 : 1}>
      {raised ? <Sprite name={word.key} x={x + 13} base={y + S + 3} h={S + 10} w={27} ghost={look.ghost} /> : <Sprite name={word.key} x={x + 13} base={y + S + 2} h={S + 8} w={26} ghost={look.ghost} />}
      {[...word.w].map((ch, i) => (
        <Tile key={i} x={x + 32 + i * P} y={y} s={S} ch={ch} look={look.tile(ch)} raised={raised} />
      ))}
      <rect x={x + 28} y={y - 4} width={n * P - 2 + 8} height={S + 8} rx={5} fill="none" stroke={C.orange} strokeWidth={1.75} opacity={look.ring ? 1 : 0} />
    </g>
  );
}

/** A place's rack over the nine words, the short ones in one column and the long ones in the other. */
export function Board({
  label,
  held,
  onToggle,
  look,
  over,
  note,
  heads = ["Short words: simple", "Long words: complex"],
  raised,
}: {
  label: string;
  held: Rack;
  /** press a letter of the rack in or out */
  onToggle?: (ch: string) => void;
  look: (w: Word) => WordLook;
  /** what stands over the rack */
  over: string;
  /** a word or two at the rack's right: what the drawing comes to */
  note?: ReactNode;
  heads?: readonly [string, string];
  /** tiles with a thickness on a tray: the Complexity term's own board */
  raised?: boolean;
}) {
  const cols = [WORDS.filter((w) => !isLong(w)), WORDS.filter(isLong)];
  const L = raised ? RAISED : PLAIN;
  return (
    <Svg h={boardH(L)} label={label}>
      <T x={0} y={13} soft>
        {over}
      </T>
      {note}
      <RackRow held={held} onToggle={onToggle} raised={raised} />
      {cols.map((list, c) => (
        <g key={c}>
          <T x={COL[c]} y={L.head} soft>
            {heads[c]}
          </T>
          {list.map((w, r) => (
            <WordRow key={w.w} word={w} x={COL[c]} y={L.row0 + r * L.rowh} look={look(w)} raised={raised} />
          ))}
        </g>
      ))}
    </Svg>
  );
}

/* ---------- Complexity: the rack to press ---------- */

const PRESETS = [
  ["few", "A Few Letters"],
  ["more", "More"],
  ["all", "Every Letter"],
] as const;
const same = (a: Rack, b: Rack) => a.size === b.size && [...a].every((ch) => b.has(ch));

/** the idea of it: the more letters a place holds, the more words it spells, and the long ones come last */
export function LetterGame() {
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
      <Board
        label={`Fifteen letters, each a kind of know-how, and nine products spelled with them. With the letters held the place can spell ${made.length ? listed(made.map((w) => w.say)) : "none of them"}.`}
        held={held}
        onToggle={toggle}
        look={(w) => madeLook(w, held)}
        over="A place’s know-how, as letters: press one"
        raised
      />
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

/* ---------- Feasibility: the letters already in hand ---------- */

const CANDIDATES = ["ROBOT", "CLOCK", "FORKLIFT"].map(wordOf);
const IN_PLACE = ["most of it in place", "about half", "little of it"];
export const IN_HAND_H = PLAIN.row0 + 2 * 34 + 18 + 4;

/** A place's rack and three products it could take up: the tiles of each that the place already holds are
 *  solid. `notes` are the words at each row's right. */
export function InHand({ notes = IN_PLACE, next }: { notes?: readonly (string | null)[]; /** ring the letters the first word lacks */ next?: boolean }) {
  const held = RACKS.place;
  return (
    <Svg h={IN_HAND_H} label="A place's know-how as letters, and three products it could start making: it holds most of the letters robots need, about half of those clocks need and few of those forklifts need">
      <T x={0} y={13} soft>
        What the place already knows how to do
      </T>
      <RackRow held={held} />
      <T x={0} y={PLAIN.head} soft>
        Three products it could take up
      </T>
      {CANDIDATES.map((word, i) => {
        const y = PLAIN.row0 + i * 34;
        return (
          <g key={word.w}>
            <Sprite name={word.key} x={14} base={y + 20} h={26} w={28} />
            {[...word.w].map((ch, k) => (
              <Tile key={k} x={36 + k * 20} y={y} s={18} ch={ch} look={held.has(ch) ? "on" : next && i === 0 ? "next" : "miss"} />
            ))}
            <T x={W} y={y + 13.5} a="end" b={notes !== IN_PLACE} soft={notes === IN_PLACE}>
              {notes[i]}
            </T>
          </g>
        );
      })}
    </Svg>
  );
}

/* ---------- who can do what: a row of places for each thing ---------- */

export interface CrowdRow {
  name: string;
  icon?: IconName;
  sprite?: SpriteName;
  /** which of the places do it, the first place first */
  on: readonly boolean[];
}
const CROWD_X = 138;
/** the room the places' models take over the board, and where its rows start */
const CROWD_HEAD = 98;
const CROWD_Y = CROWD_HEAD + 20;
const CROWD_H = 22;
/* six places from a downtown of towers to a few homes, as models on lots (./iso.tsx): the place that does
   everything is the largest. Each is `a` across from its middle, in the models' units. */
const CROWD_PLACES: readonly [IsoName, number][] = [["downtown", 4.4], ["city_l", 3.3], ["city_a", 2.6], ["blocks_a", 2.2], ["town_e", 2.3], ["hamlet_b", 1.8]];
const CROWD_U = 6.5;

/** Each row a thing (a kind of work, a product) and, across, six places: a solid tile is a place that does it, an
 *  empty one a place that does not. The rows run from what is done almost everywhere to what few places can do.
 *  Over the board the places stand as models, and the ones that do the row being read stay lit (2026-12-14;
 *  until then every cell was the same small tower, there or faint). */
export function Crowd({
  label,
  what,
  who,
  rows,
  row = null,
  col = null,
  onRow,
}: {
  label: string;
  /** what the rows are, and what the columns are: "Kind of work", "Metro" */
  what: string;
  who: string;
  rows: readonly CrowdRow[];
  /** the row, or the place, the drawing is reading */
  row?: number | null;
  col?: number | null;
  onRow?: (r: number) => void;
}) {
  const n = rows[0].on.length;
  const pitch = (W - CROWD_X) / n;
  const cx = (c: number) => CROWD_X + c * pitch + pitch / 2;
  /* the lots step back and forth, as squares pack from this angle: the odd ones behind, so the largest place
     stands at the front */
  const cy = (c: number) => CROWD_HEAD - 7 - 2 * CROWD_PLACES[c][1] * 0.40825 * CROWD_U - (c % 2 ? pitch * FLAT * 0.9 : 0);
  const does = (c: number) => (row == null ? col == null || col === c : rows[row].on[c]);
  const order = [...CROWD_PLACES.keys()].sort((p, q) => cy(p) - cy(q));
  const S = 15;
  return (
    <Svg h={CROWD_Y + rows.length * CROWD_H + 2} label={label}>
      <rect x={col == null ? 0 : cx(col) - 13} y={CROWD_Y - 2} width={26} height={rows.length * CROWD_H + 4} rx={5} fill={C.tintDeep} opacity={col == null ? 0 : 1} />
      {order.map((c) => (
        <Lot key={c} x={cx(c)} y={cy(c)} u={CROWD_U} a={CROWD_PLACES[c][1]} t={2.5} top={does(c) ? C.tealSoft : C.tintDeep} side={does(c) ? C.teal : C.mark} />
      ))}
      {order.map((c) => (
        <Pic key={c} name={CROWD_PLACES[c][0]} x={cx(c)} y={cy(c)} u={CROWD_U} opacity={does(c) ? 1 : 0.3} />
      ))}
      <T x={0} y={CROWD_HEAD + 13} soft>
        {what}
      </T>
      <T x={CROWD_X - 4} y={CROWD_HEAD + 13} a="end" soft>
        {who}
      </T>
      {rows[0].on.map((_, c) => (
        <T key={c} x={cx(c)} y={CROWD_HEAD + 13} a="middle" soft={col !== c} b={col === c}>
          {String.fromCharCode(65 + c)}
        </T>
      ))}
      {rows.map((r, i) => {
        const y = CROWD_Y + i * CROWD_H;
        return (
          <g key={r.name}>
            <rect x={0} y={y} width={W} height={CROWD_H} rx={4} fill={C.tint} opacity={row === i ? 1 : 0} />
            {r.sprite && <Sprite name={r.sprite} x={10} base={y + 18} h={15} w={18} />}
            <T x={r.sprite ? 24 : 6} y={y + 15.5} b={row === i}>
              {r.name}
            </T>
            {r.on.map((on, c) =>
              on ? (
                /* data-solid: a solid tile stays solid in the Sketch style, where a hatch would run through its mark */
                <g key={c} data-solid="">
                  <rect x={cx(c) - S / 2} y={y + 5.5} width={S} height={S} rx={3} fill="color-mix(in srgb, var(--teal) 62%, black)" />
                  <rect x={cx(c) - S / 2} y={y + 3.5} width={S} height={S} rx={3} fill={C.teal} />
                  {r.icon && <Icon name={r.icon} x={cx(c)} y={y + 3.5 + S / 2} size={10.5} color={C.white} />}
                </g>
              ) : (
                <rect key={c} x={cx(c) - S / 2} y={y + 4.5} width={S} height={S} rx={3} fill={C.white} stroke={C.edge} strokeWidth={1} strokeDasharray="2.4 2" opacity={0.75} />
              ),
            )}
            {onRow && <rect x={0} y={y} width={W} height={CROWD_H} fill="transparent" {...stick(onRow, i)} aria-label={`${r.name}: done in ${r.on.filter(Boolean).length} of ${n} places`} />}
          </g>
        );
      })}
    </Svg>
  );
}

const makers = (w: Word) => PLACES.filter((held) => spells(w, held)).length;
/** the nine words from the one most places can spell to the one fewest can (the order of a shelf where the
 *  crowd thins) */
export const BY_MAKERS: readonly Word[] = [...WORDS].sort((a, b) => makers(b) - makers(a));
/** the nine words as rows: which of the six places can spell each */
export const WORD_ROWS: readonly CrowdRow[] = BY_MAKERS.map((w) => ({ name: cap(w.say), sprite: w.key, on: PLACES.map((held) => spells(w, held)) }));

/* ---------- Complexity Outlook Index: what is one letter away ---------- */

export const OUTLOOKS = [
  { name: "Well Placed", held: RACKS.well },
  { name: "On The Edge", held: RACKS.edge },
] as const;
/** what a rack's outlook comes to, in a sentence */
export const outlookOf = (held: Rack) => {
  const one = WORDS.filter((w) => !spells(w, held) && lacks(w, held).length === 1);
  const long = one.filter(isLong).map((w) => w.say);
  const short = one.filter((w) => !isLong(w)).map((w) => w.say);
  return long.length >= 2
    ? `Several complex products are one letter away (${listed(long)}): a high outlook.`
    : long.length
      ? `Only one complex product is one letter away (${long[0]}): a low outlook.`
      : short.length
        ? `Only a simple product is one letter away (${listed(short)}): a low outlook.`
        : "No product is one letter away: a low outlook.";
};
export const OUTLOOK_KEY = [
  [C.teal, "Makes it"],
  [C.orange, "One letter away", "hollow"],
  [C.orange, "…and complex", "ring"],
] as const;

/** two places that hold the same number of letters: what each is one letter from */
export function OutlookLetters() {
  const [i, setI] = useState(0);
  const held = OUTLOOKS[i].held;
  return (
    <Fig>
      <Seg label="Place" value={String(i)} options={OUTLOOKS.map((o, k) => [String(k), o.name] as const)} onChange={(v) => setI(+v)} />
      <Board label={`A place's know-how as letters, and the products it is one letter from. ${outlookOf(held)}`} held={held} look={(w) => reachLook(w, held)} over="What the place knows how to do" />
      <Key items={OUTLOOK_KEY} />
      <Read>{outlookOf(held)} Both places hold the same number of letters; what differs is which ones.</Read>
    </Fig>
  );
}
