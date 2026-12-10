#!/usr/bin/env node
/* Pull what the glossary's "Pick A City" graphics draw, for a small list of
   example metros, and write src/info/figures/cities.ts.

   usage:  node scripts/build-glossary-cities.mjs [--cache <dir>] [--refresh]

   WHY. The glossary's general graphics name no city (the user's call,
   2026-12-10), and one set of them lets the reader pick a city instead
   ("make another variant that allows the user to select a city to explore a
   certain concept (within limited, reasonable scope) for relevant terms";
   taken out the same day and brought back with "add pick a city back in,
   after review data fetching should be fine, but limit to a small list of
   example cities"). Main's page carries Boston's figures only, so the other
   cities' have to come from somewhere: this is that pull. Boston is drawn
   from the same pull, so every city in the menu is worked the same way.

   WHAT IT READS. The files the reference tool's own pages fetch
   (https://cities.taimur.sh/data/usa/*.parquet): the directories of places
   and metros, their yearly panels, each
   metro's jobs by industry, the nation's, the industries' attributes
   (complexity, tradability) and the metros' complexity. Nothing is made up.

   WHAT IT WORKS OUT, per metro (METROS below):
   - the metro's largest place, taken as "the city", its people and the
     metro's, and how many places the metro has;
   - the metro's jobs by industry group (NAICS 4-digit, 2024): each one's
     specialization (its share of the metro's jobs over its share of the
     nation's), the ones furthest ahead, its three largest, and the share of
     jobs in each tradability tier;
   - the metro's complexity rank among every US metro, and the share of its
     jobs in industries more complex than the middle one;
   - for the "Data Charts" set, the specialization of a few named industries
     (COMPARE) in every metro of the list, so one chart can set them side by
     side.

   WHERE IT DIFFERS FROM PART ONE. Part one's industries are 6-digit and its
   tiers are set there; here they are 4-digit groups, with a group's tier
   read off its tradability by the cut-offs part one's rows show (0.8 and
   up traded, under 0.2 local). And part one states Boston Metro's
   complexity as 8th of 382, from another build of the reference; this file
   gives it 7th of 387. Both are printed at the end so the gap stays in view.

   NEEDS the `duckdb` CLI on the PATH to read parquet (brew install duckdb),
   as scripts/build-driver-data.mjs does; everything else is plain Node. */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src/info/figures/cities.ts");
const argv = process.argv.slice(2);
const opt = (name, fallback) => (argv.indexOf(name) >= 0 && argv[argv.indexOf(name) + 1] ? argv[argv.indexOf(name) + 1] : fallback);
const CACHE = opt("--cache", path.join(os.tmpdir(), "glossary-cities"));
const REFRESH = argv.includes("--refresh");
const BASE = "https://cities.taimur.sh/data/usa";

/* The menu, kept small (the user's call): Boston, and three metros known for one thing each (oil, cars, hotels),
   so a concept reads differently from one city to the next. Which three is this branch's choice; another city is
   one more id. */
const METROS = ["14460", "26420", "19820", "29820"];
const YEAR = 2024;
/** an industry has to hold this share of a metro's jobs to be listed, so a handful of jobs cannot top a ranking */
const SIZEABLE = 0.003;
const TRADED = 0.8;
const LOCAL = 0.2;
/** the industries set side by side across the list, by NAICS group: one each city is known for, and one every city has */
const COMPARE = ["5417", "2111", "3361", "7211", "7225"];

/* the reference's names are the Census's, long; these are the ones the lists turn up, shortened to fit a row */
const SHORT = {
  "Scientific Research and Development Services": "Scientific research",
  "Colleges, Universities, and Professional Schools": "Colleges and universities",
  "Navigational, Measuring, Electromedical, and Control Instruments Manufacturing": "Measuring instruments",
  "Software Publishers": "Software publishers",
  "Other Financial Investment Activities": "Investment management",
  "School and Employee Bus Transportation": "School and staff buses",
  "General Medical and Surgical Hospitals": "General hospitals",
  "Restaurants and Other Eating Places": "Restaurants",
  "Oil and Gas Extraction": "Oil and gas extraction",
  "Basic Chemical Manufacturing": "Basic chemicals",
  "Agriculture, Construction, and Mining Machinery Manufacturing": "Mining and farm machinery",
  "Support Activities for Mining": "Oilfield services",
  "Petroleum and Petroleum Products Merchant Wholesalers": "Fuel wholesalers",
  "Support Activities for Water Transportation": "Port services",
  "Employment Services": "Staffing agencies",
  "Architectural, Engineering, and Related Services": "Architecture and engineering",
  "Motor Vehicle Manufacturing": "Car making",
  "Motor Vehicle Parts Manufacturing": "Car parts",
  "Metalworking Machinery Manufacturing": "Metalworking machinery",
  "Other Residential Care Facilities": "Residential care",
  "Coating, Engraving, Heat Treating, and Allied Activities": "Metal coating and treating",
  "Traveler Accommodation": "Hotels and casinos",
  "Taxi and Limousine Service": "Taxis and limousines",
  "Other Support Services": "Other support services",
  "Performing Arts Companies": "Performing arts",
  "Promoters of Performing Arts, Sports, and Similar Events": "Event promoters",
  "Scheduled Air Transportation": "Airlines",
  "Warehousing and Storage": "Warehousing",
  "Management of Companies and Enterprises": "Company headquarters",
};
const short = (name) => SHORT[name] ?? name.replace(/ Manufacturing$/, "").replace(/ Services$/, " services");

