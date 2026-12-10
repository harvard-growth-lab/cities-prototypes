#!/usr/bin/env node
/* Pull what the glossary's "Data Charts" graphics draw and write
   src/info/figures/chartData.ts.

   usage:  node scripts/build-glossary-charts.mjs [--cache <dir>] [--refresh]

   WHY. One set of the glossary's graphics draws each term from data instead
   of from an illustration (the user's call, 2026-12-10: "make another
   variant that tries to make use of graphics that are less abstract and
   more data driven (etc charts)"). Two of its charts read what main's page
   has loaded (src/info/figures/data.ts); the rest need figures the page does
   not carry, and this is that pull.

   WHAT IT READS, and what it writes from each:

   - The reference tool's own files (https://cities.taimur.sh/data/usa):
     · every US metro's largest place, as a share of the metro's people
       (place and metro directories and panels);
     · the nation's jobs by how tradable their industry is, in twenty steps,
       and by tier (industry attributes, national jobs by industry, 2024);
     · every sizeable industry's complexity and its jobs nationally.
   - The Atlas of Economic Complexity's public API
     (https://atlas.hks.harvard.edu/api/graphql), latest year with data:
     · every country's Economic Complexity Index and Complexity Outlook
       Index;
     · for a small list of example countries (EXAMPLES), its products
       (HS 1992, 4-digit) counted by revealed comparative advantage, and,
       for the products it does not yet export competitively, each one's
       feasibility (1 less the Atlas's distance) and complexity.

   Nothing is made up. Which countries are the examples is this branch's
   choice. NEEDS the `duckdb` CLI on the PATH to read parquet. */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "src/info/figures/chartData.ts");
const argv = process.argv.slice(2);
const opt = (name, fallback) => (argv.indexOf(name) >= 0 && argv[argv.indexOf(name) + 1] ? argv[argv.indexOf(name) + 1] : fallback);
const CACHE = opt("--cache", path.join(os.tmpdir(), "glossary-cities"));
const REFRESH = argv.includes("--refresh");
const BASE = "https://cities.taimur.sh/data/usa";
const ATLAS = "https://atlas.hks.harvard.edu/api/graphql";

const YEAR = 2024;
/** an industry needs this many jobs nationally to be drawn */
const MIN_INDUSTRY = 20000;
const TRADED = 0.8;
const LOCAL = 0.2;
/** the example countries, by ISO code: an exporter of many things, one of a few, and one moving between */
const EXAMPLES = ["DEU", "VNM", "CHL"];
/** a product needs this much export value to be named as a country's most advantaged */
const MIN_EXPORT = 100e6;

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
const query = (sql) => {
  const out = execFileSync("duckdb", ["-json", "-c", sql], { maxBuffer: 256 << 20 }).toString().trim();
  return out ? JSON.parse(out) : [];
};
const one = (sql) => query(sql)[0];
/** one question to the Atlas's API, kept in the cache folder under a name */
async function atlas(name, q) {
  const at = path.join(CACHE, `atlas-${name}.json`);
  if (REFRESH || !fs.existsSync(at)) {
    const res = await fetch(ATLAS, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: q }) });
    if (!res.ok) throw new Error(`${res.status} ${ATLAS}`);
    const body = await res.json();
    if (body.errors) throw new Error(`${name}: ${JSON.stringify(body.errors).slice(0, 300)}`);
    fs.writeFileSync(at, JSON.stringify(body.data));
  }
  return JSON.parse(fs.readFileSync(at, "utf8"));
}
const tidy = (name) => name;
const r2 = (v) => +v.toFixed(2);

/* ---------------- the reference tool's files ---------------- */

const [fCityPanel, fPlaceDir, fPlacePanel, fNational, fAttrs] = await Promise.all(["city_panel", "place_directory", "place_panel", "national_industry_employment", "industry_attributes"].map(table));

const metroShares = query(
  `WITH p AS (SELECT place_id, population, row_number() OVER (PARTITION BY place_id ORDER BY year DESC) k FROM '${fPlacePanel}' WHERE population IS NOT NULL),
        lead AS (SELECT d.msa_id, d.place_name, p.population, row_number() OVER (PARTITION BY d.msa_id ORDER BY p.population DESC) r FROM '${fPlaceDir}' d JOIN p ON p.place_id=d.place_id AND p.k=1 WHERE d.msa_id IS NOT NULL),
        m AS (SELECT city_id, city_name, population, row_number() OVER (PARTITION BY city_id ORDER BY year DESC) k FROM '${fCityPanel}' WHERE population IS NOT NULL)
   SELECT m.city_name metro, lead.place_name city, lead.population / m.population frac FROM lead JOIN m ON m.city_id=lead.msa_id AND m.k=1 WHERE lead.r=1 AND lead.population <= m.population ORDER BY frac`,
);

