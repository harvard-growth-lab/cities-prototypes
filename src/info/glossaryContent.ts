/* The Glossary page's terms: twelve of them. Ten since 2026-12-10 (the
   user's calls that day: first "the terms should be filtered to only
   [fourteen rows of the tooltip sheet] plus any terms that had a tooltip in
   the text of part 1", then "filter the terms other than the ones from the
   tooltips again, just to these ones: RCA, Complexity Outlook Index and
   Feasibility"), and three more she added later that day ("add terms to
   glossary: admin area, 2-digit industries, 6-digit industries. in latter
   two, briefly include description on which parts of the tool/data viz are
   available in this digit level"), and one she took out after that
   ("remove the term entry for the split inside each block": main's term
   cards "split" and "splitSk", whose "More in the glossary" now opens the
   page at its first term, as main's own window does for a card it has no
   entry for). Until that day the page carried every row of the team's
   "Growth Lab Tooltip Text.csv" and every term part one's text defined, 56
   in all.

   The three added terms are written from the tool itself, read on
   2026-12-10: main's page calls the city proper "the admin" and draws it
   from the Census place (who-2024.js: place 2507000 beside metro 14460);
   its industry map is tiled at the 6-digit, 4-digit, 2-digit or sector
   level and opens at 2-digit (treemap.js, DEFAULT_GRAIN), its rankings and
   its measures stay 6-digit, and the city proper's jobs exist by 2-digit
   sector only (admin-sectors-2023.js, LODES). Until 2026-12-17 a `tool`
   field on the two levels said which parts of the tool are drawn at them
   (the "In This Tool" row); the user had it removed that day. Admin area's
   `why` is a draft of mine, as the other terms' are.

   Where the first ten came from (nine of them are left):

   - The terms with a tooltip in part one's text: the keys of main's TERMS
     (its term cards, button.term[data-term]) at cities-v-5 eb5f795.
     Complexity (its card and "Complexity rank", which main itself sends to
     complexity's entry), Tradability, Specialization, Metro area, Peer
     metros ("The five peer metros") and Closest peers (the cards
     who-peers-*, doing-peers and "Closest peer metros"). The seventh, The
     split inside each block, is the one taken out. `at` is the element in
     main's page where a card stands.
   - Three rows of the tooltip sheet (RCA, Complexity Outlook Index,
     Feasibility): `alt` is its Alternate Label (the filter matches it),
     `seen` its As Seen In and `sheet` its Definition word for word.

   THE WORDS ARE THIS BRANCH'S since 2026-12-10 (the user's call: "do a pass
   over the text for the terms in the glossary for conciseness, talking
   more generally instead of referencing a specific city whenever possible.
   Add a small section for 'why it matters to a city' for relevant
   concepts"). Until then the first five were read live out of main's
   glossary window (#glossaryOverlay .gl-entry) and the rest were copied
   word for word. Now every entry is written here in three parts:

   - `def`: what the term is, in a sentence or two, of a city or a metro in
     general. It keeps the source's own words where they were already
     short and general; what named Boston (its MSA's size, its five peers
     and their table, its job totals) is gone.
   - `why`: why it matters to a city, for the terms that are a
     concept. Complexity's is main's own paragraph; the other seven are
     drafts of mine, to check with the team. Closest peers is a note on
     method and carries none.
   - `measure` and `data`: how it is measured and what it is read from
     (the user's call, later that day: "fill in the how it's measured and
     in the data fields with concise information. if necessary, reference
     https://cities.taimur.sh/usa/place/boston-ma for where the data is
     being sourced. if not clear, leave as placeholder"). They are from
     three places, all read on 2026-12-10: main's entries and cards; the
     notes at the head of main's data files (src/legacy/*.js: which
     source and year each figure is); and the reference tool itself, its
     catalogue of indicators (cities.taimur.sh/data/indicators.parquet:
     source, detail and concept for each) and the method notes in its
     page (the peer match, the tradability score, the outlook index).
     Feasibility has neither: the sheet gives no rule and the reference
     has no measure by that name (its "relatedness density" is the likely
     one, to confirm), so both stay the placeholder.

   The sheet's three are the Atlas's, about countries and products. Since
   2026-12-16 they are written for a city and its industries (the user's
   call: "express RCA in terms of city and industry, and revise any other
   terms who definitions may be pulled from the atlas of economic
   complexity without being adapted to the context"): RCA as the city's
   share of the country's jobs in an industry against its share of all of
   them (the ratio this tool calls specialization, read the other way
   round), the outlook index and feasibility of a city's industries. The
   sheet's wording is still in `sheet`, and the "Explore Further" notes
   still describe the Atlas's pages, which are about countries. The topics
   and the related terms are mine.

   `at`, `seen` and `sheet` are kept as the record of where each term comes
   from; the page shows none of them (its "Appears In" and "As Seen In"
   fields were removed on 2026-12-08, the user's call).

   EVERY SHOWN STRING IS A PLACEHOLDER since 2026-12-17 (the user's call:
   "for all text in glossary, frame the current text with brackets like
   [placeholder: TEXT HERE]. don't include structural text like headers or
   section labels"): `def`, `why`, `measure`, `data`, the atlas
   `note` and the tiers' `def` read "[placeholder: …]" round the words they
   had, and the page sets them through Ph. So do the graphics' captions
   (./figures/index.ts) and the formulas' words (./formulas.ts). Names,
   headings, field labels and link text are not bracketed. */

