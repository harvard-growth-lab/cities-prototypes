import type { ComponentType, CSSProperties, ReactNode } from "react";
import { C, Head, People, Person, Sprite, spoke } from "./kit";
import type { SpriteName } from "./sprites";
import { thingName } from "./engines";
import { FAIR, SPEC_EG } from "./industries";
import { boundary } from "./places";
import { BY_MAKERS, LETTERS, OUTLOOKS, PLACES, RACKS, Tile, WORDS, cap, madeLook, reachLook, spells, wordOf, type Rack, type Word, type WordLook } from "./letters";

/* The scroll explainers' wide stage (2026-12-10, the user's call: "review
   scroll explainers. feel comfortable with making significantly more
   immersive graphics for this version (can break from current layout)").

   Where the window has room (../TermStory.tsx decides) an explainer is no
   longer the side card's small drawing advanced by the scroll: it is one
   large scene, pinned across the whole card, with the step's words on a
   card that scrolls over it. Each scene here is drawn for that stage on
   an 800 by 600 canvas, and is ONE picture that changes with the step:
   its objects stay on screen and move, grow, light up or step back
   (.gw-at eases the move), so a reader sees one thing turn into the next
   instead of one drawing swapped for another.

   The scenes are the illustrations' own parts at scale (the rendered
   objects, the flat people, the letter tiles of ./letters.tsx), under the
   illustrations' rules: no data read, no city or country named, no
   made-up figure, no shadows. The complexity scenes follow the Growth
   Lab's Complexity Ladder explainer: its toaster, its letters and words,
   and its shelf where the crowd of makers thins.

   Words in a scene keep a fixed size on screen whatever the stage's size
   (the stylesheet divides by --gw-k, as the side card's drawings do); a
   tile's letter is part of its tile and grows with it. Under 1200px the
   compact scenes of ./stories.tsx stand in. */

const VW = 800;
const VH = 600;

function Stage({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg className="gw-svg" viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={label}>
      {children}
    </svg>
  );
}

/** something that keeps its place in the scene from step to step and moves there: (x, y) is where its own
 *  origin stands, s how large it is drawn about that origin */
function At({ x, y, s = 1, o = 1, delay = 0, children }: { x: number; y: number; s?: number; o?: number; delay?: number; children: ReactNode }) {
  return (
    <g className="gw-at" style={{ transform: `translate(${x}px, ${y}px) scale(${s})`, opacity: o, transitionDelay: delay ? `${delay}ms` : undefined }}>
      {children}
    </g>
  );
}

/** a word in a scene. `big` is a scene's own heading. `halo` rims it in the stage's ground where it lies over marks. */
function L({ x, y, a = "start", big, soft, b, o = 1, halo, children }: { x: number; y: number; a?: "start" | "middle" | "end"; big?: boolean; soft?: boolean; b?: boolean; o?: number; halo?: boolean; children: ReactNode }) {
  return (
    <text
      className={big ? "gw-big" : undefined}
      x={x}
      y={y}
      textAnchor={a}
      fill={soft ? C.soft : C.ink}
      fontWeight={b || big ? 600 : 400}
      opacity={o}
      {...(halo ? { stroke: C.ground, strokeWidth: 5, strokeLinejoin: "round" as const, paintOrder: "stroke" } : {})}
    >
      {children}
    </text>
  );
}

/* ================= the floor of words, and the rack ================= */

/** where each of the nine words stands on the floor: three across, the short ones first */
const GRID = WORDS.map((_, i) => ({ x: 140 + (i % 3) * 260, base: 100 + Math.floor(i / 3) * 150 }));
const TS = 26;
const TP = 29;
const FULL: WordLook = { tile: () => "on" };

