import { useState, type ReactNode } from "react";
import { C, Fig, Key, Read, Seg, Sprite, T, press } from "../kit";
import { listed } from "../engines";
import { CANDIDATES, IN_PLACE, LETTERS, OUTLOOKS, OUTLOOK_KEY, PRESETS, RACKS, Tile, WORDS, madeLook, outlookOf, reachLook, spells, type Rack, type Word, type WordLook } from "../letters";
import { PixelStage } from "./PixelStage";
import { growCity, paintCity, washed, type Build, type City, type Part } from "./city";
import { Plate, spot, type XY } from "./note";
import { Iso, PX_W, Px, col } from "./px";

/* Complexity, the outlook index and feasibility, as a pixel map of a
   place's works: the letters toy of ../letters.tsx (know-how as letters,
   products as words, a place can only make what it can spell) set in an
   industrial district. Each of the nine products has its works there, the
   longer its word the larger; over each is the word it takes, and the
   place's own letters are on a rack at the head of the map. A works the
   place can run is lit and at work; one it cannot is stepped back.

   The words, the racks, the tiles and what is read out are that file's
   own: only the district is new. */

const WORKS_H = 560;
let district: City | null = null;
const SIDE = 124;
/* where the nine works stand, three rows of three across the picture, in the order of WORDS: so far from the
   district's middle, along the ground's two axes */
const AT: XY[] = WORDS.map((_, k) => {
  const [c, r] = [(k % 3) - 1, Math.floor(k / 3) - 1];
  return [16.9 * c + 15 * r + 2.5, 15 * r - 16.9 * c + 2.5];
});
const DISTRICT = () => (district ??= growCity({ size: SIDE, seed: 71, centres: [{ at: [SIDE / 2, SIDE / 2], w: 0.5, r: 44, works: true }], keep: AT.map(([du, dv]) => [SIDE / 2 + du - 4, SIDE / 2 + dv - 3.6, SIDE / 2 + du + 4, SIDE / 2 + dv + 3.6]) }));
const YARD = new Iso(PX_W / 2, WORKS_H / 2 + 40 - (SIDE / 2) * 8, 8);
/** how tall a product's works is: the longer its word, the larger */
const tall = (w: Word) => 1.6 + w.w.length * 0.5;
/** one works: a hall, a lower wing, a chimney */
function works(k: number): Build {
  const w = WORDS[k];
  const [u, v] = [SIDE / 2 + AT[k][0], SIDE / 2 + AT[k][1]];
  const reach = 1.9 + w.w.length * 0.22;
  const part = (u0: number, v0: number, u1: number, v1: number, h: number, style: number, wall: string, roof: string): Part => ({ u0, v0, u1, v1, h, style, wall: col(wall), roof: col(roof), glass: [col("#93c9ce"), col("#62a8b1")] });
  return {
    dense: 0.5,
    tag: w.w,
    parts: [part(u - reach, v - 2.2, u + reach, v + 0.6, tall(w), 4, "#e9e4d6", "#467e89"), part(u - reach, v + 0.6, u + reach * 0.3, v + 2.4, tall(w) * 0.55, 1, "#d9976f", "#b9b5aa"), part(u + reach - 0.9, v + 1.1, u + reach - 0.2, v + 1.8, tall(w) + 2.4, 3, "#c7b7a6", "#b1543f")],
  };
}
let baseDone: Px | null = null;
function painter(lit: (w: Word) => boolean) {
  return (px: Px) => {
    if (!baseDone) {
      baseDone = new Px(PX_W, WORKS_H);
      paintCity(baseDone, YARD, DISTRICT(), { build: (b) => washed(b, 0.3) });
    }
    px.d.set(baseDone.d);
    px.near.set(baseDone.near);
    paintCity(px, YARD, { ...DISTRICT(), builds: WORDS.map((w, k) => (lit(w) ? works(k) : washed(works(k), 0.72))), trees: [], cars: [] }, { ground: false });
  };
}
const stampOf = (lit: (w: Word) => boolean) => WORDS.map((w) => (lit(w) ? 1 : 0)).join("");