export const GROUPS = [
  { id: "places", name: "Places and People" },
  { id: "industries", name: "Industries" },
  { id: "complexity", name: "Complexity" },
] as const;

export type GroupId = (typeof GROUPS)[number]["id"];

/** the Growth Lab tools the tooltip sheet names */
type Tool = "Atlas" | "Metroverse" | "Greenplexity" | "WIPO" | "Country Dashboards";

export interface Term {
  /** main's own id where the term is main's ("complexity" is #gl-complexity),
   *  so a term card's "More in the glossary" lands on it */
  id: string;
  name: string;
  group: GroupId;
  related: string[];
  /** what it is, in a sentence or two */
  def: string;
  /** why it matters to a city; none where the term is a note on method */
  why?: string;
  /** how it is measured; none: not clear yet (the placeholder stands in) */
  measure?: string;
  /** what it is read from, and for which years; none: not clear yet (the placeholder stands in) */
  data?: string;
  /** the sheet's Alternate Label */
  alt?: string;
  /** the sheet's As Seen In (kept as a record; not shown) */
  seen?: Tool[];
  /** the sheet's Definition, word for word (kept as a record; not shown) */
  sheet?: string;
  /** ids in main's page where part one defines the term (kept as a record; not shown) */
  at?: string[];
  /** where the Atlas of Economic Complexity shows the same idea for countries: the page's name there, its
   *  address, and what the reader will find */
  atlas?: { label: string; href: string; note: string };
}

/* The Atlas pages the four complexity terms link to ("for concepts relevant, add a link to the atlas of
   economic complexity where they can explore further", the user's call, 2026-12-10). Each address is a route
   of the Atlas's own app, checked against the live site that day; the notes follow the Atlas's own description
   of each page. The Atlas's glossary has no address per term, so a term links to the page that draws it. The
   outlook index is drawn in a country's profile, so its link opens the United States' (the reader can change
   the country there). Which terms and which pages is my choice. */
const ATLAS = "https://atlas.hks.harvard.edu";

