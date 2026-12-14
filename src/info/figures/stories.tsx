import type { ComponentType, ReactNode } from "react";
import { C, Key, Svg, T, W } from "./kit";
import { Per100, thingName } from "./engines";
import { Buyers, FAIR, FairShare, SPEC_EG, buyersName } from "./industries";
import { ToasterDrawing } from "./complexity";
import { Board, Crowd, InHand, OUTLOOKS, OUTLOOK_KEY, RACKS, WORD_ROWS, madeLook, reachLook } from "./letters";
import { METRO_KEY, MetroDrawing } from "./places";
import { RH } from "./region";

/* The "Scroll Explainer" kind of graphic (2026-12-10, the user's call:
   "add one more glossary variant that makes mini, scrolly-telling style
   explainers for at least some of the more complex terms, aiming to walk
   the user through what a term is and why it matters for a city (briefly
   and simply)").

   Seven of the twelve terms have one. An explainer is three to five
   steps of a sentence or two, scrolled past a drawing that stays put and
   changes with the step (the frame is ../TermStory.tsx). Its first step
   is the term's definition and its last is why the term matters to a
   city: both are the card's own words (def and why in
   ../glossaryContent.ts), so they are written once. The steps between
   are written here, and are mine.

   This file holds the steps and the COMPACT drawings, the ones a window
   under 1200px gets: the illustrations', driven by the step instead of by
   a control (the same parts, ./engines.tsx, ./letters.tsx and the three
   topic files, the same rules). Where two steps share a drawing its
   marks change in place (the stylesheet eases them); where they do not,
   one fades in over the other. A wider window gets the large scenes of
   ./storiesWide.tsx instead, on a stage pinned across the card.

   No drawing in either names a city, carries a made-up figure or reads
   data. Complexity, the outlook index and feasibility are told with the
   Growth Lab's Complexity Ladder explainer's own picture (the user's
   call, 2026-12-10): a toaster and what it takes, then know-how as
   letters and products as words. */

export interface StoryStep {
  title: string;
  text: string;
}
export interface Story {
  /** the steps between "what it is" and "why it matters to a city" */
  mid: StoryStep[];
  /** the drawing at a step, counted from the definition's (0) */
  Scene: ComponentType<{ step: number }>;
  /** the room the tallest of its drawings takes, so the frame does not jump */
  h: number;
}

/** a drawing that takes another's place: keyed, so it fades in */
const Swap = ({ id, children }: { id: string; children: ReactNode }) => (
  <div key={id} className="gf gx-scene">
    {children}
  </div>
);

/* ---------- a scale with a line on it: which side of the line a thing stands ---------- */

const LINE = 0.4;
interface Mark {
  name: string;
  /** where along the scale: only a side of the line, never a figure */
  v: number;
}
/** a few named things along a measure, the line that divides them, and the one the step is about */
function Scale({ marks, shown, on, at, more, label }: { marks: readonly Mark[]; shown: readonly number[]; on: number; at: string; more: string; label: string }) {
  const x0 = 26;
  const pw = W - 70;
  const px = (v: number) => x0 + v * pw;
  return (
    <Svg h={64} label={label}>
      <line x1={0} x2={W} y1={32} y2={32} stroke={C.edge} />
      <line x1={px(LINE)} x2={px(LINE)} y1={20} y2={44} stroke={C.ink} />
      <T x={px(LINE)} y={60} a="middle" b>
        {at}
      </T>
      <T x={0} y={60} soft>
        ← less
      </T>
      <T x={W} y={60} a="end" soft>
        {more}
      </T>
      {marks.map((m, i) => {
        const over = m.v > LINE;
        return (
          <g key={m.name} opacity={shown.includes(i) ? 1 : 0}>
            {i === on && <circle cx={px(m.v)} cy={32} r={10} fill="none" stroke={C.ink} strokeWidth={1.5} />}
            <circle cx={px(m.v)} cy={32} r={6} fill={over ? C.teal : m.v === LINE ? C.soft : C.white} stroke={over || m.v === LINE ? undefined : C.edge} strokeWidth={1.5} />
            <T x={px(m.v)} y={14} a="middle" b={i === on} soft={i !== on}>
              {m.name}
            </T>
          </g>
        );
      })}
    </Svg>
  );
}

