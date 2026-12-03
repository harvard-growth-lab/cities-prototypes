/* The Glossary page's terms.

   Five are main's own, written: the entries of its glossary window
   (#glossaryOverlay in the page). They are not copied here: the page reads
   them out of main's markup (mainEntries), so a re-port brings their words
   along and the page and the window can never disagree.

   The rest are placeholders, there to give each version a real page's
   length: terms the tool's sections and this branch's diagnosis use, under
   the six topics the production app's glossary page was grouped by. A
   name is a label; what it means, how it is measured and what it is read
   from are bracketed, to be written. */

export const GROUPS = [
  { id: "places", name: "Places" },
  { id: "growth", name: "Growth and the Diagnosis" },
  { id: "industries", name: "Industries" },
  { id: "commuting", name: "Commuting" },
  { id: "life", name: "Quality of Life" },
  { id: "innovation", name: "Innovation and Firms" },
] as const;

export type GroupId = (typeof GROUPS)[number]["id"];

export interface Term {
  /** main's own id where the term is main's ("complexity" is #gl-complexity),
   *  so a term card's "More in the glossary" lands on it */
  id: string;
  name: string;
  group: GroupId;
  related: string[];
}

export const TERMS: Term[] = [
  { id: "msa", name: "Metro area", group: "places", related: ["admin", "peers"] },
  { id: "admin", name: "Admin", group: "places", related: ["msa", "commuters"] },
  { id: "peers", name: "Peer metros", group: "places", related: ["msa", "specialization"] },

  { id: "population-wages", name: "Population vs wages chart", group: "growth", related: ["city-types", "growth-rate"] },
  { id: "diagnostic-pathway", name: "Diagnostic Pathway", group: "growth", related: ["labor-demand-supply", "city-types"] },
  { id: "labor-demand-supply", name: "Labor demand and labor supply", group: "growth", related: ["diagnostic-pathway", "real-wage"] },
  { id: "city-types", name: "Magnet, Sponge, Fortress, Leak", group: "growth", related: ["population-wages", "diagnostic-pathway"] },
  { id: "growth-rate", name: "Growth rate", group: "growth", related: ["population-wages", "real-wage"] },
  { id: "real-wage", name: "Real wage", group: "growth", related: ["cost-of-living", "growth-rate"] },
  { id: "home-value", name: "Home value", group: "growth", related: ["cost-of-living", "real-wage"] },

  { id: "industry", name: "Industry", group: "industries", related: ["sector", "tradability"] },
  { id: "sector", name: "Sector", group: "industries", related: ["industry", "shift-share"] },
  { id: "tradability", name: "Tradability", group: "industries", related: ["specialization", "industry"] },
  { id: "specialization", name: "Specialization", group: "industries", related: ["peers", "complexity"] },
  { id: "complexity", name: "Complexity", group: "industries", related: ["relatedness", "specialization"] },
  { id: "relatedness", name: "Relatedness", group: "industries", related: ["complexity", "industry"] },
  { id: "shift-share", name: "Shift-share", group: "industries", related: ["sector", "growth-rate"] },

  { id: "commuters", name: "Commuters", group: "commuting", related: ["jobs-per-resident", "admin"] },
  { id: "jobs-per-resident", name: "Jobs per working resident", group: "commuting", related: ["commuters", "msa"] },

  { id: "amenity-score", name: "Amenity score", group: "life", related: ["cost-of-living", "home-value"] },
  { id: "cost-of-living", name: "Cost of living", group: "life", related: ["real-wage", "home-value"] },

  { id: "patents", name: "Patents", group: "innovation", related: ["startup-exit", "complexity"] },
  { id: "startup-exit", name: "Startup and exit rates", group: "innovation", related: ["patents", "industry"] },
  { id: "remoteness", name: "Remoteness", group: "innovation", related: ["msa", "complexity"] },
];

/** what stands in for an unwritten entry */
export const PLACEHOLDER = {
  def: (name: string) => `[placeholder: definition of ${name}]`,
  measure: "[placeholder: how it is measured, and from what]",
  data: "[dataset, years]",
  used: "[placeholder: the sections that use this term]",
};

/** main's own subtitle for its glossary window */
export const LEDE = "The terms this tool uses, and how each is measured.";

/** A to Z by name, an opening "The" set aside */
const sortKey = (name: string) => name.replace(/^the\s+/i, "").toLowerCase();
export const byName = (a: Term, b: Term) => sortKey(a.name).localeCompare(sortKey(b.name));

export interface MainEntry {
  /** main's heading for it */
  name: string;
  /** the entry's body as main wrote it (its paragraphs, the tiers' key, the
   *  peers' table), without the heading */
  html: string;
}

/** Main's written entries, read out of its glossary window by term id. The
 *  ids come off (the copies would repeat them); the classes stay, so main's
 *  own rules dress the copies wherever they are set inside a .gl-entry. */
export function mainEntries(): Record<string, MainEntry> {
  const out: Record<string, MainEntry> = {};
  document.querySelectorAll<HTMLElement>("#glossaryOverlay .gl-entry").forEach((el) => {
    const copy = el.cloneNode(true) as HTMLElement;
    const h = copy.querySelector("h3");
    const name = h?.textContent?.trim() ?? "";
    h?.remove();
    copy.querySelectorAll("[id]").forEach((n) => n.removeAttribute("id"));
    out[el.id.replace(/^gl-/, "")] = { name, html: copy.innerHTML };
  });
  return out;
}
