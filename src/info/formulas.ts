/* The equations behind the glossary's terms (2026-12-10, the user's call:
   "in how it's measured field, for relevant terms, add formulas/equations
   (as described by growth lab research/defined in the atlas glossary). put
   under a toggle so this more advanced material isn't shown by default").

   Where they are from:
   - RCA, Complexity (the two complexity indices) and the Complexity
     Outlook Index: the Atlas of Economic Complexity's own glossary, its
     "technical breakout" under each term, equation for equation (read
     from the Atlas app's source, src/pages/glossary/Content.tsx, on
     2026-12-10). Note the Atlas's presence index: since 2026 it is
     RCA / (1 + RCA), in place of the earlier 1 where RCA is at least 1.
   - Specialization and Peer metros: this tool's own ratio as its entries
     state it (How It's Measured), put in symbols. It is RCA taken on jobs.
   - Feasibility: the Atlas glossary defines Distance, not feasibility.
     The reference tool's "relatedness density" (the share of an
     industry's neighbours that a metro already has) is 1 less that
     distance, and the glossary's data chart draws it so; that reading is
     NOT confirmed by the team, and the entry says so.
   Tradability, the metro area and the closest peers have no equation
   here: none is given in those sources.

   They are written in MathML, which every current browser draws without a
   library; the page sets each string inside a <math> element. */

const mi = (s: string) => `<mi>${s}</mi>`;
/** a name that is a word, upright: RCA, PCI */
const word = (s: string) => `<mtext>${s}</mtext>`;
const mn = (s: string) => `<mn>${s}</mn>`;
const mo = (s: string) => `<mo>${s}</mo>`;
const row = (...xs: string[]) => `<mrow>${xs.join("")}</mrow>`;
const sub = (a: string, b: string) => `<msub>${a}${b}</msub>`;
const frac = (a: string, b: string) => `<mfrac>${a}${b}</mfrac>`;
/** p′ */
const prime = (s: string) => `<msup>${mi(s)}<mo>′</mo></msup>`;
/** a sum over one index, the index at the sign's foot as the Atlas sets it */
const sum = (over: string) => `<msub><mo>∑</mo>${over}</msub>`;
const paren = (...xs: string[]) => row(mo("("), ...xs, mo(")"));
const tilde = (s: string) => `<mover accent="true">${s}<mo>~</mo></mover>`;

const c = mi("c");
const p = mi("p");
const m = mi("m");
const i = mi("i");
const cp = row(c, p);
const X = sub(mi("X"), cp);
const M = (a: string, b: string) => sub(mi("M"), row(a, b));
const RCA = sub(word("RCA"), cp);
const k0 = (a: string) => sub(mi("k"), row(a, mo(","), mn("0")));
const E = (s: string) => sub(mi("E"), s);
const phi = sub(mi("Φ"), row(p, mo(","), prime("p")));
/** the Atlas's distance of product p from what country c makes */
const distance = row(
  sub(mi("d"), cp),
  mo("="),
  frac(row(sum(prime("p")), paren(mn("1"), mo("−"), M(c, prime("p"))), phi), row(sum(prime("p")), phi)),
);

export interface FormulaLine {
  /** a few words over the equation: what it gives (may carry inline MathML) */
  says?: string;
  /** the equation: the inside of a <math> element */
  math?: string;
}
export interface TermFormula {
  lines: FormulaLine[];
  /** the symbols, each as the inside of a <math> element, and what it stands for */
  where?: [string, string][];
  /** how it carries over to this tool, or how to read it */
  note?: string;
  /** what is not settled: shown in the page's placeholder style */
  unsure?: string;
  source: string;
}

const ATLAS = "Atlas of Economic Complexity, glossary";
const inline = (s: string) => `<math>${s}</math>`;

