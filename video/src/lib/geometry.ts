import { edges, years, type YearData } from "./data";

export interface Plot {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

const BIN_COUNT = edges.length - 1;
const AXIS_MAX = edges[BIN_COUNT];

// The open-ended group is one more column after a gap. It is as wide as a bin,
// so its height reads on the y-axis and its area uses the same scale as the bars.
const OVER_GAP = 1;

/** Top of the y-axis, in % of adults per bin. Leaves room for the median label. */
export const Y_MAX = Math.ceil(Math.max(...years.flatMap((d) => [...d.bins, d.over]))) + 1;

const binWidth = (plot: Plot) => plot.w / (BIN_COUNT + OVER_GAP + 1);

export const xOf = (plot: Plot, dollars: number) =>
  plot.x + (dollars / AXIS_MAX) * BIN_COUNT * binWidth(plot);

export const yOf = (plot: Plot, percent: number) =>
  plot.y + plot.h * (1 - percent / Y_MAX);

const column = (plot: Plot, x: number, w: number, percent: number): Rect => ({
  x,
  y: yOf(plot, percent),
  w,
  h: (plot.h * percent) / Y_MAX,
});

/** One rect per bin. Every pixel of area stands for the same number of adults. */
export const binRects = (plot: Plot, d: YearData): Rect[] =>
  d.bins.map((v, i) =>
    column(plot, xOf(plot, edges[i]), binWidth(plot), v),
  );

export const overRect = (plot: Plot, d: YearData): Rect =>
  column(
    plot,
    xOf(plot, AXIS_MAX) + OVER_GAP * binWidth(plot),
    binWidth(plot),
    d.over,
  );

/** The open-ended column cut into one slice per band, lowest band at the bottom. */
export const overBandRects = (plot: Plot, d: YearData): Rect[] => {
  let y = yOf(plot, 0);
  return d.overBands.map((v) => {
    const r = overRect(plot, { ...d, over: v });
    y -= r.h;
    return { ...r, y };
  });
};

/** Stepped outline along the tops of adjacent rects. */
export function outlinePath(plot: Plot, rects: Rect[]): string {
  const base = yOf(plot, 0);
  const steps = rects.map((r) => `V${r.y}H${r.x + r.w}`).join("");
  return `M${rects[0].x},${base}${steps}V${base}`;
}