const natTotal = one(`SELECT sum(n.employment) v FROM '${fNational}' n JOIN '${fAttrs}' a ON a.naics4=n.naics4 WHERE n.year=${YEAR} AND a.tradability IS NOT NULL`).v;
const tradBins = Array(20).fill(0);
for (const r of query(`SELECT cast(floor(least(a.tradability, 0.9999) * 20) AS INTEGER) b, sum(n.employment) jobs FROM '${fNational}' n JOIN '${fAttrs}' a ON a.naics4=n.naics4 WHERE n.year=${YEAR} AND a.tradability IS NOT NULL GROUP BY 1`)) tradBins[r.b] = +(r.jobs / natTotal).toFixed(4);
const tiers = [`a.tradability >= ${TRADED}`, `a.tradability >= ${LOCAL} AND a.tradability < ${TRADED}`, `a.tradability < ${LOCAL}`].map((where) => {
  const rows = query(`SELECT a.industry, n.employment jobs FROM '${fNational}' n JOIN '${fAttrs}' a ON a.naics4=n.naics4 WHERE n.year=${YEAR} AND ${where} ORDER BY jobs DESC`);
  return { share: +(rows.reduce((a, r) => a + r.jobs, 0) / natTotal).toFixed(3), largest: rows.slice(0, 2).map((r) => tidy(r.industry)) };
});

const industries = query(`SELECT a.industry, a.pci, n.employment jobs FROM '${fAttrs}' a JOIN '${fNational}' n ON n.naics4=a.naics4 AND n.year=${YEAR} WHERE a.pci IS NOT NULL AND n.employment >= ${MIN_INDUSTRY} ORDER BY a.pci`);

/* ---------------- the Atlas ---------------- */

const avail = (await atlas("availability", "{ dataAvailability { productClassification yearMax } }")).dataAvailability.find((d) => d.productClassification === "HS92");
let atlasYear = avail.yearMax;
let countryYear = (await atlas(`countries-${atlasYear}`, `{ countryYear(yearMin: ${atlasYear}, yearMax: ${atlasYear}) { countryId eci coi population } }`)).countryYear;
if (countryYear.filter((c) => c.eci != null && c.coi != null).length < 100) {
  atlasYear -= 1;
  countryYear = (await atlas(`countries-${atlasYear}`, `{ countryYear(yearMin: ${atlasYear}, yearMax: ${atlasYear}) { countryId eci coi population } }`)).countryYear;
}
const places = (await atlas("locations", "{ locationCountry { countryId iso3Code nameShortEn } }")).locationCountry;
const placeOf = new Map(places.map((p) => [p.countryId, p]));
const products = (await atlas("products", "{ productHs92(productLevel: 4) { productId nameShortEn } }")).productHs92;
const productName = new Map(products.map((p) => [p.productId, p.nameShortEn]));
/* the countries the indices cover: every one with both, and at least a million people */
const countries = countryYear
  .filter((c) => c.eci != null && c.coi != null && placeOf.has(c.countryId) && (c.population ?? 0) >= 1e6)
  .map((c) => [placeOf.get(c.countryId).nameShortEn.replace("United States of America", "United States"), r2(c.eci), r2(c.coi)])
  .sort((a, b) => b[2] - a[2]);

/* RCA runs from a sixty-fourth of a fair share to sixty-four times it, in twelve doublings */
const LOW = -6;
const examples = [];
for (const iso of EXAMPLES) {
  const place = places.find((p) => p.iso3Code === iso);
  const id = +place.countryId.replace("country-", "");
  const rows = (await atlas(`products-${iso}-${atlasYear}`, `{ countryProductYear(countryId: ${id}, productLevel: 4, productClass: HS92, yearMin: ${atlasYear}, yearMax: ${atlasYear}) { productId exportRca distance normalizedPci exportValue } }`)).countryProductYear;
  const sold = rows.filter((r) => r.exportValue > 0 && r.exportRca > 0);
  const bins = Array(12).fill(0);
  for (const r of sold) bins[Math.max(0, Math.min(11, Math.floor(Math.log2(r.exportRca)) - LOW))]++;
  const open = rows.filter((r) => r.exportRca < 1 && r.distance != null && r.normalizedPci != null);
  examples.push({
    name: place.nameShortEn,
    products: rows.length,
    sold: sold.length,
    above: sold.filter((r) => r.exportRca >= 1).length,
    bins,
    top: sold.filter((r) => r.exportValue >= MIN_EXPORT).sort((a, b) => b.exportRca - a.exportRca).slice(0, 3).map((r) => productName.get(r.productId) ?? r.productId),
    nearest: [...open].sort((a, b) => a.distance - b.distance).slice(0, 3).map((r) => productName.get(r.productId) ?? r.productId),
    /* feasibility then complexity, product after product */
    open: open.flatMap((r) => [+(1 - r.distance).toFixed(3), r2(r.normalizedPci)]),
  });
}

