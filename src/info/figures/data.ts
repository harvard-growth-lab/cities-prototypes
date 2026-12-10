/* What two kinds of the glossary's graphics read from main's page: every US
   metro and every US city (admin) with its size, pay and home value, for
   the peers graphics of "Pick A City" (./city.tsx) and the scatters of
   "Data Charts" (./charts.tsx). Nothing is copied here: a reader takes what
   main's page has already loaded onto window (the data scripts
   src/legacy/index.ts imports), so a re-port brings new numbers along, and
   returns null where the data is missing.

   The illustrations read nothing: see ./index.ts. */

type Row = (string | number | null)[];
interface Table {
  year: number;
  cols: string[];
  rows: Row[];
}
/* the 2014 tables are keyed by id, each row `cols` in order */
interface Keyed {
  year: number;
  cols: string[];
  rows: Record<string, (number | null)[]>;
}
interface Globals {
  WHO_METRO_SCATTER_2024?: Table & { here: string; peers: string[] };
  WHO_METRO_SCATTER_2014?: Keyed;
  WHO_SCATTER_2024?: Table;
}
const G = () => window as unknown as Globals;

const once = <V>(read: () => V) => {
  let done = false;
  let v: V;
  return () => {
    if (!done) {
      v = read();
      done = true;
    }
    return v;
  };
};

export interface Place {
  id: string;
  name: string;
  /** the state, or states, it lies in */
  st: string;
  /** people, average pay and typical home value, 2024 */
  pop: number;
  wage: number;
  home: number;
  /** what a match is made on, each a log; null where a value is missing */
  match: number[] | null;
}
const logs = (v: (number | null | undefined)[]) => (v.every((x) => x != null && x > 0) ? v.map((x) => Math.log(x as number)) : null);

/** every US metro, largest first. Matched on population, pay and home value as of 2014, three of the tool's four
 *  measures (it also uses density, which main's page does not carry). */
export const metroPoints = once((): Place[] | null => {
  const now = G().WHO_METRO_SCATTER_2024;
  const then = G().WHO_METRO_SCATTER_2014;
  if (!now) return null;
  const [iI, iN, iS, iP, iW, iH] = ["id", "name", "st", "pop", "wage", "home"].map((k) => now.cols.indexOf(k));
  const t = then ? ["pop", "wage", "home"].map((k) => then.cols.indexOf(k)) : [];
  return now.rows
    .filter((r) => r[iP] != null && r[iW] != null && r[iH] != null)
    .map((r) => {
      const old = then?.rows[r[iI] as string];
      return { id: r[iI] as string, name: r[iN] as string, st: r[iS] as string, pop: r[iP] as number, wage: r[iW] as number, home: r[iH] as number, match: old ? logs(t.map((k) => old[k])) : null };
    });
});

/** every US city (admin) main's page carries, largest first. Matched on population and home value, two of the
 *  tool's five measures for admins. */
export const adminPoints = once((): Place[] | null => {
  const now = G().WHO_SCATTER_2024;
  if (!now) return null;
  const [iI, iN, iS, iP, iW, iH] = ["id", "name", "st", "pop", "wage", "home"].map((k) => now.cols.indexOf(k));
  return now.rows
    .filter((r) => r[iP] != null && r[iW] != null && r[iH] != null)
    .map((r) => ({ id: r[iI] as string, name: r[iN] as string, st: r[iS] as string, pop: r[iP] as number, wage: r[iW] as number, home: r[iH] as number, match: logs([r[iP] as number, r[iH] as number]) }));
});

/** the tool's own closest peers, for the one metro main's page carries them for (Boston's); null for any other */
export const toolPeers = (id: string): string[] | null => {
  const d = G().WHO_METRO_SCATTER_2024;
  return d && d.here === id ? d.peers : null;
};

/** how far every other place is from this one on its measures together (each in standard deviations), nearest
 *  first: the idea of the tool's match, simplified */
export const nearest = (all: Place[] | null, id: string): { place: Place; gap: number }[] | null => {
  const pool = all?.filter((m) => m.match);
  const me = pool?.find((m) => m.id === id);
  if (!pool || !me) return null;
  const dims = me.match!.map((_, k) => k);
  const sd = dims.map((k) => {
    const mean = pool.reduce((a, m) => a + m.match![k], 0) / pool.length;
    return Math.sqrt(pool.reduce((a, m) => a + (m.match![k] - mean) ** 2, 0) / pool.length);
  });
  return pool
    .filter((m) => m.id !== id)
    .map((place) => ({ place, gap: Math.hypot(...dims.map((k) => (place.match![k] - me.match![k]) / sd[k])) }))
    .sort((a, b) => a.gap - b.gap);
};