export const FORMULAS: Record<string, TermFormula> = {
  rca: {
    lines: [{ math: row(RCA, mo("="), frac(row(X, mo("/"), sum(c), X), row(sum(p), X, mo("/"), sum(c), sum(p), X))) }],
    where: [
      [X, "exports of product p by country c"],
      [row(sum(c), mo(","), sum(p)), "sums over every country, and over every product"],
    ],
    note: "The top is the country’s share of world exports of the product; the bottom is its share of all world exports. It is the same number as the ratio in words above, taken the other way round. Above 1, the country exports more than its fair share.",
    source: `${ATLAS} (Revealed Comparative Advantage), after Balassa.`,
  },
  specialization: {
    lines: [{ math: row(sub(mi("S"), row(m, i)), mo("="), frac(row(E(row(m, i)), mo("/"), E(m)), row(E(i), mo("/"), mi("E")))) }],
    where: [
      [E(row(m, i)), "jobs in industry i in metro m"],
      [E(m), "all jobs in metro m"],
      [row(E(i), mo(","), mi("E")), "jobs in industry i, and all jobs, in the nation"],
    ],
    note: "The RCA ratio, taken on jobs instead of exports. At 1 the metro does as much of the industry as the country does.",
    source: "RCA as the Atlas of Economic Complexity defines it, applied to jobs.",
  },
  peers: {
    lines: [{ math: row(frac(row(E(row(m, i)), mo("/"), E(m)), row(E(row(mi("P"), i)), mo("/"), E(mi("P"))))) }],
    where: [
      [row(E(row(m, i)), mo(","), E(m)), "jobs in industry i, and all jobs, in metro m"],
      [row(E(row(mi("P"), i)), mo(","), E(mi("P"))), "the same in the metro’s peers, taken together"],
    ],
    note: "The specialization ratio with the peers as the yardstick in place of the nation.",
    source: "This tool’s own measure, in symbols.",
  },
  complexity: {
    lines: [
      { says: "How strongly country c is present in product p:", math: row(M(c, p), mo("="), frac(RCA, row(mn("1"), mo("+"), RCA))) },
      {
        says: "A country’s diversity and a product’s ubiquity:",
        math: row(k0(c), mo("="), sum(p), M(c, p), `<mspace width="2em"/>`, k0(p), mo("="), sum(c), M(c, p)),
      },
      {
        says: "Countries, linked through the products they share:",
        math: row(
          `<msubsup>${tilde(mi("M"))}${row(c, mo(","), prime("c"))}${mi("C")}</msubsup>`,
          mo("≡"),
          sum(p),
          frac(row(M(c, p), M(prime("c"), p)), row(k0(c), k0(p))),
        ),
      },
      {
        says: `The Economic Complexity Index is the eigenvector of ${inline(`<msup>${tilde(mi("M"))}${mi("C")}</msup>`)} with the second-largest eigenvalue. The Product Complexity Index is the same for products, from:`,
        math: row(
          `<msubsup>${tilde(mi("M"))}${row(p, mo(","), prime("p"))}${mi("P")}</msubsup>`,
          mo("≡"),
          sum(c),
          frac(row(M(c, p), M(c, prime("p"))), row(k0(c), k0(p))),
        ),
      },
    ],
    note: "In this tool metros take the place of countries, industries of products and jobs of exports, all within the US.",
    source: `${ATLAS} (Economic Complexity Index, Product Complexity Index).`,
  },
  coi: {
    lines: [
      {
        math: row(sub(word("COI"), c), mo("="), sum(p), paren(mn("1"), mo("−"), sub(mi("d"), cp)), paren(mn("1"), mo("−"), M(c, p)), sub(word("PCI"), p)),
      },
      { says: "The distance of product p from what country c already makes, from 0 to 1:", math: distance },
    ],
    where: [
      [phi, "the proximity of products p and p′: how likely a country that exports one also exports the other"],
      [M(c, p), "how strongly country c is present in product p (see Complexity); 1 − M keeps the sum to what it does not yet make"],
      [sub(word("PCI"), p), "the Product Complexity Index of product p"],
    ],
    note: "For a metro, the same sum is taken over the industries it does not yet have.",
    source: `${ATLAS} (Complexity Outlook Index, Distance).`,
  },
  feasibility: {
    lines: [
      { says: "The Atlas measures the same idea turned round, as a distance from 0 (all of it in place) to 1:", math: distance },
      { says: "Feasibility is then the share that is in place:", math: row(mn("1"), mo("−"), sub(mi("d"), cp), mo("="), frac(row(sum(prime("p")), M(c, prime("p")), phi), row(sum(prime("p")), phi))) },
    ],
    where: [
      [phi, "the proximity of products p and p′: how likely a country that exports one also exports the other"],
      [M(c, prime("p")), "how strongly country c is present in product p′"],
    ],
    unsure: "[to confirm: feasibility taken as 1 less the Atlas’s distance, the reference tool’s “relatedness density”]",
    source: `${ATLAS} (Distance).`,
  },
};