async function table(name) {
  fs.mkdirSync(CACHE, { recursive: true });
  const at = path.join(CACHE, `${name.replace("/", "_")}.parquet`);
  if (REFRESH || !fs.existsSync(at)) {
    const res = await fetch(`${BASE}/${name}.parquet`);
    if (!res.ok) throw new Error(`${res.status} ${BASE}/${name}.parquet`);
    fs.writeFileSync(at, Buffer.from(await res.arrayBuffer()));
  }
  return at;
}
/** rows of a query, through the duckdb CLI */
const query = (sql) => {
  const out = execFileSync("duckdb", ["-json", "-c", sql], { maxBuffer: 256 << 20 }).toString().trim();
  return out ? JSON.parse(out) : [];
};
const one = (sql) => query(sql)[0];

const [fCityDir, fCityPanel, fPlaceDir, fPlacePanel, fNational, fAttrs, fComplexity] = await Promise.all(
  ["city_directory", "city_panel", "place_directory", "place_panel", "national_industry_employment", "industry_attributes", "city_complexity"].map(table),
);
const natTotal = one(`SELECT sum(employment) v FROM '${fNational}' WHERE year=${YEAR}`).v;
const ranked = one(`SELECT count(*) n FROM '${fComplexity}' WHERE year=${YEAR} AND eci_rank IS NOT NULL`).n;

const cities = [];
for (const id of METROS) {
  const fInd = await table(`msa_industry_employment/${id}`);
  const dir = one(`SELECT city_name, city_long_name FROM '${fCityDir}' WHERE city_id='${id}'`);
  const metroPop = one(`SELECT population v, year FROM '${fCityPanel}' WHERE city_id='${id}' AND population IS NOT NULL ORDER BY year DESC LIMIT 1`);
  /* the city: the metro's largest place in the panel's latest year */
  const place = one(
    `WITH p AS (SELECT place_id, population, year, row_number() OVER (PARTITION BY place_id ORDER BY year DESC) k FROM '${fPlacePanel}' WHERE population IS NOT NULL)
     SELECT d.place_id, d.place_name, p.population, p.year FROM '${fPlaceDir}' d JOIN p ON p.place_id=d.place_id AND p.k=1 WHERE d.msa_id='${id}' ORDER BY p.population DESC LIMIT 1`,
  );
  const places = one(`SELECT count(*) n FROM '${fPlaceDir}' WHERE msa_id='${id}'`).n;
  const cx = one(`SELECT eci_rank FROM '${fComplexity}' WHERE city_id='${id}' AND year=${YEAR}`);
  const ind = query(
    `SELECT m.naics4, a.industry, m.employment jobs, a.pci, a.tradability trad, n.employment nat
     FROM '${fInd}' m LEFT JOIN '${fAttrs}' a ON a.naics4=m.naics4 LEFT JOIN '${fNational}' n ON n.naics4=m.naics4 AND n.year=${YEAR}
     WHERE m.year=${YEAR} AND m.employment > 0`,
  );
  const total = ind.reduce((a, r) => a + r.jobs, 0);
  for (const r of ind) r.rca = r.nat ? r.jobs / total / (r.nat / natTotal) : null;
  const sizeable = ind.filter((r) => r.industry && r.rca != null && r.jobs / total >= SIZEABLE);
  const row = (r) => ({ name: short(r.industry), jobs: Math.round(r.jobs), rca: +r.rca.toFixed(2) });
  const tierOf = (r) => (r.trad == null ? null : r.trad >= TRADED ? 0 : r.trad < LOCAL ? 2 : 1);
  const tiers = [0, 1, 2].map((t) => {
    const rows = ind.filter((r) => tierOf(r) === t).sort((a, b) => b.jobs - a.jobs);
    return { jobs: Math.round(rows.reduce((a, r) => a + r.jobs, 0)), largest: short(rows[0].industry) };
  });
  cities.push({
    id,
    name: dir.city_name,
    long: dir.city_long_name,
    city: place.place_name,
    cityPop: Math.round(place.population),
    metroPop: Math.round(metroPop.v),
    popYear: metroPop.year,
    places,
    totalJobs: Math.round(total),
    /* the most specialized of its sizeable industries */
    special: [...sizeable].sort((a, b) => b.rca - a.rca).slice(0, 6).map(row),
    /* its three largest, whatever their specialization */
    largest: [...sizeable].sort((a, b) => b.jobs - a.jobs).slice(0, 3).map(row),
    tiers,
    rank: cx.eci_rank,
    /* the share of its jobs in industries more complex than the middle one (pci above 0) */
    aboveShare: +(ind.filter((r) => r.pci != null && r.pci > 0).reduce((a, r) => a + r.jobs, 0) / total).toFixed(3),
    /* the named industries' specialization here, in COMPARE's order (0 where the metro has none of it) */
    compare: COMPARE.map((code) => +(ind.find((r) => r.naics4 === code)?.rca ?? 0).toFixed(2)),
  });
}
const compared = COMPARE.map((code) => short(one(`SELECT industry FROM '${fAttrs}' WHERE naics4='${code}'`).industry));