/** one product on the floor: the object standing at its origin, its word in tiles under it */
function FloorWord({ word, x, base, s = 1, o = 1, look, tiles = true, tag, delay }: { word: Word; x: number; base: number; s?: number; o?: number; look: WordLook; tiles?: boolean; tag?: string | null; delay?: number }) {
  const n = word.w.length;
  const x0 = -(n * TP - (TP - TS)) / 2;
  return (
    <At x={x} y={base} s={s} o={o} delay={delay}>
      <g opacity={look.dim ? 0.4 : 1}>
        <Sprite name={word.key} x={0} base={0} h={70} w={100} ghost={look.ghost} />
        <g opacity={tiles ? 1 : 0}>
          {[...word.w].map((ch, i) => (
            <Tile key={i} x={x0 + i * TP} y={12} s={TS} ch={ch} look={look.tile(ch)} fs={15} />
          ))}
          <rect x={-120} y={-78} width={240} height={124} rx={12} fill="none" stroke={C.orange} strokeWidth={2.5} opacity={look.ring ? 1 : 0} />
          <L x={0} y={58} a="middle" soft o={tag ? 1 : 0}>
            {tag ?? "one letter away"}
          </L>
        </g>
      </g>
    </At>
  );
}

const RACK_Y = 504;
const RS = 36;
const RP = 42;
const RX = (VW - (LETTERS.length * RP - (RP - RS))) / 2;
const rackX = (ch: string) => RX + LETTERS.indexOf(ch) * RP + RS / 2;

/** the place's rack along the foot of the scene: fifteen letters on a plank, the held ones solid */
function RackPlank({ held, o = 1, label, note }: { held: Rack; o?: number; label: string; note?: string | null }) {
  return (
    <g opacity={o}>
      <L x={RX} y={RACK_Y - 12} soft halo>
        {label}
      </L>
      <L x={VW - RX} y={RACK_Y - 12} a="end" big halo o={note ? 1 : 0}>
        {note ?? ""}
      </L>
      <rect x={RX - 14} y={RACK_Y} width={VW - 2 * RX + 28} height={RS + 16} rx={9} fill={C.tintDeep} />
      {LETTERS.map((ch, i) => (
        <Tile key={ch} x={RX + i * RP} y={RACK_Y + 8} s={RS} ch={ch} look={held.has(ch) ? "on" : "miss"} fs={19} />
      ))}
    </g>
  );
}

/* ================= Complexity ================= */

const TAKES = ["Sheet-metal stamping", "Resistance wire", "Heat-proof plastics", "Timers and thermostats", "Safety testing", "Global logistics"];
/** where a word stands on the shelf: the one most places make first */
const SHELF_X = (w: Word) => 62 + BY_MAKERS.indexOf(w) * 84.5;
const SHELF_BASE = 520;
const CROWD_BASE = 432;
const CROWD_STEP = 60;

/** A toaster and all it takes; the toaster among nine products on a floor of letter tiles, with a rack that
 *  fills; then the same nine on a shelf from the simplest to the most complex, under the places that make each. */
