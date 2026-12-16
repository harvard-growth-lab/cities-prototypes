import { useMemo, useState } from "react";
import { C, Fig, Key, Read, Seg, T, hot, useAutoAdvance } from "../kit";
import { thingName } from "../engines";
import { BUYERS, DIGITS, LEVELS, SHOPS, SPEC_EG, TITLES, groupsAt, type Digits } from "../industries";
import type { SpriteName } from "../sprites";
import { PixelStage } from "./PixelStage";
import { COIN, P, THINGS, block, hash, house, tower, tree, walker } from "./art";
import { Iso, PX_W, Px, Stack, mix, sprite, type Col, type Sprite } from "./px";

/* Industries, as pixel scenes: the two levels of detail as a street of six
   businesses under their codes, specialization as two crowds of a hundred,
   tradability as an island and where its buyers stand, RCA as two
   container ships.

   They say what the illustrations say (../industries.tsx) and read out the
   same lines, with the same examples and the same toggles (the three that
   play by themselves there play here too). Nothing is counted out in
   figures: a crowd or a deck of containers only shows more, the same or
   fewer. */

/* ---------- 2-digit and 6-digit industries ---------- */

const SIGN = { e: P.slate, d: P.slate, t: P.teal, o: P.orange, n: P.wood, c: P.woodPale, l: P.leaf, L: P.leafDeep, N: P.brown, g: P.gold, w: P.white, b: P.glassDeep, s: P.soft };
/** the sign over each business, in the order of SHOPS: a fork and knife, a burger, a cup, a glass, a bed, a cross */
const SIGNS: Sprite[] = [
  sprite(["e.e.e..ee", "e.e.e..ee", "e.e.e..ee", ".eee...ee", "..e....ee", "..e.....e", "..e.....e", "..e.....e", "..e.....e"], SIGN),
  sprite(["..nnnnn..", ".nncnncn.", "nnnnnnnnn", "lLlLlLlLl", "NNNNNNNNN", "ggggggggg", "nnnnnnnnn", ".nnnnnnn."], SIGN),
  sprite(["...s.s...", "..s.s....", ".........", "ttttttt..", "tttttttdd", "ttttttt.d", "tttttttdd", ".ttttt...", "ddddddd.."], SIGN),
  sprite(["t.......t", ".t.....t.", ".tooooot.", "..tooot..", "...tot...", "....t....", "....t....", "....t....", "..ttttt.."], SIGN),
  sprite(["d........", "d........", "dww......", "dwwbbbbbb", "ddddddddd", "ddddddddd", "d.......d", "d.......d"], SIGN),
  sprite(["...ooo...", "...ooo...", "...ooo...", "ooooooooo", "ooooooooo", "ooooooooo", "...ooo...", "...ooo...", "...ooo..."], SIGN),
];
/** how each business is built: its height, its walls, the floors over its shop, its awning's two colours */
const FRONTS: { h: number; wall: Col; trim: Col; floors: number; awning?: [Col, Col]; lit?: boolean; wide?: boolean }[] = [
  { h: 31, wall: P.wall, trim: P.roof, floors: 1, awning: [P.orange, P.white] },
  { h: 21, wall: P.orangePale, trim: P.orangeDeep, floors: 0, awning: [P.gold, P.orange] },
  { h: 31, wall: P.woodPale, trim: P.brown, floors: 1, awning: [P.mid, P.tint] },
  { h: 31, wall: P.mid, trim: P.deep, floors: 1, lit: true },
  { h: 51, wall: P.wall, trim: P.roof, floors: 3, awning: [P.teal, P.teal] },
  { h: 41, wall: P.white, trim: P.edge, floors: 2, wide: true },
];
const SLOT = 46;
const STREET = 86;
const slotX = (k: number) => 6 + k * SLOT;
/** one business seen from the street: its walls, the floors over its shop, its door and window, its awning, and
 *  its sign on the roof */
