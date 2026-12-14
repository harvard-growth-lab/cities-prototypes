import type { ComponentType } from "react";
import { ATLAS_SOURCE, CITIES_SOURCE } from "./chartData";
import { CitiesScatter, FeasibleProducts, IndustryComplexity, MetroShares, MetrosScatter, OutlookCountries, RcaProducts, SpecialAcross, TradabilityJobs } from "./charts";
import { CityClosest, CityComplexity, CityInMetro, CityPeers, CitySpecial, CityTiers } from "./city";
import { CITY_SOURCE } from "./cities";
import { AlreadyInPlace, FeasibilityAxis, FewPlacesCan, OutlookNet, ToasterTakes } from "./complexity";
import { LetterGame, OutlookLetters } from "./letters";
import { RcaCalc, RcaScale, SixDigits, SpecializationIdea, TwoDigits, WhereBuyersAre } from "./industries";
import { AdminIdea, MetroIdea, PeerLineup, PeerNearest, ProfileBars } from "./places";
import { PxFeasible, PxLetters, PxOutlook } from "./pixel/complexity";
import { PxRca, PxSixDigits, PxSpecial, PxTrade, PxTwoDigits } from "./pixel/industries";
import { PxAdmin, PxMetro, PxNearest, PxPeers } from "./pixel/places";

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
   containers are larger and fewer; the closest peers are the nearest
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

   Four lists, by what a graphic is drawn from (the user's calls of
   2026-12-10, and of 2026-12-14 for the fourth). Which of them a card shows is the kind of graphic chosen on
   the card (./look.ts):

   - FIGURES: ILLUSTRATIONS, the "Illustration" and "Sketch" kinds. Drawn
     from nothing but what is written in these files: no graphic here names
     a city, none carries a made-up figure (a bar or a count only shows
     more or less, and the words say "a larger share", not "6 in 100"), and
     none reads data.
   - CITY_FIGURES: the "Pick A City" kind, for the six terms the tool
     measures for a place and the admin area, with a city menu
     (./city.tsx). Real figures for four example metros, a snapshot
     (./cities.ts).
   - CHART_FIGURES: the "Data Chart" kind, for every term but the two
     industry levels, a chart of real figures (./charts.tsx,
     ./chartData.ts).

   - PIXEL_FIGURES: the "Pixel Art" kind, for every term: one drawing as
     a small dense grid of pixels, painted in code (./pixel). An
     illustration like the first list's: no city named, no made-up figure,
     no data read; it says what the term's illustration says.

   A fifth kind is not listed here: the "Scroll Explainer" kind's stepped
   drawings (./stories.tsx), which take the place of a card's text and
   graphic instead of standing in this frame.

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

export const FIGURES: Record<string, FigureOption[]> = {
  /* ---------- places and people ---------- */
  msa: [{ id: "idea", label: "The Idea", caption: "A metro area is a city and the places around it, taken as one.", Body: MetroIdea }],
  admin: [{ id: "idea", label: "The Idea", caption: "The admin area is the city inside its own limits, one part of its metro area.", Body: AdminIdea }],
  peers: [{ id: "lineup", label: "The Idea", caption: "Peers are the metros most like this one.", Body: PeerLineup }],
  "who-peers-admin": [
    { id: "profile", label: "Measure By Measure", caption: "A closest peer sits beside the place on every measure it is matched on.", Body: ProfileBars },
    { id: "nearest", label: "The Nearest Few", caption: "Every place is set by how different it is, and the nearest few are kept.", Body: PeerNearest },
  ],

  /* ---------- industries ---------- */
  /* the two levels of detail: six businesses under their real codes, grouped by the digits read, so the frame
     names the classification as its source */
  naics2: [{ id: "digits", label: "The Digits", caption: "Businesses whose codes start with the same two digits are in the same sector.", source: NAICS_SOURCE, Body: TwoDigits }],
  naics6: [{ id: "digits", label: "The Digits", caption: "Only businesses that share all six digits are the same industry.", source: NAICS_SOURCE, Body: SixDigits }],
  specialization: [{ id: "idea", label: "The Idea", caption: "Specialization is one share divided by another.", Body: SpecializationIdea }],
  tradability: [{ id: "buyers", label: "Where The Buyers Are", caption: "The tier follows from where an industry’s buyers are.", Body: WhereBuyersAre }],
  rca: [
    { id: "calc", label: "Fair Share", caption: "RCA sets a country’s share of one product’s trade against its share of all trade.", Body: RcaCalc },
    { id: "scale", label: "On The Scale", caption: "The line at 1 separates what a country is an effective exporter of.", Body: RcaScale },
  ],

  /* ---------- complexity ---------- */
  complexity: [
    { id: "takes", label: "What It Takes", caption: "One product takes many kinds of know-how, held by many people.", Body: ToasterTakes },
    { id: "letters", label: "Letters And Words", caption: "Know-how as letters, products as words: a place can only make what it can spell.", Body: LetterGame },
    { id: "few", label: "Few Places Can", caption: "Complex work is the work few places can do.", Body: FewPlacesCan },
  ],
  coi: [
    { id: "letters", label: "One Letter Away", caption: "The outlook counts the complex products a place is one step from.", Body: OutlookLetters },
    { id: "net", label: "In The Product Space", caption: "The Atlas draws the same idea as a network: products that share know-how are linked.", Body: OutlookNet },
  ],
  feasibility: [
    { id: "letters", label: "Already In Place", caption: "Feasibility is how much of what a product takes is in place.", Body: AlreadyInPlace },
    { id: "axes", label: "On The Chart", caption: "Feasibility is one of the chart’s two axes; complexity is the other.", Body: FeasibilityAxis },
  ],
};