function ComplexityWide({ step }: { step: number }) {
  const hero = step === 0;
  const shelf = step >= 3;
  const held = step <= 1 ? RACKS.few : RACKS.more;
  return (
    <Stage label="A toaster and the know-how it takes; then nine products as words spelled from a place's letters; then the same products by how many places can make each, from corn that every place makes to forklifts that one does">
      {/* what one toaster takes */}
      <g opacity={hero ? 1 : 0}>
        <L x={400} y={150} a="middle" big>
          One toaster takes all of this
        </L>
        {TAKES.map((name, i) => {
          const left = i < 3;
          const y = 240 + (i % 3) * 74;
          const [x1, x2] = left ? [236, 304] : [564, 496];
          return (
            <g key={name}>
              <path d={`M${x1} ${y - 5}L${x2} ${314 + (y - 314) * 0.5}`} stroke={C.edge} strokeWidth={1.25} fill="none" />
              <circle cx={x1} cy={y - 5} r={4} fill={C.teal} />
              <L x={left ? x1 - 12 : x1 + 12} y={y} a={left ? "end" : "start"}>
                {name}
              </L>
            </g>
          );
        })}
      </g>

      {/* the places that make each product: a stack over it, the place that makes everything at the foot */}
      <g opacity={shelf ? 1 : 0}>
        <rect x={22} y={CROWD_BASE - 60} width={756} height={76} rx={12} fill={C.tintDeep} opacity={step === 4 ? 1 : 0} />
        <L x={20} y={44} soft>
          Each building is a place that makes it
        </L>
        <L x={780} y={104} a="end" big>
          {step === 4 ? "One place makes them all" : "The crowd thins"}
        </L>
        <L x={780} y={130} a="end" soft>
          {step === 4 ? "Whoever can make the hardest thing can make the rest." : "Simple things are made almost everywhere,"}
        </L>
        <L x={780} y={150} a="end" soft o={step === 4 ? 0 : 1}>
          the hardest in very few places.
        </L>
        {WORDS.map((w, i) =>
          PLACES.map(
            (rack, j) =>
              spells(w, rack) && (
                <g key={`${i}-${j}`} className="gw-rise" style={{ transitionDelay: shelf ? `${300 + j * 70}ms` : "0ms" }} opacity={shelf ? 1 : 0}>
                  <ellipse cx={SHELF_X(w)} cy={CROWD_BASE - j * CROWD_STEP} rx={17} ry={6.5} fill={j === 0 && step === 4 ? C.teal : C.mark} />
                  <Sprite name="office" x={SHELF_X(w)} base={CROWD_BASE - j * CROWD_STEP} h={50} />
                </g>
              ),
          ),
        )}
        {WORDS.map((w) => (
          <L key={w.w} x={SHELF_X(w)} y={SHELF_BASE + 30} a="middle">
            {cap(w.say)}
          </L>
        ))}
        <L x={20} y={590} soft>
          ← simple
        </L>
        <L x={780} y={590} a="end" soft>
          complex →
        </L>
      </g>

      {WORDS.map((w, i) => {
        const toaster = w.w === "TOASTER";
        const at = shelf ? { x: SHELF_X(w), base: SHELF_BASE, s: 0.8 } : hero && toaster ? { x: 400, base: 410, s: 2.75 } : { ...GRID[i], s: 1 };
        return <FloorWord key={w.w} word={w} {...at} o={hero && !toaster ? 0 : 1} look={hero || shelf ? FULL : madeLook(w, held)} tiles={!hero && !shelf} delay={shelf ? i * 30 : 0} />;
      })}
      <RackPlank held={held} o={hero || shelf ? 0 : 1} label="A place’s know-how, as letters" />
    </Stage>
  );
}

/* ================= Complexity Outlook Index ================= */

/** the floor of words under one place's rack: what it spells, what it is one letter from, how many of those are
 *  long; then a place with as many letters and a poorer view */
function OutlookWide({ step }: { step: number }) {
  const low = step === 3;
  const held = OUTLOOKS[low ? 1 : 0].held;
  return (
    <Stage label="A place's know-how as a rack of letters and nine products as words: the ones it spells, the ones it is one letter from, and how many of those are the long, complex ones">
      {WORDS.map((w, i) => {
        const look = step === 0 ? madeLook(w, held) : reachLook(w, held, true, step >= 2);
        const one = step >= 1 && !spells(w, held) && !look.dim;
        return <FloorWord key={w.w} word={w} {...GRID[i]} look={look} tag={one ? "one letter away" : null} />;
      })}
      <RackPlank held={held} label={low ? "Another place: as many letters, but different ones" : "What the place knows how to do"} note={step >= 2 ? (low ? "A low outlook" : "A high outlook") : null} />
    </Stage>
  );
}

/* ================= Feasibility ================= */

const CANDIDATES = ["ROBOT", "CLOCK", "FORKLIFT"].map(wordOf);
const MAKES = ["CORN", "SOAP", "CAMERA"].map(wordOf);
const CAND_X = [140, 400, 660];
const CS = 28;
const CP = 31;
const IN_PLACE = ["most of it in place", "about half", "little of it"];
/** where a candidate's first tile starts */
const candX = (w: Word, i: number) => CAND_X[i] - (w.w.length * CP - (CP - CS)) / 2;
const BETS = ["A realistic bet", "", "A long shot"];