export const TERMS: Term[] = [
  /* places and people (part one's term cards) */
  {
    id: "msa",
    name: "Metro area",
    group: "places",
    related: ["admin", "peers", "who-peers-admin"],
    def: "[placeholder: A metropolitan statistical area (MSA) is the functional city: a dense core and the places around it that are tied to it by commuting. It is the closest official shape to a labor market.]",
    why: "[placeholder: A city’s economy does not stop at its limits: workers, customers and employers cross them every day, and the city proper is often a small part of the whole. That is why most measures here are read at the metro scale.]",
    measure: "[placeholder: Drawn county by county: a county joins a metro when commuting ties it to the core.]",
    data: "[placeholder: Office of Management and Budget metro delineations, 2023 (387 US metros), as the Census publishes them. Population: Census Population Estimates, 2024.]",
  },
  {
    /* added 2026-12-10. Main's name for the city proper is "the admin" ("Boston Admin", "US admins"); it is a
       Census place */
    id: "admin",
    name: "Admin area",
    group: "places",
    alt: "City proper",
    related: ["msa", "who-peers-admin", "naics2"],
    def: "[placeholder: The city proper: the area inside a city’s own limits, under one local government. This tool calls it the admin, and reads it beside the metro area it is the core of.]",
    why: "[placeholder: A city’s government acts inside its limits, while its economy runs across the metro. Reading the two side by side shows what the city itself holds and what it shares with the places around it.]",
    measure: "[placeholder: A Census place: an incorporated city or town, by its legal boundary. Unemployment is published only for admins of about 25,000 people or more.]",
    data: "[placeholder: Census Population Estimates, IRS Statistics of Income (pay), Zillow Home Value Index and BLS Local Area Unemployment Statistics, 2024. Jobs and commuting: LODES, 2023, counted by the blocks inside the place.]",
  },
  {
    id: "peers",
    name: "Peer metros",
    group: "places",
    related: ["msa", "who-peers-admin"],
    def: "[placeholder: The metros most like a given one, used as its yardstick. An industry’s weight in a metro is set against its weight in the peers taken together, instead of in the nation.]",
    why: "[placeholder: The nation is a blunt yardstick: most large metros differ from it in the same ways. Against places of similar size and pay, what is distinctive about a city shows, and so does where it trails.]",
    measure: "[placeholder: An industry’s share of the metro’s jobs divided by its share of the peers’ jobs taken together: 1.0× is the same share as the peers, 2.0× twice theirs.]",
    data: "[placeholder: BLS Quarterly Census of Employment and Wages (QCEW): private-sector jobs by industry in the metro and its peers, 2024.]",
  },
  {
    /* main's term card "who-peers-admin" (and "who-peers-metro", "doing-peers"); the id is the card's.
       The measure's two lists are who-2024.js's two peersNotes, admin then metro; how the match is made is the
       reference page's own note on its peers */
    id: "who-peers-admin",
    name: "Closest peers",
    group: "places",
    related: ["peers", "msa"],
    def: "[placeholder: The few places most like a given one on several measures at once. Admins (cities proper) are matched with other admins, and metros with other metros.]",
    measure: "[placeholder: Every measure is standardized across all places, with population on a log scale and counted twice; the closest peers are the places at the shortest distance. Admins: population, density, home value, share of the metro and distance to its core. Metros: population, density, pay and home value.]",
    data: "[placeholder: Census Population Estimates, GHS-POP population density, IRS Statistics of Income (pay) and the Zillow Home Value Index, all as of 2014.]",
    at: ["page-doing"],
  },

  /* industries: the two levels of detail (added 2026-12-10), part one's term cards, then the sheet's RCA */
  {
    id: "naics2",
    name: "2-digit industries",
    group: "industries",
    alt: "NAICS sector",
    related: ["naics6", "admin"],
    def: "[placeholder: The broadest level of the North American Industry Classification System (NAICS): 20 sectors, each named by the first two digits of an industry’s code, such as manufacturing or health care and social assistance.]",
    measure: "[placeholder: NAICS gives every employer a six-digit code by what it mainly does; the first two digits are its sector. Three sectors span a range of codes: 31–33 manufacturing, 44–45 retail trade and 48–49 transportation and warehousing.]",
    data: "[placeholder: City proper: LODES, all jobs by sector, 2013 and 2023. Metro: BLS QCEW industries summed to their sectors, 2014 and 2024.]",
  },
  {
    id: "naics6",
    name: "6-digit industries",
    group: "industries",
    alt: "NAICS industry",
    related: ["naics2", "specialization", "tradability", "complexity"],
    def: "[placeholder: The finest level of NAICS: about 1,000 detailed industries, each with a full six-digit code, such as boat building or general hospitals.]",
    measure: "[placeholder: Each further digit of the code splits the group above it: sector (2 digits), subsector (3), industry group (4), NAICS industry (5), national industry (6).]",
    data: "[placeholder: BLS QCEW: private-sector jobs by 6-digit NAICS industry, counties summed to metros, 2014 and 2024.]",
  },
  {
    id: "specialization",
    name: "Specialization",
    group: "industries",
    related: ["peers", "rca"],
    def: "[placeholder: An industry is a specialization when a metro does more of it than the country does. It says nothing about size: a small industry can be a strong specialization, and a large one entirely ordinary.]",
    why: "[placeholder: Specializations are what is distinctive about a city, not what employs the most people. They point to what it is unusually good at, and to the know-how it can build on next.]",
    measure: "[placeholder: The industry’s share of jobs in the metro divided by its share of jobs nationally: 1.0× is the national rate, 2.0× twice the national share.]",
    data: "[placeholder: BLS QCEW: private-sector jobs by 6-digit NAICS industry, counties summed to metros, 2014 and 2024.]",
  },
  {
    id: "tradability",
    name: "Tradability",
    group: "industries",
    related: ["specialization", "complexity"],
    def: "[placeholder: How much of what an industry makes can be sold to someone outside the metro. Each industry falls in one of three tiers.]",
    why: "[placeholder: What a traded industry earns is new income arriving in the metro, and it can grow past the size of the local market. A local industry grows only as the metro does.]",
    measure: "[placeholder: A score from 0 to 1: the probability that an industry’s output is sold outside its region, inferred from how concentrated its jobs are across metros relative to population. The tiers are cuts at 0.8 and 0.2, so an industry near a cut could fall the other way.]",
    data: "[placeholder: Growth Lab tradable-sector classification (J. Daboin Pacheco), estimated on BLS QCEW jobs by 6-digit industry, 2022–2025.]",
  },
  {
    id: "rca",
    name: "RCA",
    group: "industries",
    related: ["specialization", "complexity"],
    def: "[placeholder: Revealed Comparative Advantage (RCA) measures whether a city has more than its “fair share” of an industry: a larger share of the country’s jobs in that industry than of all the country’s jobs.]",
    why: "[placeholder: RCA picks out the industries a city is relatively strong in, whatever their size: the ones it does more of than its size alone would explain. Those strengths hold the know-how it can build on next.]",
    measure: "[placeholder: The metro’s share of the country’s jobs in the industry, divided by its share of all the country’s jobs. Above 1, the metro has more than its fair share. It is the same number as Specialization, read the other way round.]",
    data: "[placeholder: BLS QCEW: private-sector jobs by 6-digit NAICS industry, counties summed to metros, 2024.]",
    seen: ["Atlas", "Greenplexity"],
    atlas: { label: "Product Space", href: `${ATLAS}/explore/productspace`, note: "[placeholder: The same measure for countries, on their exports: each product’s RCA, on the network of related products.]" },
    sheet: "Revealed Comparative Advantage (RCA) is a measure of whether a country is an exporter of a product, based on the relative advantage or disadvantage it has in the export of a certain good. A country is an effective exporter of a product if it exports more than its “fair share” or a share that is at least equal to the share of total world trade that the product represents (RCA > 1).",
  },

  /* complexity (part one's term card, then the sheet's two) */
  {
    id: "complexity",
    name: "Complexity",
    group: "complexity",
    related: ["coi", "tradability"],
    def: "[placeholder: The knowledge an industry takes to run. Work that needs many people with many different specialized skills, such as medical devices or research instruments, is complex; work that almost anywhere can do, such as food service or retail, is not.]",
    why: "[placeholder: Complex work is hard to copy. Places that hold it tend to pay more, to weather downturns better and to move more easily into the next complex thing, because the know-how is already there.]",
    measure: "[placeholder: An industry is scored by how few places host it and how capable those places are. A metro’s complexity is the mix of its industries, weighted by how much of each it does; its rank sets it against the other US metros, 1st the most complex.]",
    data: "[placeholder: Growth Lab complexity indices (ECI for metros, PCI for industries), computed within the US from BLS QCEW jobs by 6-digit industry, 2024.]",
    atlas: { label: "Complexity Rankings", href: `${ATLAS}/rankings`, note: "[placeholder: Countries and products ranked by economic complexity.]" },
  },
  {
    id: "coi",
    name: "Complexity Outlook Index",
    group: "complexity",
    alt: "COI",
    related: ["complexity", "feasibility"],
    def: "[placeholder: How many complex industries lie close to what a city already does. A high COI means many nearby, complex industries that rely on capabilities like the ones the city already has.]",
    why: "[placeholder: The outlook says how easy the next step up is. With many complex industries close to what it already does, a city can diversify by building on what it has; with few, each step is a longer jump.]",
    measure: "[placeholder: The sum, over the industries a metro does not yet have (a specialization under 1.0×), of each one’s complexity weighted by how close it lies to what the metro already does.]",
    data: "[placeholder: The reference tool’s outlook index for 387 US metros, built on BLS QCEW jobs by industry, 2004–2024.]",
    seen: ["Atlas"],
    atlas: { label: "Country Profile: Strategic Approach", href: `${ATLAS}/countries/840/strategic-approach`, note: "[placeholder: The United States by its complexity and how well connected it is to new opportunities; any country can be chosen.]" },
    sheet: "A measure of how many complex products are near a country’s current set of productive capabilities. A high COI reflects an abundance of nearby, complex products that rely on capabilities similar to a country's existing production.",
  },
  {
    id: "feasibility",
    name: "Feasibility",
    group: "complexity",
    related: ["coi", "complexity"],
    def: "[placeholder: The share of the capabilities, skills and know-how a new industry needs that a city already has.]",
    why: "[placeholder: It separates the realistic bets from the long shots: a city grows a new industry most easily where most of what it takes is already in place.]",
    seen: ["Country Dashboards", "Greenplexity"],
    atlas: { label: "Feasibility Chart", href: `${ATLAS}/explore/feasibility`, note: "[placeholder: Products by their complexity and a country’s ability to diversify into them.]" },
    sheet: "Measures the share of capabilities, skills, and know-how present in a location that is necessary to jumpstart a specific activity",
  },
];

/** Tradability's three tiers, in main's colours and (shortened, and of a metro in general) main's words:
 *  the key under the definition */
export const TIERS = [
  { name: "Traded", color: "#255862", def: "[placeholder: sells most of its output outside the metro]" },
  { name: "Partly traded", color: "#59838c", def: "[placeholder: sells some outside and some to the people in the metro]" },
  { name: "Local", color: "#b9ccd0", def: "[placeholder: serves the people in the metro; the customer has to be there]" },
] as const;

/** the card's two sections, each under its heading and pictogram: what the term is, and why it matters */
export const DEF = "Definition";
export const WHY = "Why It Matters to a City";

/** what stands in for an unwritten field */
export const PLACEHOLDER = {
  measure: "[placeholder: how it is measured, and from what]",
  data: "[placeholder: dataset, years]",
};

/** A to Z by name, an opening "The" set aside */
const sortKey = (name: string) => name.replace(/^the\s+/i, "").toLowerCase();
export const byName = (a: Term, b: Term) => sortKey(a.name).localeCompare(sortKey(b.name));