/** a tile is this large in the notes over the map, and tiles stand this far apart */
const S = 8.2;
const PITCH = 8.9;
/** the word a works takes, on a plate over it: the thing it makes, then its tiles */
function Sign({ k, look, note }: { k: number; look: WordLook; note?: ReactNode }) {
  const w = WORDS[k];
  const top = spot(YARD, SIDE / 2 + AT[k][0], SIDE / 2 + AT[k][1] - 0.8, tall(w) * 8);
  const wide = 15 + w.w.length * PITCH + 2;
  return (
    <g opacity={look.dim ? 0.55 : 1}>
      <Plate at={top} w={wide} h={12.4} up={4} lit={look.ring}>
        <Sprite name={w.key} x={7.5} base={11} h={9.6} w={12} ghost={look.ghost} />
        {[...w.w].map((ch, i) => (
          <Tile key={i} x={14.5 + i * PITCH} y={2.1} s={S} ch={ch} look={look.tile(ch)} fs={6.1} />
        ))}
        {look.ring && <rect x={12.6} y={0.6} width={w.w.length * PITCH + 2.6} height={11.2} rx={2} fill="none" stroke={C.orange} strokeWidth={0.9} />}
      </Plate>
      {note}
    </g>
  );
}
/** the place's letters, on a rack at the head of the map: the held ones solid. `onToggle` makes each a button. */
function RackPlate({ held, over, onToggle }: { held: Rack; over: string; onToggle?: (ch: string) => void }) {
  const wide = LETTERS.length * PITCH + 5;
  return (
    <g>
      <T x={3} y={9.5} halo={C.white}>
        {over}
      </T>
      <rect x={1} y={12} width={wide} height={12.6} rx={2.5} fill={C.white} stroke={C.edge} strokeWidth={0.5} />
      {LETTERS.map((ch, i) => (
        <g key={ch} {...(onToggle ? { ...press(() => onToggle(ch)), "aria-label": `${ch}: ${held.has(ch) ? "held" : "not held"}`, "aria-pressed": held.has(ch) } : {})}>
          <Tile x={4 + i * PITCH} y={14} s={S} ch={ch} look={held.has(ch) ? "on" : "miss"} fs={6.1} />
        </g>
      ))}
    </g>
  );
}

/* ---------- Complexity: the rack to press ---------- */

const same = (a: Rack, b: Rack) => a.size === b.size && [...a].every((ch) => b.has(ch));

/** the idea of it: the more letters a place holds, the more of its works run, and the largest come last */
export function PxLetters() {
  const [held, setHeld] = useState<Rack>(RACKS.few);
  const toggle = (ch: string) =>
    setHeld((h) => {
      const next = new Set(h);
      if (next.has(ch)) next.delete(ch);
      else next.add(ch);
      return next;
    });
  const lit = (w: Word) => spells(w, held);
  const made = WORDS.filter(lit);
  const longLeft = WORDS.some((w) => w.w.length > 4 && !lit(w));
  return (
    <Fig>
      <Seg label="Letters held" value={PRESETS.find(([k]) => same(RACKS[k], held))?.[0] ?? ""} options={PRESETS} onChange={(k) => k && setHeld(RACKS[k])} />
      <PixelStage h={WORKS_H} stamp={stampOf(lit)} paint={painter(lit)} label={`An industrial district with nine works, one for each of nine products, each under the letters its product is spelled with. With the letters held the place can spell ${made.length ? listed(made.map((w) => w.say)) : "none of them"}.`}>
        {WORDS.map((w, k) => (
          <Sign key={w.w} k={k} look={madeLook(w, held)} />
        ))}
        <RackPlate held={held} over="A place’s know-how, as letters: press one" onToggle={toggle} />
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
  const lit = (w: Word) => spells(w, held);
  return (
    <Fig>
      <Seg label="Place" value={String(i)} options={OUTLOOKS.map((o, k) => [String(k), o.name] as const)} onChange={(v) => setI(+v)} />
      <PixelStage h={WORKS_H} stamp={stampOf(lit)} paint={painter(lit)} label={`A place's works and its know-how as letters, with the products it is one letter from. ${outlookOf(held)}`}>
        {WORDS.map((w, k) => (
          <Sign key={w.w} k={k} look={reachLook(w, held)} />
        ))}
        <RackPlate held={held} over="What the place knows how to do" />
      </PixelStage>
      <Key items={OUTLOOK_KEY} />
      <Read>{outlookOf(held)} Both places hold the same number of letters; what differs is which ones.</Read>
    </Fig>
  );
}

/* ---------- Feasibility: the letters already in hand ---------- */

/** a place's works and three products it could take up: the tiles of each that it already holds are solid */
export function PxFeasible() {
  const held = RACKS.place;
  const lit = (w: Word) => spells(w, held);
  return (
    <Fig>
      <PixelStage h={WORKS_H} stamp={stampOf(lit)} paint={painter(lit)} label="A place's works and its know-how as letters, and three products it could start making: it holds most of the letters robots need, about half of those clocks need and few of those forklifts need">
        {WORDS.map((w, k) => {
          const n = CANDIDATES.indexOf(w);
          if (n < 0) return lit(w) ? <Sign key={w.w} k={k} look={madeLook(w, held)} /> : null;
          const top = spot(YARD, SIDE / 2 + AT[k][0], SIDE / 2 + AT[k][1] - 0.8, tall(w) * 8);
          return (
            <Sign
              key={w.w}
              k={k}
              look={{ tile: (ch) => (held.has(ch) ? "on" : "miss"), ghost: true, ring: false }}
              note={
                <T x={top[0]} y={top[1] - 20} a="middle" b halo={C.white}>
                  {IN_PLACE[n]}
                </T>
              }
            />
          );
        })}
        <RackPlate held={held} over="What the place already knows how to do" />
      </PixelStage>
      <Read>A solid tile is know-how the place already holds. The more of a product’s tiles are solid, the more feasible it is: robots lack one letter, forklifts most of theirs.</Read>
    </Fig>
  );
}