/** three products a place could take up over its rack: the tiles it already holds are wired to the rack */
function FeasibilityWide({ step }: { step: number }) {
  const held = RACKS.place;
  return (
    <Stage label="A place's know-how as a rack of letters, and three products it could start making: it already holds most of the letters robots need, about half of those clocks need, and few of those forklifts need">
      <L x={20} y={34} soft>
        What the place already makes
      </L>
      {MAKES.map((w, i) => (
        <g key={w.w}>
          <Sprite name={w.key} x={64 + i * 104} base={94} h={46} w={70} />
          <L x={64 + i * 104} y={116} a="middle">
            {cap(w.say)}
          </L>
        </g>
      ))}
      <L x={20} y={176} soft>
        Three products it could take up
      </L>
      {/* the letters in hand, each joined to the rack it comes from: drawn first, so every word lies over them */}
      {CANDIDATES.map((w, i) =>
        [...w.w].map((ch, k) => {
          const x = candX(w, i) + k * CP + CS / 2;
          return held.has(ch) ? <path key={`${w.w}${k}`} d={`M${x} 346C${x} 440 ${rackX(ch)} 420 ${rackX(ch)} ${RACK_Y + 6}`} fill="none" stroke={C.teal} strokeWidth={1.5} opacity={step >= 1 ? 0.32 : 0} /> : null;
        }),
      )}
      {CANDIDATES.map((w, i) => {
        const x0 = candX(w, i);
        return (
          <g key={w.w}>
            <Sprite name={w.key} x={CAND_X[i]} base={300} h={104} w={150} />
            {[...w.w].map((ch, k) => (
              <Tile key={k} x={x0 + k * CP} y={316} s={CS} ch={ch} look={held.has(ch) ? "on" : step === 2 && i === 0 ? "next" : "miss"} fs={16} />
            ))}
            <L x={CAND_X[i]} y={376} a="middle" soft halo o={step === 1 ? 1 : 0}>
              {IN_PLACE[i]}
            </L>
            <L x={CAND_X[i]} y={378} a="middle" big halo o={step === 2 ? 1 : 0}>
              {BETS[i]}
            </L>
          </g>
        );
      })}
      <RackPlank held={held} label="What the place already knows how to do" />
    </Stage>
  );
}

/* ================= Tradability ================= */

const TX = 360;
const TY = 300;
/* Where the buyers stand, each by its middle, as the side card's drawing has them (./industries.tsx): the ones
   in the metro above and below the firm, the ones outside fanned to either side of the metro, a fifth of a
   quarter turn apart. So every line runs clear of every other buyer. Each list is in the order its buyers come
   on, so a tier's few are spread round the firm, no two of them straight across it from each other. */
const T_IN: [number, number][] = [[290, 428], [430, 172], [430, 428], [290, 172], [360, 150], [360, 450]];
const T_OUT: [number, number][] = [
  [-20, 370], [200, 330], [40, 310], [140, 310], [0, 330], [180, 300], [-40, 300], [160, 330], [20, 380], [217, 290],
].map(([deg, d]) => [Math.round(TX + d * Math.cos((deg * Math.PI) / 180)), Math.round(TY + d * Math.sin((deg * Math.PI) / 180))]);
/** a buyer is drawn this tall; a line stops this far short of a buyer's middle */
const T_BUYER = 34;
const T_CLEAR = 25;
const FIRMS: { name: string; sprite: SpriteName; h: number; inside: number; outside: number }[] = [
  { name: "A restaurant: local", sprite: "shop", h: 92, inside: 6, outside: 0 },
  { name: "A hospital: partly traded", sprite: "hospital", h: 112, inside: 4, outside: 4 },
  { name: "A software firm: traded", sprite: "office", h: 128, inside: 1, outside: 10 },
];
/** the tier each step draws: partly traded with the definition, then local, then traded */
const TIER_AT = [1, 0, 2, 2];

/** one firm at the heart of its metro, its buyers inside and outside the line, and what the outside ones pay
 *  on its way in */