function front(px: Px, x: number, k: number) {
  const f = FRONTS[k];
  const w = 40;
  const top = STREET - f.h;
  px.rect(x, top, w, f.h, f.wall);
  px.rect(x + w - 2, top, 2, f.h, mix(f.wall, P.slate, 0.22));
  px.rect(x - 1, top - 2, w + 2, 2, f.trim);
  const glass = f.lit ? P.lamp : P.glass;
  const frame = f.lit ? P.goldDeep : P.glassDeep;
  for (let n = 0; n < f.floors; n++) {
    const y = top + 3 + n * 10;
    for (let i = 0; i < (f.wide ? 5 : 4); i++) {
      const wx = x + 3 + i * (f.wide ? 7.5 : 9.4);
      px.rect(Math.round(wx), y, 5, 6, glass);
      px.rect(Math.round(wx), y + 5, 5, 1, frame);
    }
  }
  /* the shop: a door, a window, an awning over both */
  const gy = STREET - 12;
  px.rect(x + 4, gy + 2, 6, 10, f.trim);
  px.rect(x + 5, gy + 3, 4, 3, glass);
  px.rect(x + 14, gy + 3, 22, 7, glass);
  px.rect(x + 14, gy + 9, 22, 1, frame);
  px.rect(x + 24, gy + 3, 1, 7, frame);
  if (f.awning) for (let i = 0; i < w; i++) px.rect(x + i, gy - 1, 1, 3, f.awning[Math.floor(i / 3) % 2]);
  if (k === 5) {
    /* the hospital's way in: wider doors under a canopy */
    px.rect(x + 2, gy, 12, 2, P.orange);
  }
  /* its sign, standing on the roof */
  const s = SIGNS[k];
  const sx = x + (w >> 1) - 6;
  px.rect(sx + 2, top - 5, 1, 3, P.slate);
  px.rect(sx + 10, top - 5, 1, 3, P.slate);
  px.pill(sx, top - 17, 13, 13, P.white, P.slate);
  px.blit(s, sx + 2, top - 15 + ((9 - s.h) >> 1));
}
const CAR = sprite(["...tttt....", "..tbbtbbt..", ".ttttttttt.", "ttttttttttt", ".kk.....kk."], { t: P.orange, b: P.glass, k: P.ink });
const STROLL = [walker(P.teal), walker(P.slate), walker(P.orangeDeep)];
/** a business's six digits on six plates: the ones read solid */
function plates(px: Px, x: number, y: number, code: string, n: number) {
  [...code].forEach((ch, i) => {
    px.pill(x + i * 7, y, 6, 9, i < n ? P.teal : P.tintDeep);
    px.text(ch, x + i * 7 + 1, y + 2, i < n ? P.white : P.edge);
  });
}
const NAICS_H = 128;

/** six businesses on a street, each under its six-digit code; the ones whose codes agree in the digits read
 *  are bracketed together. The term's own level is the one it opens on. */
