import type { ComponentType } from "react";
import { AlreadyInPlace, FeasibilityAxis, FewPlacesCan, OutlookNet, ToasterTakes } from "./complexity";
import { LetterGame, OutlookLetters } from "./letters";
import { RcaCalc, RcaScale, SixDigits, SpecializationIdea, TwoDigits, WhereBuyersAre } from "./industries";
import { AdminIdea, MetroIdea, PeerLineup, PeerNearest, ProfileBars } from "./places";
import { PxFeasible, PxLetters, PxOutlook } from "./pixel/complexity";
import { PxRca, PxSixDigits, PxSpecial, PxTrade, PxTwoDigits } from "./pixel/industries";
import { PxAdmin, PxMetro, PxNearest, PxPeers } from "./pixel/places";
import * as Draft from "./pixel-draft/industries";
import * as DraftC from "./pixel-draft/complexity";
import * as DraftP from "./pixel-draft/places";

/* Every term's small graphics (2026-12-08, the user's call: "iterate over
   each term and do substantial experimentation with adding very small
   graphics … if multiple options are thought of for a term, include a
   toggle/dropdown to switch between them"). A term has one to three, and
   the card's frame (TermFigure.tsx) switches between them; the first listed
   is the one shown.

   Reviewed on 2026-12-10 (the user's call: "evaluate if an example may be
   too abstract to be helpful", and for the complexity terms "can directly
   pull from this page more", the Growth Lab's Complexity Ladder
   explainer). Complexity, the outlook index and feasibility are drawn with
   that explainer's letters and words (./letters.tsx) and its toaster; RCA's
   containers were made larger and fewer (since 2026-12-16 RCA is drawn for
   a city and an industry, in workers); the closest peers are the nearest
   buildings on a map instead of ranked bars.

   On 2026-12-14 every term was redrawn as rendered models on a vector
   ground, the way the Metro area scene is (the user's call: "do a similar
   quality revision for all illustrations + sketches for the rest of the
   terms"), and then all of it was undone but the Complexity term's (her
   next two calls). So Complexity alone stands on that kit (./iso.tsx):
   the toaster large among what it takes, letter tiles with a thickness on
   a tray (the `raised` board; the outlook's and Feasibility's tiles are
   flat), six places as models over who does what. What it says and its
   controls did not change.

   Two lists, by what a graphic is drawn from. Which of them a card shows is
   the kind of graphic chosen on the card (./look.ts):

   - FIGURES: ILLUSTRATIONS, the "Illustration" kind. Drawn
     from nothing but what is written in these files: no graphic here names
     a city, none carries a made-up figure (a bar or a count only shows
     more or less, and the words say "a larger share", not "6 in 100"), and
     none reads data.
   - PIXEL_FIGURES: the "Pixel Art" kind, for every term, in two versions
     (the frame's tabs; the user's call, 2026-12-16): Rough Draft, the
     first round as it was committed in 334f13d (./pixel-draft), the tab a
     card opens on since 2026-12-17; and Denser Pixel Style, a fine grid of
     pixels painted in code (./pixel) with the term's point written over
     it: a dense made-up city for the terms about places, and for the rest
     things drawn as themselves (six businesses, an industry's model, the
     letters' board), since her call of 2026-12-17. Both are
     illustrations like the first list's: no city named, no made-up figure,
     no data read; they say what the term's illustration says.

   The "Pick A City" kind's graphics are kept in ./city.tsx (CITY_FIGURES),
   offered nowhere since 2026-12-16. The "Data Chart" and "Scroll
   Explainer" kinds were taken out that day (commit 334f13d has them).

   `source` says where a graphic's figures are from; without one the frame
   marks it an illustration. The captions are one plain line each: they are
   mine, not the team's, and are the first thing to rewrite. */

export interface FigureOption {
  id: string;
  /** its name in the frame's switch */
  label: string;
  /** one plain line under the graphic; none for a chart, which carries a title */
  caption?: string;
  /** the real data it draws; none: an illustration */
  source?: string;
  Body: ComponentType;
}

const NAICS_SOURCE = "North American Industry Classification System (US Census Bureau)";
/* RCA for a city and an industry since 2026-12-16 (the user's call); it spoke of a country's share of world trade */
const RCA_CAPTION = "[placeholder: RCA sets a city’s share of the country’s jobs in an industry against its share of all the country’s jobs.]";

