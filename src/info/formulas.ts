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
     Since 2026-12-16 they are written for this tool's context (the
     user's call): metro m and industry i in place of the Atlas's country
     c and product p, jobs E in place of exports X. The equations are
     otherwise the Atlas's.
   - Specialization and Peer metros: this tool's own ratio as its entries
     state it (How It's Measured), put in symbols. It is RCA read the
     other way round.
   - Feasibility: the Atlas glossary defines Distance, not feasibility.
     The reference tool's "relatedness density" (the share of an
     industry's neighbours that a metro already has) is 1 less that
     distance; that reading is NOT confirmed by the team, and the entry
     says so.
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

const m = mi("m");
const i = mi("i");
/** "mi" at a symbol's foot: metro m, industry i */
const mi_ = row(m, i);
/** jobs: E with what is counted at its foot */
const E = (s: string) => sub(mi("E"), s);
const M = (a: string, b: string) => sub(mi("M"), row(a, b));
const RCA = sub(word("RCA"), mi_);
const k0 = (a: string) => sub(mi("k"), row(a, mo(","), mn("0")));
const phi = sub(mi("φ"), row(i, mo(","), prime("i")));
/** the Atlas's distance, written for industry i and what metro m already does */
const distance = row(
  sub(mi("d"), mi_),
  mo("="),
  frac(row(sum(prime("i")), paren(mn("1"), mo("−"), M(m, prime("i"))), phi), row(sum(prime("i")), phi)),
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

/* how the Atlas's equations are written here: metros and industries in place of its countries and products, jobs
   in place of exports (the user's call, 2026-12-16: "express RCA in terms of city and industry, and revise any
   other terms" taken from the Atlas without being adapted) */
const AS_HERE = "written for metros and industries, with jobs in place of exports";

export const FORMULAS: Record<string, TermFormula> = {
  rca: {
    lines: [{ math: row(RCA, mo("="), frac(row(E(mi_), mo("/"), sum(m), E(mi_)), row(sum(i), E(mi_), mo("/"), sum(m), sum(i), E(mi_)))) }],
    where: [
      [E(mi_), "[placeholder: jobs in industry i in metro m]"],
      [row(sum(m), mo(","), sum(i)), "[placeholder: sums over every metro, and over every industry]"],
    ],
    note: "[placeholder: The top is the metro’s share of the country’s jobs in the industry; the bottom is its share of all the country’s jobs, its fair share. It is the same number as Specialization, read the other way round. Above 1, the metro has more than its fair share of the industry.]",
    source: `[placeholder: ${ATLAS} (Revealed Comparative Advantage), after Balassa, ${AS_HERE}.]`,
  },
  specialization: {
    lines: [{ math: row(sub(mi("S"), mi_), mo("="), frac(row(E(mi_), mo("/"), E(m)), row(E(i), mo("/"), mi("E")))) }],
    where: [
      [E(mi_), "[placeholder: jobs in industry i in metro m]"],
      [E(m), "[placeholder: all jobs in metro m]"],
      [row(E(i), mo(","), mi("E")), "[placeholder: jobs in industry i, and all jobs, in the nation]"],
    ],
    note: "[placeholder: The RCA ratio, read the other way round. At 1 the metro does as much of the industry as the country does.]",
    source: "[placeholder: RCA as the Atlas of Economic Complexity defines it, applied to jobs.]",
  },
  peers: {
    lines: [{ math: row(frac(row(E(mi_), mo("/"), E(m)), row(E(row(mi("P"), i)), mo("/"), E(mi("P"))))) }],
    where: [
      [row(E(mi_), mo(","), E(m)), "[placeholder: jobs in industry i, and all jobs, in metro m]"],
      [row(E(row(mi("P"), i)), mo(","), E(mi("P"))), "[placeholder: the same in the metro’s peers, taken together]"],
    ],
    note: "[placeholder: The specialization ratio with the peers as the yardstick in place of the nation.]",
    source: "[placeholder: This tool’s own measure, in symbols.]",
  },
  complexity: {
    lines: [
      { says: "[placeholder: How strongly metro m is present in industry i:]", math: row(M(m, i), mo("="), frac(RCA, row(mn("1"), mo("+"), RCA))) },
      {
        says: "[placeholder: A metro’s diversity and an industry’s ubiquity:]",
        math: row(k0(m), mo("="), sum(i), M(m, i), `<mspace width="2em"/>`, k0(i), mo("="), sum(m), M(m, i)),
      },
      {
        says: "[placeholder: Metros, linked through the industries they share:]",
        math: row(
          `<msubsup>${tilde(mi("M"))}${row(m, mo(","), prime("m"))}${mi("M")}</msubsup>`,
          mo("≡"),
          sum(i),
          frac(row(M(m, i), M(prime("m"), i)), row(k0(m), k0(i))),
        ),
      },
      {
        says: `[placeholder: The Economic Complexity Index is the eigenvector of ${inline(`<msup>${tilde(mi("M"))}${mi("M")}</msup>`)} with the second-largest eigenvalue. The Product Complexity Index is the same for industries, from:]`,
        math: row(
          `<msubsup>${tilde(mi("M"))}${row(i, mo(","), prime("i"))}${mi("I")}</msubsup>`,
          mo("≡"),
          sum(m),
          frac(row(M(m, i), M(m, prime("i"))), row(k0(m), k0(i))),
        ),
      },
    ],
    note: "[placeholder: Computed among US metros, on jobs by industry.]",
    source: `[placeholder: ${ATLAS} (Economic Complexity Index, Product Complexity Index), ${AS_HERE}.]`,
  },
  coi: {
    lines: [
      {
        math: row(sub(word("COI"), m), mo("="), sum(i), paren(mn("1"), mo("−"), sub(mi("d"), mi_)), paren(mn("1"), mo("−"), M(m, i)), sub(word("PCI"), i)),
      },
      { says: "[placeholder: The distance of industry i from what metro m already does, from 0 to 1:]", math: distance },
    ],
    where: [
      [phi, "[placeholder: the proximity of industries i and i′: how likely a metro strong in one is also strong in the other]"],
      [M(m, i), "[placeholder: how strongly metro m is present in industry i (see Complexity); 1 − M keeps the sum to the industries it does not yet have]"],
      [sub(word("PCI"), i), "[placeholder: the complexity of industry i]"],
    ],
    source: `[placeholder: ${ATLAS} (Complexity Outlook Index, Distance), ${AS_HERE}.]`,
  },
  feasibility: {
    lines: [
      { says: "[placeholder: The Atlas measures the same idea turned round, as a distance from 0 (all of it in place) to 1:]", math: distance },
      { says: "[placeholder: Feasibility is then the share that is in place:]", math: row(mn("1"), mo("−"), sub(mi("d"), mi_), mo("="), frac(row(sum(prime("i")), M(m, prime("i")), phi), row(sum(prime("i")), phi))) },
    ],
    where: [
      [phi, "[placeholder: the proximity of industries i and i′: how likely a metro strong in one is also strong in the other]"],
      [M(m, prime("i")), "[placeholder: how strongly metro m is present in industry i′]"],
    ],
    unsure: "[to confirm: feasibility taken as 1 less the Atlas’s distance, the reference tool’s “relatedness density”]",
    source: `[placeholder: ${ATLAS} (Distance), ${AS_HERE}.]`,
  },
};