function PxNaics({ digits }: { digits: Digits }) {
  const [n, setN] = useState<Digits>(digits);
  const [at, setAt] = useState<number | null>(null);
  const groups = groupsAt(n);
  const mine = at == null ? null : groups.find((g) => at >= g.from && at < g.from + g.rows)!;
  const paint = (px: Px, t: number) => {
    /* the street: a pavement, a road, a car and a few people passing */
    px.rect(0, STREET, PX_W, 3, P.track);
    px.rect(0, STREET + 3, PX_W, 1, P.mark);
    px.rect(0, STREET + 4, PX_W, 9, P.soft);
    for (let x = 4; x < PX_W; x += 12) px.rect(x, STREET + 8, 6, 1, P.tint);
    SHOPS.forEach((_, k) => front(px, slotX(k) + 3, k));
    [0, 1, 2].forEach((k) => {
      const x = Math.round(((t * (5 + k * 1.7) + k * 110) % (PX_W + 20)) - 10);
      px.stand(STROLL[k][Math.floor(t * 4 + k) % 2], k % 2 ? PX_W - x : x, STREET + 1);
    });
    px.blit(CAR, Math.round(((t * 22 + 150) % (PX_W + 60)) - 30), STREET + 6);
    SHOPS.forEach((s, k) => plates(px, slotX(k) + 2, STREET + 17, s.code, n));
    /* the groups: a bracket under the businesses whose codes agree, and the digits they share */
    groups.forEach((g) => {
      const x0 = slotX(g.from) + 2;
      const x1 = slotX(g.from + g.rows - 1) + 43;
      const lit = mine?.code === g.code;
      const c = lit ? P.ink : P.teal;
      px.rect(x0, STREET + 29, x1 - x0, lit ? 2 : 1, c);
      px.rect(x0, STREET + 27, 1, 3, c);
      px.rect(x1 - 1, STREET + 27, 1, 3, c);
      px.text(g.code, Math.round((x0 + x1) / 2 - g.code.length * 2), STREET + 33, c);
    });
  };
  const level = LEVELS[n];
  const names = (g: { from: number; rows: number }) => SHOPS.slice(g.from, g.from + g.rows).map((s) => s.name.toLowerCase());
  return (
    <Fig>
      <Seg label="Digits read" value={String(n)} options={DIGITS.map((d) => [String(d), LEVELS[d].label] as const)} onChange={(v) => setN(+v as Digits)} />
      <PixelStage
        h={NAICS_H}
        play
        paint={paint}
        label={`A street of six businesses and their six-digit NAICS codes, grouped by the first ${n} digits: ${groups.map((g) => `${g.code}, ${TITLES[g.code].join(" ")}: ${names(g).join(", ")}`).join("; ")}`}
      >
        {SHOPS.map((s, k) => (
          <g key={s.code}>
            <T x={slotX(k) + 23} y={9} a="middle" soft={at !== k} b={at === k}>
              {s.name}
            </T>
            <rect x={slotX(k)} y={12} width={SLOT} height={NAICS_H - 14} fill="transparent" {...hot(setAt, k)} aria-label={`${s.name}, ${s.code}`} />
          </g>
        ))}
      </PixelStage>
      <Read>{mine ? `${mine.code}, ${level.head.toLowerCase()}: ${TITLES[mine.code].join(" ")}. On this street: the ${names(mine).join(", ")}.` : level.read}</Read>
    </Fig>
  );
}
export const PxTwoDigits = () => <PxNaics digits={2} />;
export const PxSixDigits = () => <PxNaics digits={6} />;

/* ---------- Specialization ---------- */