export const FIGURES: Record<string, FigureOption[]> = {
  /* ---------- places and people ---------- */
  msa: [{ id: "idea", label: "The Idea", caption: "[placeholder: A metro area is a city and the places around it, taken as one.]", Body: MetroIdea }],
  admin: [{ id: "idea", label: "The Idea", caption: "[placeholder: The admin area is the city inside its own limits, one part of its metro area.]", Body: AdminIdea }],
  peers: [{ id: "lineup", label: "The Idea", caption: "[placeholder: Peers are the metros most like this one.]", Body: PeerLineup }],
  "who-peers-admin": [
    { id: "profile", label: "Measure By Measure", caption: "[placeholder: A closest peer sits beside the place on every measure it is matched on.]", Body: ProfileBars },
    { id: "nearest", label: "The Nearest Few", caption: "[placeholder: Every place is set by how different it is, and the nearest few are kept.]", Body: PeerNearest },
  ],

  /* ---------- industries ---------- */
  /* the two levels of detail: six businesses under their real codes, grouped by the digits read, so the frame
     names the classification as its source */
  naics2: [{ id: "digits", label: "The Digits", caption: "[placeholder: Businesses whose codes start with the same two digits are in the same sector.]", source: NAICS_SOURCE, Body: TwoDigits }],
  naics6: [{ id: "digits", label: "The Digits", caption: "[placeholder: Only businesses that share all six digits are the same industry.]", source: NAICS_SOURCE, Body: SixDigits }],
  specialization: [{ id: "idea", label: "The Idea", caption: "[placeholder: Specialization is one share divided by another.]", Body: SpecializationIdea }],
  tradability: [{ id: "buyers", label: "Where The Buyers Are", caption: "[placeholder: The tier follows from where an industry’s buyers are.]", Body: WhereBuyersAre }],
  rca: [
    { id: "calc", label: "Fair Share", caption: RCA_CAPTION, Body: RcaCalc },
    { id: "scale", label: "On The Scale", caption: "[placeholder: The line at 1 separates a city’s specializations from the rest of its industries.]", Body: RcaScale },
  ],

  /* ---------- complexity ---------- */
  complexity: [
    { id: "takes", label: "What It Takes", caption: "[placeholder: One product takes many kinds of know-how, held by many people.]", Body: ToasterTakes },
    { id: "letters", label: "Letters And Words", caption: "[placeholder: Know-how as letters, products as words: a place can only make what it can spell.]", Body: LetterGame },
    { id: "few", label: "Few Places Can", caption: "[placeholder: Complex work is the work few places can do.]", Body: FewPlacesCan },
  ],
  coi: [
    { id: "letters", label: "One Letter Away", caption: "[placeholder: The outlook counts the complex products a place is one step from.]", Body: OutlookLetters },
    { id: "net", label: "In The Product Space", caption: "[placeholder: The Atlas draws the same idea as a network: products that share know-how are linked.]", Body: OutlookNet },
  ],
  feasibility: [
    { id: "letters", label: "Already In Place", caption: "[placeholder: Feasibility is how much of what a product takes is in place.]", Body: AlreadyInPlace },
    { id: "axes", label: "On The Chart", caption: "[placeholder: Feasibility is one of the chart’s two axes; complexity is the other.]", Body: FeasibilityAxis },
  ],
};

/* the "Pixel Art" kind: two versions a term, the frame's tabs. Each carries the caption of the illustration it
   retells; the rough draft is the first round as committed (334f13d), so its RCA still speaks of a country's
   exports. */
const PIXEL_EG: Record<string, [string, ComponentType, ComponentType, string?]> = {
  msa: ["[placeholder: A metro area is a city and the places around it, taken as one.]", PxMetro, DraftP.PxMetro],
  admin: ["[placeholder: The admin area is the city inside its own limits, one part of its metro area.]", PxAdmin, DraftP.PxAdmin],
  peers: ["[placeholder: Peers are the metros most like this one.]", PxPeers, DraftP.PxPeers],
  "who-peers-admin": ["[placeholder: Every place is set by how different it is, and the nearest few are kept.]", PxNearest, DraftP.PxNearest],
  naics2: ["[placeholder: Businesses whose codes start with the same two digits are in the same sector.]", PxTwoDigits, Draft.PxTwoDigits, NAICS_SOURCE],
  naics6: ["[placeholder: Only businesses that share all six digits are the same industry.]", PxSixDigits, Draft.PxSixDigits, NAICS_SOURCE],
  specialization: ["[placeholder: Specialization is one share divided by another.]", PxSpecial, Draft.PxSpecial],
  tradability: ["[placeholder: The tier follows from where an industry’s buyers are.]", PxTrade, Draft.PxTrade],
  rca: [RCA_CAPTION, PxRca, Draft.PxRca],
  complexity: ["[placeholder: Know-how as letters, products as words: a place can only make what it can spell.]", PxLetters, DraftC.PxLetters],
  coi: ["[placeholder: The outlook counts the complex products a place is one step from.]", PxOutlook, DraftC.PxOutlook],
  feasibility: ["[placeholder: Feasibility is how much of what a product takes is in place.]", PxFeasible, DraftC.PxFeasible],
};
export const PIXEL_FIGURES: Record<string, FigureOption[]> = Object.fromEntries(
  Object.entries(PIXEL_EG).map(([id, [caption, Dense, Rough, source]]) => [
    id,
    [
      { id: "draft", label: "Rough Draft", caption: id === "rca" ? "[placeholder: RCA sets a country’s share of one product’s trade against its share of all trade.]" : caption, source, Body: Rough },
      { id: "dense", label: "Denser Pixel Style", caption, source, Body: Dense },
    ],
  ]),
);