/* ---------------- write ---------------- */

const lines = [
  "/* What the glossary's \"Data Charts\" graphics draw (2026-12-10, the user's call: \"make another variant that tries",
  "   to make use of graphics that are less abstract and more data driven (etc charts)\"). A SNAPSHOT, copied, not",
  "   read live, from the reference tool's own files (cities.taimur.sh/data/usa) and the Atlas of Economic",
  "   Complexity's public API.",
  "",
  "   GENERATED by scripts/build-glossary-charts.mjs, which says what each number is and how it is worked out: run",
  "   it again to refresh, do not edit by hand. */",
  "",
  'export const CITIES_SOURCE = "cities.taimur.sh";',
  `export const ATLAS_SOURCE = "Atlas of Economic Complexity, ${atlasYear}";`,
  "",
  "/** every US metro: its name, its largest place, and the share of the metro's people who live in that place; smallest share first */",
  "export const METRO_SHARES: [string, string, number][] = [",
  ...chunks(metroShares.map((m) => `[${JSON.stringify(m.metro)}, ${JSON.stringify(m.city)}, ${m.frac.toFixed(3)}]`), 4),
  "];",
  "",
  `/** the nation's jobs (${YEAR}) by how tradable their industry is: the share in each of twenty steps from 0 to 1, and in each tier with its two largest industries */`,
  `export const TRADABILITY = { cuts: [${LOCAL}, ${TRADED}], bins: ${JSON.stringify(tradBins)}, tiers: ${JSON.stringify(tiers)} };`,
  "",
  `/** every industry group with at least ${MIN_INDUSTRY.toLocaleString("en-US")} jobs nationally (${YEAR}): its name, its complexity (0 is the middle industry) and its jobs; least complex first */`,
  "export const INDUSTRIES: [string, number, number][] = [",
  ...chunks(industries.map((r) => `[${JSON.stringify(tidy(r.industry))}, ${r2(r.pci)}, ${Math.round(r.jobs)}]`), 3),
  "];",
  "",
  "/** every country of a million people or more that the Atlas scores: its name, its Economic Complexity Index and its Complexity Outlook Index; highest outlook first */",
  "export const COUNTRIES: [string, number, number][] = [",
  ...chunks(countries.map((c) => JSON.stringify(c)), 5),
  "];",
  "",
  "export interface ExampleCountry {",
  "  name: string;",
  "  /** the products the Atlas tracks, the ones the country exports at all, and the ones it exports at RCA 1 or more */",
  "  products: number;",
  "  sold: number;",
  "  above: number;",
  "  /** its exported products counted by RCA, in twelve doublings from a sixty-fourth of a fair share to sixty-four times it */",
  "  bins: number[];",
  "  /** the three it has most advantage in, among those it sells in quantity */",
  "  top: string[];",
  "  /** the three most feasible of the ones it does not yet export competitively */",
  "  nearest: string[];",
  "  /** those products, one after another: feasibility (0 to 1), then complexity (0 is the middle product) */",
  "  open: number[];",
  "}",
  "export const EXAMPLES: ExampleCountry[] = [",
  ...examples.map((e) => "  " + JSON.stringify(e).replace(/"([a-zA-Z]+)":/g, "$1: ") + ","),
  "];",
  "",
];
function chunks(cells, per) {
  const out = [];
  for (let i = 0; i < cells.length; i += per) out.push("  " + cells.slice(i, i + per).join(", ") + ",");
  return out;
}
fs.writeFileSync(OUT, lines.join("\n"));
console.log(`wrote ${path.relative(ROOT, OUT)} (${Math.round(fs.statSync(OUT).size / 1024)} KB)`);
console.log(`  metros ${metroShares.length}; industries ${industries.length}`);
console.log(`  jobs by tier: ${tiers.map((t) => `${t.share} (${t.largest.join(", ")})`).join("; ")}`);
console.log(`  Atlas ${atlasYear}: ${countries.length} countries; highest outlook ${countries.slice(0, 3).map((c) => c[0]).join(", ")}`);
for (const e of examples) console.log(`  ${e.name}: ${e.sold} products sold, ${e.above} at RCA 1 or more; top ${e.top.join(", ")}; nearest ${e.nearest.join(", ")}; ${e.open.length / 2} not yet competitive`);