const unshortened = [...new Set([...cities.flatMap((c) => [...c.special, ...c.largest].map((r) => r.name).concat(c.tiers.map((t) => t.largest))), ...compared].filter((n) => n.length > 28))];
const lines = [
  "/* The cities of the glossary's \"Pick A City\" graphics (2026-12-10, the user's calls: \"make another variant that",
  "   allows the user to select a city to explore a certain concept (within limited, reasonable scope) for relevant",
  "   terms\", then \"limit to a small list of example cities\"). A SNAPSHOT, copied, not read live: main's page",
  "   carries Boston's figures only, so the other cities' come from the files the reference tool's own pages fetch",
  "   (cities.taimur.sh/data/usa), and Boston's with them so every city is worked the same way.",
  "",
  "   GENERATED by scripts/build-glossary-cities.mjs, which says what each number is and how it is worked out: run it",
  "   again to refresh, do not edit by hand. Industries are NAICS 4-digit groups (part one's are 6-digit), a group's",
  "   tier is read off its tradability by part one's cut-offs, and the complexity rank is this source's (part one",
  "   states Boston Metro's from another build: 8th of 382).",
  "",
  "   Which metros are in the menu is this branch's choice: Boston, and three metros known for one thing each. */",
  "",
  'export const CITY_SOURCE = "cities.taimur.sh";',
  `export const INDUSTRY_YEAR = ${YEAR};`,
  "/** how many US metros the complexity rank is out of */",
  `export const METROS_RANKED = ${ranked};`,
  "/** the industries whose specialization every city carries in `compare`, in that order */",
  `export const COMPARED = ${JSON.stringify(compared)};`,
  "",
  "export interface CityIndustry {",
  "  name: string;",
  "  jobs: number;",
  "  /** its share of the metro's jobs over its share of the nation's */",
  "  rca: number;",
  "}",
  "export interface CityData {",
  "  /** the metro's Census id, its short name and its long one */",
  "  id: string;",
  "  name: string;",
  "  long: string;",
  "  /** the metro's largest place, taken as the city, and the people in each */",
  "  city: string;",
  "  cityPop: number;",
  "  metroPop: number;",
  "  popYear: number;",
  "  /** how many places the metro has */",
  "  places: number;",
  "  /** the metro's jobs across every industry */",
  "  totalJobs: number;",
  "  /** the most specialized of its sizeable industries, and its three largest */",
  "  special: CityIndustry[];",
  "  largest: CityIndustry[];",
  "  /** traded, partly traded, local: the jobs in each tier and its largest industry */",
  "  tiers: { jobs: number; largest: string }[];",
  "  /** its complexity rank among METROS_RANKED metros, 1 the most complex */",
  "  rank: number;",
  "  /** the share of its jobs in industries of above-middle complexity */",
  "  aboveShare: number;",
  "  /** the specialization here of each industry in COMPARED */",
  "  compare: number[];",
  "}",
  "",
  "export const CITIES: CityData[] = [",
  ...cities.map((c) => "  " + JSON.stringify(c).replace(/"([a-zA-Z]+)":/g, "$1: ").replace(/,(?=[a-zA-Z]+: )/g, ", ") + ","),
  "];",
  "",
];
fs.writeFileSync(OUT, lines.join("\n"));
console.log(`wrote ${path.relative(ROOT, OUT)}: ${cities.length} metros`);
for (const c of cities) console.log(`  ${c.name}: ${c.city} ${c.cityPop} of ${c.metroPop}; rank ${c.rank}/${ranked}; tiers ${c.tiers.map((t) => (t.jobs / c.totalJobs).toFixed(2)).join(" ")}; top ${c.special.slice(0, 3).map((r) => `${r.name} ${r.rca}`).join(", ")}; compare ${c.compare.join(" ")}`);
console.log(`  compared: ${compared.join(", ")}`);
if (unshortened.length) console.log("  long names, to shorten in SHORT:", unshortened.join(" | "));
console.log("  part one states: Boston Metro's complexity 8th of 382; its tiers 23% traded, 28% partly, 49% local (6-digit industries)");