function TradabilityWide({ step }: { step: number }) {
  const f = FIRMS[TIER_AT[step]];
  const income = step === 3;
  return (
    <Stage label={`${f.name}. A firm in its metro, with ${f.outside ? "some of its buyers outside the metro's line" : "every buyer inside the metro's line"}`}>
      <ellipse cx={TX} cy={TY} rx={236} ry={196} fill={C.tint} stroke={C.edge} strokeWidth={1.5} strokeDasharray="7 6" />
      <L x={TX} y={92} a="middle" soft>
        the metro
      </L>
      {FIRMS.map((x) => (
        <L key={x.name} x={20} y={40} big o={x === f ? 1 : 0}>
          {x.name}
        </L>
      ))}
      {T_IN.map(([x, y], i) => (
        <line key={i} {...spoke(TX, TY, x, y, T_CLEAR)} stroke={C.edge} strokeWidth={1.75} strokeLinecap="round" opacity={i < f.inside ? 1 : 0} />
      ))}
      {T_OUT.map(([x, y], i) => (
        <line key={i} className={income ? "gw-flow" : undefined} {...spoke(TX, TY, x, y, T_CLEAR)} stroke={C.orange} strokeWidth={2} strokeDasharray="7 7" strokeLinecap="round" opacity={i < f.outside ? 1 : 0} />
      ))}
      {T_IN.map(([x, y], i) => (
        <Person key={i} x={x} base={y + T_BUYER / 2} h={T_BUYER} tone="grey" ghost={i >= f.inside} ground={C.tint} />
      ))}
      {T_OUT.map(([x, y], i) => (
        <Person key={i} x={x} base={y + T_BUYER / 2} h={T_BUYER} tone="orange" ghost={i >= f.outside} ground={C.ground} />
      ))}
      {/* what each buyer outside pays, travelling in along its line */}
      {T_OUT.map(([x, y], i) => {
        const run = spoke(TX, TY, x, y, T_CLEAR);
        return (
          <g key={i} opacity={income && i < f.outside ? 1 : 0}>
            <text className="gw-big gw-coin" style={{ "--x0": run.x1, "--y0": run.y1 + 6, "--x1": run.x2, "--y1": run.y2 + 6, animationDelay: `${-i * 0.37}s` } as CSSProperties} textAnchor="middle" fontWeight={700} fill={C.ink} stroke={C.ground} strokeWidth={5} strokeLinejoin="round" paintOrder="stroke">
              $
            </text>
          </g>
        );
      })}
      {FIRMS.map((x) => (
        <Sprite key={x.name} name={x.sprite} x={TX} base={TY + 56} h={x.h} opacity={x === f ? 1 : 0} />
      ))}
      <g opacity={income ? 1 : 0}>
        <L x={780} y={40} a="end" big>
          New income arriving
        </L>
      </g>
      <circle cx={26} cy={66} r={6} fill={C.soft} />
      <L x={40} y={71} soft>
        Buyers in the metro
      </L>
      <circle cx={26} cy={90} r={6} fill={C.orange} />
      <L x={40} y={95} soft>
        Buyers outside it
      </L>
    </Stage>
  );
}

/* ================= Metro area ================= */

/* the same two lines as the side card's drawing, for the stage: a boundary as a map has it, corners and straight
   runs, not a circle (the user's call, 2026-12-10) */
const METRO_LINE = boundary([
  [70, 150], [134, 150], [176, 84], [238, 84], [238, 52], [372, 52], [372, 70], [446, 70], [460, 96], [540, 84], [560, 84], [560, 150],
  [636, 150], [636, 214], [650, 238], [642, 270], [656, 300], [640, 330], [648, 362], [630, 396], [630, 452], [612, 470], [604, 520],
  [548, 548], [470, 560], [470, 588], [300, 588], [300, 566], [226, 566], [206, 548], [150, 548], [150, 500], [120, 500],
  [104, 476], [62, 476], [62, 420], [40, 420], [40, 300], [56, 280], [48, 256], [66, 236],
]);
const CITY_LINE = boundary([
  [250, 270], [250, 240], [296, 240], [308, 226], [368, 226], [384, 244], [410, 250], [410, 306], [400, 322], [418, 344], [410, 394], [372, 394],
  [352, 412], [292, 412], [278, 392], [246, 384], [254, 336], [236, 318], [242, 286],
]);
const MX = 330;
const MY = 330;
const SUBURBS: [number, number][] = [[120, 200], [92, 366], [184, 506], [356, 534], [524, 474], [566, 286], [482, 134], [276, 106]];
const FAR: [number, number] = [724, 320];

/** a city and the places whose workers travel to it each day; the line drawn round them; the city proper as a
 *  small part of the whole */