const CROWD = sprite([".###.", ".###.", "#####", "#####", "#####", ".###.", ".#.#.", ".#.#."], { "#": P.mark });
const CROWD_ON = sprite(["hhhhh", ".###.", "#####", "#####", "#####", ".###.", ".#.#.", ".#.#."], { "#": P.teal, h: P.gold });
/** which of a hundred are the industry's: scattered, and always the same ones */
const ORDER = [0, 1].map((side) => Array.from({ length: 100 }, (_, k) => k).sort((a, b) => hash(a, side + 3) - hash(b, side + 3)));
/** what stands for each industry over the crowds: a hull on the stocks, a place to eat, a tractor on a field */
function emblem(px: Px, i: number, x: number, y: number) {
  if (i === 0) {
    px.poly([[x + 2, y + 12], [x + 38, y + 12], [x + 33, y + 21], [x + 8, y + 21]], P.wood);
    px.rect(x + 2, y + 11, 37, 1, P.brown);
    for (let k = 0; k < 5; k++) px.rect(x + 9 + k * 6, y + 13, 1, 8, P.woodPale);
    px.rect(x + 19, y + 1, 1, 10, P.slate);
    px.poly([[x + 20, y + 2], [x + 30, y + 10], [x + 20, y + 10]], P.white);
    for (const k of [6, 16, 26, 34]) px.rect(x + k, y + 21, 2, 4, P.slate);
    px.rect(x, y + 25, 42, 1, P.edge);
  } else if (i === 1) {
    px.rect(x + 6, y + 4, 30, 21, P.wall);
    px.rect(x + 5, y + 2, 32, 2, P.roof);
    for (let k = 0; k < 30; k++) px.rect(x + 6 + k, y + 12, 1, 3, k % 6 < 3 ? P.orange : P.white);
    px.rect(x + 9, y + 16, 6, 9, P.roof);
    px.rect(x + 18, y + 16, 15, 6, P.glass);
    px.rect(x + 12, y + 6, 4, 4, P.glass);
    px.rect(x + 20, y + 6, 4, 4, P.glass);
    px.rect(x + 28, y + 6, 4, 4, P.glass);
    px.rect(x, y + 25, 42, 1, P.edge);
  } else {
    for (let k = 0; k < 4; k++) px.rect(x, y + 19 + k * 2, 42, 1, k % 2 ? P.strawDeep : P.straw);
    px.rect(x + 14, y + 6, 8, 7, P.teal);
    px.rect(x + 16, y + 7, 5, 3, P.glass);
    px.rect(x + 8, y + 12, 20, 5, P.orange);
    px.rect(x + 27, y + 9, 1, 4, P.slate);
    px.pill(x + 9, y + 13, 9, 9, P.ink);
    px.rect(x + 12, y + 16, 3, 3, P.mark);
    px.pill(x + 23, y + 16, 6, 6, P.ink);
    px.rect(x + 25, y + 18, 2, 2, P.mark);
  }
}
const SPEC_H = 112;
const SIDES = [8, 160];