/* ---------- Metro area ---------- */

const MetroStory = ({ step }: { step: number }) => (
  <div className="gf">
    <MetroDrawing outline={step >= 1} proper={step >= 2} />
    <Key items={METRO_KEY} />
  </div>
);

/* ---------- Specialization ---------- */

const SPEC_MARKS: Mark[] = [
  { name: SPEC_EG[0].name, v: 0.86 },
  { name: SPEC_EG[1].name, v: LINE },
  { name: SPEC_EG[2].name, v: 0.06 },
];
/** a hundred workers in a city and in the country, then the two shares as one mark on a scale */
function SpecializationStory({ step }: { step: number }) {
  const i = step === 2 ? 1 : 0;
  const eg = SPEC_EG[i];
  return (
    <div className="gf">
      <Per100
        label={`${eg.name}: ${eg.says[0]} of the workers in the city, ${eg.says[1]} of the workers in the country`}
        rows={[
          { text: `${eg.name}: of the workers in a city`, n: eg.here, color: C.teal, says: eg.says[0] },
          { text: "…and of the workers in the country", n: eg.nat, color: C.soft, says: eg.says[1] },
        ]}
      />
      <div className="gx-layer" data-off={step === 0 ? "" : undefined}>
        <Scale
          marks={SPEC_MARKS}
          shown={step <= 1 ? [0] : step === 2 ? [0, 1] : [0, 1, 2]}
          on={i}
          at="1.0×"
          more="more than the country →"
          label="Three industries by how much of each a city does beside the country: boat building more, restaurants the same, farming less"
        />
      </div>
    </div>
  );
}

/* ---------- Tradability ---------- */

/** the tier each step draws: partly traded with the definition, then local, then traded */
const TIER_AT = [1, 0, 2, 2];
const TradabilityStory = ({ step }: { step: number }) => (
  <div className="gf">
    <p className="gf-sub">{buyersName(TIER_AT[step])}</p>
    <Buyers tier={TIER_AT[step]} income={step === 3} />
  </div>
);

/* ---------- RCA ---------- */

const RCA_MARKS: Mark[] = [
  { name: thingName(FAIR[0].key), v: 0.86 },
  { name: thingName(FAIR[1].key), v: LINE },
  { name: thingName(FAIR[2].key), v: 0.06 },
];
/** a country's share of a product's trade beside its share of all trade, then the same test for a city */
function RcaStory({ step }: { step: number }) {
  if (step === 3)
    return (
      <Swap id="city">
        <SpecializationStory step={1} />
      </Swap>
    );
  const i = step === 2 ? 2 : 0;
  return (
    <Swap id="country">
      <FairShare i={i} />
      <div className="gx-layer" data-off={step === 0 ? "" : undefined}>
        <Scale marks={RCA_MARKS} shown={step <= 1 ? [0] : [0, 2]} on={i} at="1" more="RCA →" label="Two products along the RCA scale: the country ships more than its fair share of corn and less than its fair share of toasters" />
      </div>
    </Swap>
  );
}

/* ---------- Complexity ---------- */

/** the letters a place holds as the steps go: a few, then most of them */
const HELD = [RACKS.few, RACKS.few, RACKS.more];
const OVER = "A place’s know-how, as letters";
/** a toaster and what it takes; know-how as letters and what they spell; then who can make what */
function ComplexityStory({ step }: { step: number }) {
  if (step === 0)
    return (
      <Swap id="toaster">
        <ToasterDrawing />
      </Swap>
    );
  if (step <= 2)
    return (
      <Swap id="letters">
        <Board label="Fifteen letters, each a kind of know-how, and nine products spelled with them: the more letters a place holds, the more it can spell" held={HELD[step]} look={(w) => madeLook(w, HELD[step])} over={OVER} raised />
      </Swap>
    );
  return (
    <Swap id="few">
      <Crowd label="Nine products and six places: the short words are spelled by all of them and the longest by one" what="Product" who="Place" rows={WORD_ROWS} col={step === 4 ? 0 : null} />
    </Swap>
  );
}