/* the "Pixel Art" kind: one drawing a term, a small dense grid of pixels painted in code (./pixel). Each
   carries the caption of the illustration it retells. */
const PIXEL = "Pixel Art";
export const PIXEL_FIGURES: Record<string, FigureOption> = {
  msa: { id: "pixel", label: PIXEL, caption: "A metro area is a city and the places around it, taken as one.", Body: PxMetro },
  admin: { id: "pixel", label: PIXEL, caption: "The admin area is the city inside its own limits, one part of its metro area.", Body: PxAdmin },
  peers: { id: "pixel", label: PIXEL, caption: "Peers are the metros most like this one.", Body: PxPeers },
  "who-peers-admin": { id: "pixel", label: PIXEL, caption: "Every place is set by how different it is, and the nearest few are kept.", Body: PxNearest },
  naics2: { id: "pixel", label: PIXEL, caption: "Businesses whose codes start with the same two digits are in the same sector.", source: NAICS_SOURCE, Body: PxTwoDigits },
  naics6: { id: "pixel", label: PIXEL, caption: "Only businesses that share all six digits are the same industry.", source: NAICS_SOURCE, Body: PxSixDigits },
  specialization: { id: "pixel", label: PIXEL, caption: "Specialization is one share divided by another.", Body: PxSpecial },
  tradability: { id: "pixel", label: PIXEL, caption: "The tier follows from where an industry’s buyers are.", Body: PxTrade },
  rca: { id: "pixel", label: PIXEL, caption: "RCA sets a country’s share of one product’s trade against its share of all trade.", Body: PxRca },
  complexity: { id: "pixel", label: PIXEL, caption: "Know-how as letters, products as words: a place can only make what it can spell.", Body: PxLetters },
  coi: { id: "pixel", label: PIXEL, caption: "The outlook counts the complex products a place is one step from.", Body: PxOutlook },
  feasibility: { id: "pixel", label: PIXEL, caption: "Feasibility is how much of what a product takes is in place.", Body: PxFeasible },
};

const PICK = "Pick A City";
export const CITY_FIGURES: Record<string, FigureOption> = {
  msa: { id: "city", label: PICK, caption: "How much of its metro area the city itself is.", source: `Census population estimates, 2024, from ${CITY_SOURCE}`, Body: CityInMetro },
  admin: { id: "city", label: PICK, caption: "How much of its metro area the city itself is.", source: `Census population estimates, 2024, from ${CITY_SOURCE}`, Body: CityInMetro },
  peers: { id: "city", label: PICK, caption: "The metros most like the one chosen, among every US metro.", source: "US metros, 2024", Body: CityPeers },
  "who-peers-admin": { id: "city", label: PICK, caption: "The nearest metros, by how different each is.", source: "US metros, 2014 values", Body: CityClosest },
  specialization: { id: "city", label: PICK, caption: "An industry’s share of jobs in the metro, over its share nationally.", source: `Industry groups, 2024, from ${CITY_SOURCE}`, Body: CitySpecial },
  tradability: { id: "city", label: PICK, caption: "Every industry sits in one of three tiers.", source: `Industry groups, 2024, from ${CITY_SOURCE}`, Body: CityTiers },
  complexity: { id: "city", label: PICK, caption: "A metro’s complexity, set beside the others in the menu.", source: `Metro complexity, 2024, from ${CITY_SOURCE}`, Body: CityComplexity },
};

const DATA = "The Data";
/* a chart says what it is in its own title, so the frame adds only where its figures are from, in a few words */
const REF = `${CITIES_SOURCE}, 2024`;
export const CHART_FIGURES: Record<string, FigureOption> = {
  msa: { id: "chart", label: DATA, source: `Census Population Estimates, 2024, via ${CITIES_SOURCE}`, Body: MetroShares },
  /* the admin area shares the metro's chart: both are about how much of a metro its largest city is */
  admin: { id: "chart", label: DATA, source: `Census Population Estimates, 2024, via ${CITIES_SOURCE}`, Body: MetroShares },
  peers: { id: "chart", label: DATA, source: "US metros, 2024", Body: MetrosScatter },
  "who-peers-admin": { id: "chart", label: DATA, source: "US cities, 2024", Body: CitiesScatter },
  specialization: { id: "chart", label: DATA, source: REF, Body: SpecialAcross },
  tradability: { id: "chart", label: DATA, source: REF, Body: TradabilityJobs },
  rca: { id: "chart", label: DATA, source: ATLAS_SOURCE, Body: RcaProducts },
  complexity: { id: "chart", label: DATA, source: REF, Body: IndustryComplexity },
  coi: { id: "chart", label: DATA, source: ATLAS_SOURCE, Body: OutlookCountries },
  feasibility: { id: "chart", label: DATA, source: ATLAS_SOURCE, Body: FeasibleProducts },
};