/** the idea of it, in people: of a hundred workers, the ones in the industry in a city, and in the country */
export function PxSpecial() {
  const [i, setI] = useState(0);
  const play = useAutoAdvance(SPEC_EG.length, i, setI);
  const eg = SPEC_EG[i];
  const paint = (px: Px) => {
    emblem(px, i, PX_W / 2 - 21, 2);
    [eg.here, eg.nat].forEach((n, side) => {
      const on = new Set(ORDER[side].slice(0, n));
      px.pill(SIDES[side] - 4, 44, 128, 53, P.tint);
      for (let k = 0; k < 100; k++) px.blit(on.has(k) ? CROWD_ON : CROWD, SIDES[side] + (k % 20) * 6, 48 + Math.floor(k / 20) * 9);
    });
  };
  return (
    <Fig hold={play.hold}>
      <Seg label="Industry" value={String(i)} options={SPEC_EG.map((x, k) => [String(k), x.name] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <PixelStage h={SPEC_H} paint={paint} label={`${eg.name}: ${eg.says[0]} of the workers in the city, ${eg.says[1]} of the workers in the country`}>
        <T x={SIDES[0] - 4} y={40} soft>
          Of a city’s workers
        </T>
        <T x={SIDES[1] - 4} y={40} soft>
          Of the country’s workers
        </T>
        <T x={SIDES[0] + 60} y={108} a="middle" b>
          {eg.says[0]}
        </T>
        <T x={SIDES[1] + 60} y={108} a="middle" b>
          {eg.says[1]}
        </T>
      </PixelStage>
      <Read quiet={!!play.auto}>{eg.read}</Read>
    </Fig>
  );
}

/* ---------- Tradability ---------- */

/* A piece of country with a metro in the middle of it (the green ground inside the dashed line) and a firm in
   the middle of the metro. Its buyers in the metro stand round it; its buyers outside stand by the houses on
   the pale ground beyond the line, and what they pay comes in along a line of dashes. */
const TRADE_H = 178;
const LAND = new Iso(PX_W / 2, 24, 8);
const SIDE = 18;
const [M0, M1] = [4, 14];
const inMetro = (u: number, v: number) => u >= M0 && u < M1 && v >= M0 && v < M1;
const FIRM: [number, number] = [9, 9];
const HERE: [number, number][] = [[6.3, 9], [11.7, 9], [9, 6.3], [9, 11.7], [6.8, 6.8], [11.2, 11.2]];
/** where the buyers outside stand, in the order they come on */
const AWAY: [number, number][] = [[16.2, 9], [1.8, 9], [9, 16.2], [9, 1.8], [15.6, 3.2], [2.4, 14.8], [15.4, 15.2], [2.8, 2.8]];
const BUYER = { in: walker(P.slate), out: walker(P.orange), off: walker(P.kerb) };
function paintLand() {
  const px = new Px(PX_W, TRADE_H);
  const band = (a: number, z: number, deep: Col, pale: Col, off: Col, offDeep: Col) => (a >= (SIDE - M1) * 8 && a < (SIDE - M0) * 8 ? (z === 0 ? deep : pale) : z === 0 ? offDeep : off);
  LAND.box(px, 0, 0, SIDE, SIDE, 5, { left: (a, z) => band(a, z, P.mid, P.soft, P.mark, P.edge), right: (a, z) => band(a, z, P.teal, P.mid, P.edge, P.slate) }, -5);
  LAND.ground(px, 0, 0, SIDE, SIDE, (u, v, x, y) => {
    const speck = hash(x, y);
    if (!inMetro(u, v)) return speck > 0.9 ? P.dryDeep : P.dry;
    return Math.max(Math.abs(u - FIRM[0]), Math.abs(v - FIRM[1])) < 1.4 ? P.tintDeep : speck > 0.9 ? P.grassDeep : speck < 0.07 ? P.grassPale : P.grass;
  });
  /* the metro's line: heavy dashes */
  const rim: [number, number][] = [[M0, M0], [M1, M0], [M1, M1], [M0, M1], [M0, M0]];
  rim.slice(0, -1).forEach((p, k) => {
    const [x0, y0] = LAND.at(p[0], p[1]);
    const [x1, y1] = LAND.at(rim[k + 1][0], rim[k + 1][1]);
    for (const dy of [0, 1]) px.line(x0, y0 + dy - 1, x1, y1 + dy - 1, P.deep, 4, 1);
  });
  return px;
}
const HOMES_IN: [number, number][] = [[5.2, 5.2], [12.6, 5.4], [5.4, 12.6], [12.8, 12.7], [5, 8.6], [13, 9.6], [8.4, 4.9], [9.8, 13.1]];
const TREES_ON: [number, number][] = [[7, 5], [11, 4.8], [4.8, 10.6], [13.2, 7.4], [7.2, 13], [10.8, 13.2], [13, 11], [4.8, 6.8], [1, 5], [3, 11.6], [6, 1.2], [12.6, 1.4], [16.8, 6], [16.6, 12.4], [5.6, 16.6], [12.4, 16.8], [1.2, 1.4], [16.6, 16.6], [0.8, 16.8], [17, 1]];

export function PxTrade() {
  const [tier, setTier] = useState(0);
  const play = useAutoAdvance(BUYERS.length, tier, setTier);
  const land = useMemo(paintLand, []);
  const b = BUYERS[tier];
  const firm = LAND.at(FIRM[0], FIRM[1]);
  const paint = (px: Px, t: number) => {
    px.d.set(land.d);
    /* from each buyer to the firm: a line of dots in the metro, of dashes from outside it */
    HERE.forEach(([u, v], k) => {
      if (k >= b.inside) return;
      const [x, y] = LAND.at(u, v);
      px.line(x, y, firm[0], firm[1], P.edge, 1);
    });
    AWAY.forEach(([u, v], k) => {
      if (k >= b.outside) return;
      const [x, y] = LAND.at(u, v);
      px.line(x, y, firm[0], firm[1], P.orange, 2);
      px.line(x, y + 1, firm[0], firm[1] + 1, P.orange, 2);
    });
    const stack = new Stack();
    stack.add(FIRM[0] + FIRM[1] + 0.8, () => {
      if (tier === 0) {
        block(px, LAND, 8.1, 8.3, 9.9, 9.7, 9, { top: P.roofPale, rim: P.wallShade, left: (a, z, w) => (z > 5 ? (Math.floor(a / 2) % 2 ? P.orange : P.white) : z < 5 && a > 2 && a < w - 3 ? P.glass : P.wall) });
      } else if (tier === 1) {
        block(px, LAND, 7.9, 8.2, 10.1, 9.8, 15, { wall: P.white, top: P.wall, rim: P.wallShade });
        const [x, y] = LAND.at(9, 9, 15);
        px.rect(x - 1, y - 3, 3, 7, P.orange);
        px.rect(x - 3, y - 1, 7, 3, P.orange);
      } else tower(px, LAND, { u: 9, v: 9, s: 1.5, h: 44, glass: true, cap: 2 });
    });
    HOMES_IN.forEach(([u, v], k) => stack.add(u + v + 0.4, () => house(px, LAND, { u, v, w: 1, d: 0.8, along: k % 2 ? "v" : "u", red: k % 3 === 0, h: 4 })));
    /* a house by each buyer outside: where they live */
    AWAY.forEach(([u, v], k) => stack.add(u + v - 0.5, () => house(px, LAND, { u: u - 0.9, v: v - 0.7, w: 1, d: 0.8, along: k % 2 ? "v" : "u", red: k % 2 === 0, h: 4 })));
    TREES_ON.forEach(([u, v], k) => stack.add(u + v, () => tree(px, LAND, u, v, k)));
    HERE.forEach(([u, v], k) =>
      stack.add(u + v, () => {
        const [x, y] = LAND.at(u, v);
        px.stand((k < b.inside ? BUYER.in : BUYER.off)[0], x, y);
      }),
    );
    AWAY.forEach(([u, v], k) => {
      stack.add(u + v, () => {
        const [x, y] = LAND.at(u, v);
        px.stand((k < b.outside ? BUYER.out : BUYER.off)[0], x, y);
      });
      if (k >= b.outside) return;
      /* what the buyer pays, on its way in */
      const at = (t * 0.2 + k * 0.37) % 1;
      const [cu, cv] = [u + (FIRM[0] - u) * at, v + (FIRM[1] - v) * at];
      stack.add(cu + cv, () => {
        const [x, y] = LAND.at(cu, cv);
        px.blit(COIN, x - 2, y - 5);
      });
    });
    stack.paint();
  };
  const corner = LAND.at(M0, M1);
  return (
    <Fig hold={play.hold}>
      <Seg label="Tier" value={String(tier)} options={BUYERS.map((x, k) => [String(k), x.tier] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <PixelStage h={TRADE_H} play paint={paint} label={`${b.eg}. ${b.read}`}>
        <path d={`M30 12L${corner[0] + 14} ${corner[1] - 8}`} stroke={C.edge} strokeWidth={0.7} />
        <T x={0} y={9} soft>
          the metro
        </T>
      </PixelStage>
      <Key
        items={[
          [C.soft, "Buyers in the metro"],
          [C.orange, "Buyers outside it"],
        ]}
      />
      <Read quiet={!!play.auto}>
        {b.eg}. {b.read}
      </Read>
    </Fig>
  );
}

/* ---------- RCA ---------- */

/* The RCA examples as they were when this round was committed (334f13d): a country's share of world trade in a
   product. The illustrations have spoken of a city and an industry since 2026-12-16; this rough draft is kept
   as it was, so it keeps its own copy. */
const FAIR: { key: SpriteName; of: string; has: number; says: string; read: string }[] = [
  { key: "corn", of: "corn", has: 8, says: "a larger share", read: "The country ships a larger share of the world’s corn than of everything the world ships: more than its fair share. RCA is above 1, and it is an effective exporter of corn." },
  { key: "soap", of: "soap", has: 3, says: "the same share", read: "The country ships the same share of the world’s soap as of everything the world ships: exactly its fair share. RCA is 1." },
  { key: "toaster", of: "toasters", has: 1, says: "a smaller share", read: "The country ships a smaller share of the world’s toasters than of everything the world ships: less than its fair share. RCA is below 1." },
];

/* The fair share, counted out on two ships: of all the world ships of one product, the containers that are the
   country's; and under it, of everything the world ships. */
const FAIR_ALL = 3;
const RCA_H = 118;
const DECKS = [39, 99];
/** one container from the side: ribbed, in its own colour or as one of the rest of the world's */
function container(px: Px, x: number, y: number, on: boolean, k: number) {
  const c = on ? [P.mid, P.teal, P.blue][k % 3] : P.track;
  const rib = on ? mix(c, P.ink, 0.25) : P.mark;
  px.rect(x, y, 17, 7, c);
  for (let i = 2; i < 17; i += 3) px.rect(x + i, y + 1, 1, 5, rib);
  px.rect(x, y + 6, 17, 1, rib);
}
/** a ship, its deck at y: a house and a funnel at the stern, twenty-four containers in two tiers, the first
 *  `on` of them the country's */
function ship(px: Px, deck: number, on: number, t: number) {
  /* the water it sits in */
  px.rect(0, deck + 9, PX_W, 4, P.water);
  for (let x = 0; x < PX_W; x += 8) px.rect(x + (Math.floor(t * 2 + deck) % 8), deck + 9, 3, 1, P.waterPale);
  px.poly([[4, deck], [278, deck], [268, deck + 10], [10, deck + 10]], P.deep);
  px.rect(8, deck + 7, 262, 2, P.orange);
  px.rect(4, deck, 274, 1, P.slate);
  px.rect(10, deck - 14, 22, 14, P.wall);
  px.rect(10, deck - 15, 22, 1, P.roof);
  for (let i = 0; i < 4; i++) px.rect(13 + i * 5, deck - 11, 3, 2, P.glassDeep);
  for (let i = 0; i < 4; i++) px.rect(13 + i * 5, deck - 6, 3, 2, P.glassDeep);
  px.rect(17, deck - 20, 6, 5, P.orange);
  px.rect(17, deck - 21, 6, 1, P.ink);
  for (let k = 0; k < 3; k++) {
    const up = (t * 2 + k * 2.4) % 7;
    px.rect(20 - Math.round(up), deck - 23 - Math.round(up * 0.8), 2, 2, up > 4 ? P.track : P.mark);
  }
  for (let k = 0; k < 24; k++) container(px, 40 + (k % 12) * 19, deck - 8 - Math.floor(k / 12) * 8, k < on, k);
}

/** the fair share for three products: more than it, exactly it, less than it */
export function PxRca() {
  const [i, setI] = useState(0);
  const play = useAutoAdvance(FAIR.length, i, setI, 6500);
  const eg = FAIR[i];
  const paint = (px: Px, t: number) => {
    px.blit(THINGS[eg.key], 0, 0);
    ship(px, DECKS[0], eg.has, t);
    ship(px, DECKS[1], FAIR_ALL, t + 3);
  };
  return (
    <Fig hold={play.hold}>
      <Seg label="Product" value={String(i)} options={FAIR.map((f, n) => [String(n), thingName(f.key)] as const)} onChange={(v) => play.pick(+v)} auto={play.auto} />
      <PixelStage h={RCA_H} play paint={paint} label={`${thingName(eg.key)}: the country ships ${eg.says} of the world's ${eg.of} ${eg.has === FAIR_ALL ? "as" : "than"} of everything the world ships`}>
        <T x={17} y={9}>
          Of the world’s {eg.of}
        </T>
        <T x={PX_W} y={9} a="end" b>
          {eg.says}
        </T>
        <T x={0} y={69}>
          Of everything the world ships
        </T>
        <T x={PX_W} y={69} a="end" b>
          its fair share
        </T>
      </PixelStage>
      <Key
        items={[
          [C.teal, "The country’s"],
          [C.mark, "The rest of the world’s"],
        ]}
      />
      <Read quiet={!!play.auto}>{FAIR[i].read}</Read>
    </Fig>
  );
}