/* ---------- Complexity Outlook Index ---------- */

/** what a place makes, what is one letter from it, and how many of those are complex */
function OutlookStory({ step }: { step: number }) {
  const low = step === 3;
  const held = OUTLOOKS[low ? 1 : 0].held;
  return (
    <div className="gf">
      <Board
        label="A place's know-how as letters: the products it makes, the ones it is one letter from, and which of those are complex"
        held={held}
        look={(w) => (step === 0 ? madeLook(w, held) : reachLook(w, held, true, step >= 2))}
        over="What the place knows how to do"
        note={
          <g opacity={step >= 2 ? 1 : 0}>
            <T x={W} y={13} a="end" b>
              {low ? "A low outlook" : "A high outlook"}
            </T>
          </g>
        }
      />
      <Key items={OUTLOOK_KEY} />
    </div>
  );
}

/* ---------- Feasibility ---------- */

const BETS = [null, ["most of it in place", "about half", "little of it"], ["A realistic bet", null, "A long shot"]] as const;
/** the letters three products need, and how many of them the place already holds */
const FeasibilityStory = ({ step }: { step: number }) => (
  <div className="gf">
    <InHand notes={BETS[step] ?? [null, null, null]} next={step === 2} />
  </div>
);

export const STORIES: Record<string, Story> = {
  msa: {
    mid: [{ title: "One Line Around Them", text: "The line is drawn county by county: round the core’s county and every county that sends enough of its workers there each day. A county where few make the trip stays outside." }],
    Scene: MetroStory,
    h: RH + 28,
  },
  specialization: {
    mid: [
      { title: "One Share Over the Other", text: "Divide the industry’s share of the metro’s workers by its share of the country’s. At 1.0× the two are the same; above it, the metro does more of the industry than the country does." },
      { title: "Not a Measure of Size", text: "A large industry can be entirely ordinary. Restaurants employ many people in every metro, so their share is about the same as the country’s." },
    ],
    Scene: SpecializationStory,
    h: 212,
  },
  tradability: {
    mid: [
      { title: "Local: The Buyers Are Already There", text: "A restaurant serves the people in the metro, and the customer has to be there. The money changes hands inside the metro." },
      { title: "Traded: The Buyers Are Elsewhere", text: "A software firm sells mostly to buyers outside the metro. What they pay is income the metro did not have before." },
    ],
    Scene: TradabilityStory,
    h: 204,
  },
  rca: {
    mid: [
      { title: "More Than Its Fair Share", text: "A country’s fair share of a product is its share of everything the world trades. When its share of the product is larger than that, RCA is above 1." },
      { title: "Less Than Its Fair Share", text: "Where its share of a product falls short of its share of all trade, RCA is below 1: the country is not an effective exporter of it." },
    ],
    Scene: RcaStory,
    h: 232,
  },
  complexity: {
    mid: [
      { title: "Know-How Is Like Letters", text: "Think of each kind of know-how as a letter and each product as a word. A place can only make what it can spell." },
      { title: "Longer Words Need More Letters", text: "Short words come first. The long ones need nearly every letter at once, so few places can spell them: those are the complex products." },
      { title: "Few Places Can Do the Hardest Work", text: "Nobody can see the letters, but everybody can see the words. Count who makes what: simple things are made almost everywhere, and the ones that take the most know-how at once in few places." },
    ],
    Scene: ComplexityStory,
    h: 212,
  },
  coi: {
    mid: [
      { title: "What Is One Step Away", text: "Take know-how as letters and products as words. A product is within reach when the place already holds all but one of the letters it needs." },
      { title: "Count the Complex Ones", text: "The outlook counts the complex products among those within reach: the long words. Several of them: a high outlook." },
    ],
    Scene: OutlookStory,
    h: 232,
  },
  feasibility: {
    mid: [{ title: "Letters Already in Hand", text: "Take know-how as letters and a product as a word. A new product is feasible when the place already holds most of the letters it needs, because it uses them in what it makes now." }],
    Scene: FeasibilityStory,
    h: 168,
  },
};