function MetroWide({ step }: { step: number }) {
  const outline = step >= 1;
  const proper = step >= 2;
  return (
    <Stage label="A city with eight places round it whose workers commute in, all inside one irregular boundary, the metro area; a ninth place, too far to commute, is outside it">
      <path d={METRO_LINE} fill={C.tint} stroke={C.edge} strokeWidth={2} strokeDasharray="8 7" strokeLinejoin="round" opacity={outline ? 1 : 0} />
      {SUBURBS.map(([x, y], i) => {
        const a = Math.atan2(MY - y, MX - x);
        const [x1, y1] = [x + Math.cos(a) * 42, y + Math.sin(a) * 42];
        const [x2, y2] = [MX - Math.cos(a) * 96, MY - Math.sin(a) * 96];
        return (
          <g key={i}>
            <path className="gw-flow" d={`M${x1} ${y1}L${x2} ${y2}`} stroke={C.soft} strokeWidth={2} strokeDasharray="7 7" strokeLinecap="round" />
            <Head x={x2} y={y2} deg={(a * 180) / Math.PI} size={7} color={C.soft} />
            <Sprite name={i % 2 ? "cottage" : "house"} x={x} base={y + 22} h={50} w={58} />
          </g>
        );
      })}
      <path d={CITY_LINE} fill={C.white} stroke={C.teal} strokeWidth={1.5} strokeLinejoin="round" opacity={proper ? 1 : 0} />
      <Sprite name="tower" x={MX - 36} base={MY + 26} h={104} />
      <Sprite name="office" x={MX + 36} base={MY + 34} h={110} />
      <Sprite name="office" x={MX - 2} base={MY + 62} h={136} />
      <L x={MX} y={proper ? MY - 146 : MY - 122} a="middle" big halo>
        {proper ? "The city proper" : "The city"}
      </L>
      <L x={MX} y={MY - 124} a="middle" soft halo o={proper ? 1 : 0}>
        a small part of the whole
      </L>
      <Sprite name="house" x={FAR[0]} base={FAR[1] + 22} h={50} w={58} />
      <g opacity={outline ? 1 : 0}>
        <L x={790} y={FAR[1] + 52} a="end" soft>
          Too far to commute:
        </L>
        <L x={790} y={FAR[1] + 72} a="end" soft>
          not part of it
        </L>
        <L x={20} y={40} big>
          The metro area
        </L>
        <path d="M120 52L150 124" stroke={C.edge} strokeWidth={1.25} />
      </g>
      <g opacity={outline ? 0 : 1}>
        <L x={20} y={40} soft>
          The arrows are the daily trip to work
        </L>
      </g>
    </Stage>
  );
}

/* ================= a scale with a line on it ================= */

const LINE = 0.4;
interface Mark {
  name: string;
  v: number;
}
/** a few named things along a measure, the line that divides them, and the one the step is about */
function WideScale({ marks, shown, on, at, less, more, o = 1 }: { marks: readonly Mark[]; shown: readonly number[]; on: number; at: string; less: string; more: string; o?: number }) {
  const [x0, x1, y] = [90, 710, 528];
  const px = (v: number) => x0 + v * (x1 - x0);
  return (
    <g opacity={o}>
      <line x1={40} x2={760} y1={y} y2={y} stroke={C.edge} strokeWidth={1.5} />
      <line x1={px(LINE)} x2={px(LINE)} y1={y - 22} y2={y + 22} stroke={C.ink} strokeWidth={1.5} />
      <L x={px(LINE)} y={y + 46} a="middle" b>
        {at}
      </L>
      <L x={40} y={y + 46} soft>
        {less}
      </L>
      <L x={760} y={y + 46} a="end" soft>
        {more}
      </L>
      {marks.map((m, i) => {
        const over = m.v > LINE;
        return (
          <g key={m.name} opacity={shown.includes(i) ? 1 : 0}>
            <circle cx={px(m.v)} cy={y} r={17} fill="none" stroke={C.ink} strokeWidth={2} opacity={i === on ? 1 : 0} />
            <circle cx={px(m.v)} cy={y} r={11} fill={over ? C.teal : m.v === LINE ? C.soft : C.white} stroke={over || m.v === LINE ? undefined : C.edge} strokeWidth={2} />
            <L x={px(m.v)} y={y - 30} a="middle" b={i === on} soft={i !== on}>
              {m.name}
            </L>
          </g>
        );
      })}
    </g>
  );
}

/* ================= Specialization ================= */

const SPEC_MARKS: Mark[] = [
  { name: SPEC_EG[0].name, v: 0.86 },
  { name: SPEC_EG[1].name, v: LINE },
  { name: SPEC_EG[2].name, v: 0.06 },
];
/** a hundred people in ten rows of ten, the first `on` of them in the colour */
function Hundred({ x, on, color }: { x: number; on: number; color: string }) {
  return <People x={x} y={132} n={100} on={on} per={10} dx={33} dy={30} k={2.3} color={color} off={C.track} />;
}

