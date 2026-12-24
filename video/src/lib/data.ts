import rawData from "../data.json";

export interface YearData {
  year: number;
  median: number;
  /** % of adults in each income group. Middle is 2/3 to 2x the median. */
  shares: { lower: number; middle: number; upper: number };
  /** % of adults in each equal-width bin. */
  bins: number[];
  /** % of adults above the last bin edge. */
  over: number;
}

export type Group = keyof YearData["shares"];

export const edges: number[] = rawData.edges;
export const years: YearData[] = rawData.years;
export const first = years[0];
export const last = years[years.length - 1];

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Data at a fractional position in `years`. Labels use the nearest real year. */
export function dataAt(position: number): YearData {
  const i = Math.min(Math.floor(position), years.length - 2);
  const t = position - i;
  const a = years[i];
  const b = years[i + 1];
  return {
    year: Math.round(lerp(a.year, b.year, t)),
    median: lerp(a.median, b.median, t),
    shares: {
      lower: lerp(a.shares.lower, b.shares.lower, t),
      middle: lerp(a.shares.middle, b.shares.middle, t),
      upper: lerp(a.shares.upper, b.shares.upper, t),
    },
    bins: a.bins.map((v, k) => lerp(v, b.bins[k], t)),
    over: lerp(a.over, b.over, t),
  };
}