/** a hundred workers of a city beside a hundred of the country, then the two shares as one mark on a scale */
function SpecializationWide({ step }: { step: number }) {
  const i = step === 2 ? 1 : 0;
  const eg = SPEC_EG[i];
  return (
    <Stage label={`${eg.name}: ${eg.says[0]} of the workers in the city, ${eg.says[1]} of the workers in the country`}>
      {SPEC_EG.map((x) => (
        <L key={x.name} x={400} y={40} a="middle" big o={x === eg ? 1 : 0}>
          {x.name}
        </L>
      ))}
      <L x={200} y={96} a="middle">
        Of a hundred workers in a city
      </L>
      <Hundred x={51.5} on={eg.here} color={C.teal} />
      <L x={200} y={446} a="middle" b>
        {eg.says[0]}
      </L>
      <L x={602} y={96} a="middle">
        Of a hundred workers in the country
      </L>
      <Hundred x={453.5} on={eg.nat} color={C.soft} />
      <L x={602} y={446} a="middle" b>
        {eg.says[1]}
      </L>
      <WideScale marks={SPEC_MARKS} shown={step <= 1 ? [0] : step === 2 ? [0, 1] : [0, 1, 2]} on={i} at="1.0×" less="← less than the country" more="more than the country →" o={step === 0 ? 0 : 1} />
    </Stage>
  );
}

/* ================= RCA ================= */

const RCA_MARKS: Mark[] = [
  { name: thingName(FAIR[0].key), v: 0.86 },
  { name: thingName(FAIR[1].key), v: LINE },
  { name: thingName(FAIR[2].key), v: 0.06 },
];
const FAIR_ALL = 3;
/** twenty-four containers in four rows of six, centred on x: the first `on` of them the country's */
function Stack({ x, on }: { x: number; on: number }) {
  return (
    <>
      {Array.from({ length: 24 }, (_, k) => (
        <Sprite key={k} name="cont_blue" x={x - 140 + (k % 6) * 56} base={172 + Math.floor(k / 6) * 50} h={34} w={52} ghost={k >= on} />
      ))}
    </>
  );
}

/** a country's share of one product's trade beside its share of all trade; then the same test for a city */
function RcaWide({ step }: { step: number }) {
  const city = step === 3;
  const i = step === 2 ? 2 : 0;
  const eg = FAIR[i];
  return (
    <>
      <div className={"gw-layer" + (city ? " is-off" : "")} aria-hidden={city || undefined}>
        <Stage label={`${thingName(eg.key)}: the country ships ${eg.says} of the world's ${eg.of} than of everything the world ships`}>
          {FAIR.map((x) => (
            <g key={x.key} opacity={x === eg ? 1 : 0}>
              <Sprite name={x.key} x={198} base={64} h={46} w={72} />
              <L x={198} y={96} a="middle">
                Of the world’s {x.of}, the country’s
              </L>
              <L x={198} y={364} a="middle" b>
                {x.says}
              </L>
            </g>
          ))}
          <Stack x={198} on={eg.has} />
          <Sprite name="soap" x={566} base={62} h={26} w={40} />
          <Sprite name="toaster" x={604} base={64} h={40} />
          <Sprite name="corn" x={644} base={62} h={22} w={40} />
          <L x={602} y={96} a="middle">
            Of everything the world ships
          </L>
          <Stack x={602} on={FAIR_ALL} />
          <L x={602} y={364} a="middle" b>
            its fair share
          </L>
          <WideScale marks={RCA_MARKS} shown={step <= 1 ? [0] : [0, 2]} on={i} at="1" less="← less than its fair share" more="RCA →" o={step === 0 ? 0 : 1} />
        </Stage>
      </div>
      <div className={"gw-layer" + (city ? "" : " is-off")} aria-hidden={!city || undefined}>
        <SpecializationWide step={1} />
      </div>
    </>
  );
}

/** the wide scene of each term that has a scroll explainer */
export const WIDE: Record<string, ComponentType<{ step: number }>> = {
  msa: MetroWide,
  specialization: SpecializationWide,
  tradability: TradabilityWide,
  rca: RcaWide,
  complexity: ComplexityWide,
  coi: OutlookWide,
  feasibility: FeasibilityWide,
};
