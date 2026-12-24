import { Easing, random } from "remotion";
import { edges, first, last, years, type Group, type YearData } from "./data";
import { binRects, overRect, yOf } from "./geometry";
import type { Layout, LayoutSpec } from "./layouts";
import {
  FIRST_LANDING,
  RAIN,
  REGROUP,
  runPosition,
  TRANSFER,
} from "./timeline";

/** Dots across one bar, dots up one percent, and dots across one group block. */
export interface DotGrid {
  across: number;
  perPercent: number;
  blockAcross: number;
}

// Chosen so that the cells are close to square in each layout.
export const grids: Record<Layout, DotGrid> = {
  landscape: { across: 5, perPercent: 5, blockAcross: 38 },
  square: { across: 3, perPercent: 5, blockAcross: 23 },
  vertical: { across: 3, perPercent: 6, blockAcross: 22 },
};

export const dotCount = ({ across, perPercent }: DotGrid) =>
  100 * across * perPercent;

export const GROUPS: Group[] = ["lower", "middle", "upper"];

/** Index of the column for incomes above the last edge. */
export const OVER_BIN = edges.length - 1;

interface Point {
  x: number;
  y: number;
}

/** A place in the histogram. */
interface Slot extends Point {
  bin: number;
  /** Row in the bar, from the bottom. */
  row: number;
}

interface Hop {
  start: number;
  end: number;
  from: Point;
  to: Point;
  /** Height of the arc above the straight line. */
  lift: number;
  group: Group;
}

export interface Dot {
  /** Place in the histogram in each year. */
  path: Slot[];
  /** Frame at which the dot lands in the 1971 shape. */
  landing: number;
  /** Flights after the histogram: to a group block, then maybe to another. */
  hops: Hop[];
}

/** Whole dots per part that add up to `total` (largest remainder method). */
function apportion(parts: number[], total: number): number[] {
  const sum = parts.reduce((a, b) => a + b, 0);
  const exact = parts.map((p) => (p / sum) * total);
  const counts = exact.map(Math.floor);
  const missing = total - counts.reduce((a, b) => a + b, 0);
  exact
    .map((e, i) => ({ i, rest: e - counts[i] }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, missing)
    .forEach(({ i }) => counts[i]++);
  return counts;
}

const binCounts = (d: YearData, total: number) =>
  apportion([...d.bins, d.over], total);

const groupCounts = (d: YearData, total: number) =>
  apportion(
    GROUPS.map((g) => d.shares[g]),
    total,
  );

export const cellSize = ({ plot }: LayoutSpec, grid: DotGrid) => ({
  w: binRects(plot, first)[0].w / grid.across,
  h: (yOf(plot, 0) - yOf(plot, 1)) / grid.perPercent,
});

/** Left edge and width of a group block, and the height of a share in it. */
export function blockOf(spec: LayoutSpec, grid: DotGrid, group: Group) {
  const cell = cellSize(spec, grid);
  const w = grid.blockAcross * cell.w;
  const third = (spec.width - 2 * spec.pad) / 3;
  return {
    x: spec.pad + third * (GROUPS.indexOf(group) + 0.5) - w / 2,
    w,
    heightOf: (share: number) =>
      (((share / 100) * dotCount(grid)) / grid.blockAcross) * cell.h,
  };
}

/**
 * Fixed height of a dot relative to its neighbors, 0 to 1. Multiples of the
 * golden ratio spread any run of consecutive ranks evenly.
 */
const relativeHeight = (rank: number) => (rank * 0.618033988749895) % 1;

/**
 * Bar, column in the bar, and row of every dot in one year. Dot 0 has the lowest
 * income. The order never changes, so a dot moves only as far as its own part of
 * the distribution moves.
 */
function placesIn(d: YearData, grid: DotGrid) {
  const total = dotCount(grid);
  const counts = binCounts(d, total);
  const places: { bin: number; column: number; row: number }[] = [];

  for (let bin = 0; bin < OVER_BIN; bin++) {
    // Income also runs left to right inside a bar.
    for (let column = 0; column < grid.across; column++) {
      const start = places.length;
      const height = Math.ceil((counts[bin] - column) / grid.across);
      const ranks = Array.from({ length: height }, (_, i) => start + i);
      ranks
        .sort((a, b) => relativeHeight(a) - relativeHeight(b))
        .forEach((rank, row) => (places[rank] = { bin, column, row }));
    }
  }

  // The open-ended column has the highest incomes on top. Each dot keeps its
  // lane, so new dots come in at the bottom and push the others up.
  const rows = Array(grid.across).fill(0);
  for (let rank = places.length; rank < total; rank++) {
    const column = (total - 1 - rank) % grid.across;
    places.push({ bin: OVER_BIN, column, row: rows[column]++ });
  }
  return places;
}

/** Every dot, from the lowest to the highest income. */
export function buildDots(spec: LayoutSpec, grid: DotGrid): Dot[] {
  const { plot } = spec;
  const cell = cellSize(spec, grid);
  const base = yOf(plot, 0);
  const total = dotCount(grid);
  const left = [...binRects(plot, first), overRect(plot, first)].map(
    (r) => r.x,
  );

  const cellAt = (x: number, column: number, row: number): Point => ({
    x: x + (column + 0.5) * cell.w,
    y: base - (row + 0.5) * cell.h,
  });
  const inBlock = (group: Group, index: number) =>
    cellAt(
      blockOf(spec, grid, group).x,
      index % grid.blockAcross,
      Math.floor(index / grid.blockAcross),
    );

  const byYear = years.map((d) =>
    placesIn(d, grid).map(({ bin, column, row }) => ({
      bin,
      row,
      ...cellAt(left[bin], column, row),
    })),
  );
  const tallest = Math.max(...byYear[0].map((slot) => slot.row));
  const ranked: Dot[] = byYear[0].map((home, rank) => ({
    path: byYear.map((slots) => slots[rank]),
    // Low rows land first, so the bars fill from the bottom.
    landing:
      RAIN[0] +
      (RAIN[1] - RAIN[0]) *
        (0.59 * (home.row / tallest) +
          (0.28 * (home.x - plot.x)) / plot.w +
          0.13 * random(`rain-${rank}`)),
    hops: [],
  }));

  // The dot that falls alone at the start is in the median band.
  const medianBin = edges.findIndex((e) => e > first.median) - 1;
  ranked.find(
    ({ path: [home] }) => home.bin === medianBin && home.row === 0,
  )!.landing = FIRST_LANDING;

  // Regroup from low to high income into the 1971 shares.
  const before = groupCounts(first, total);
  const after = groupCounts(last, total);
  const blocks = GROUPS.map((group, g) => {
    const start = before.slice(0, g).reduce((a, b) => a + b, 0);
    return ranked.slice(start, start + before[g]).map((dot, index) => {
      const from = dot.path[dot.path.length - 1];
      const delay =
        36 * ((from.x - plot.x) / plot.w) +
        32 * (index / before[g]) +
        7 * random(`regroup-${group}-${index}`);
      const to = inBlock(group, index);
      dot.hops.push({
        start: REGROUP[0] + delay,
        end: REGROUP[0] + delay + 75,
        from,
        to,
        lift: 65 + 100 * random(`lift-${group}-${index}`),
        group,
      });
      return dot;
    });
  });

  // The headline: the middle block loses dots on both sides.
  const lost = blocks[1]
    .splice(after[1])
    .map((dot) => ({ dot, from: dot.hops.at(-1)!.to }))
    .sort((a, b) => a.from.x - b.from.x);
  const toLower = after[0] - before[0];
  lost.forEach(({ dot, from }, k) => {
    const g = k < toLower ? 0 : 2;
    // Both streams peel from the outside in and fill their destination bottom up.
    const arrival = g === 0 ? k : lost.length - 1 - k;
    const index = before[g] + arrival;
    const flight = 60;
    const span = TRANSFER[1] - TRANSFER[0] - flight;
    const order = arrival / (after[g] - before[g]);
    const start = TRANSFER[0] + span * order;
    dot.hops.push({
      start,
      end: start + flight,
      from,
      to: inBlock(GROUPS[g], index),
      lift: cell.h * (9 + 3 * random(`transfer-${k}`)),
      group: GROUPS[g],
    });
  });

  return ranked;
}

export const findHero = (dots: Dot[]) =>
  dots.find((d) => d.landing === FIRST_LANDING)!;

/**
 * Shares that the blocks show while dots move between them: the middle loses a
 * dot when it leaves, and the other groups gain it when it lands. Exact for 1971
 * before the first flight and for 2025 after the last one.
 */
export function transferShares(dots: Dot[], frame: number): YearData["shares"] {
  const flights = dots.flatMap(({ hops }) =>
    hops.length > 1 ? [hops[1]] : [],
  );
  const share = (group: Group, moving: Hop[], isDone: (hop: Hop) => boolean) =>
    first.shares[group] +
    (last.shares[group] - first.shares[group]) *
      (moving.filter(isDone).length / moving.length);
  const landed = (hop: Hop) => hop.end <= frame;
  return {
    lower: share(
      "lower",
      flights.filter((h) => h.group === "lower"),
      landed,
    ),
    middle: share("middle", flights, (hop) => hop.start <= frame),
    upper: share(
      "upper",
      flights.filter((h) => h.group === "upper"),
      landed,
    ),
  };
}

const GRAVITY = 0.55;

/** Place on the path between two years. */
function between(path: Slot[], position: number): Point {
  const i = Math.min(Math.floor(position), path.length - 2);
  const t = position - i;
  return {
    x: path[i].x + (path[i + 1].x - path[i].x) * t,
    y: path[i].y + (path[i + 1].y - path[i].y) * t,
  };
}

/**
 * The mean place from one year before `position` to one year after, so that sampling noise between
 * two surveys does not shake the dots. Exact at the first and the last year.
 */
function drift(path: Slot[], position: number): Point {
  const reach = Math.min(1, position, path.length - 1 - position);
  const samples = [-1, -0.5, 0, 0.5, 1].map((s) =>
    between(path, position + s * reach),
  );
  return {
    x: samples.reduce((sum, p) => sum + p.x, 0) / samples.length,
    y: samples.reduce((sum, p) => sum + p.y, 0) / samples.length,
  };
}

export interface DotState extends Point {
  /** The latest flight, finished or not. */
  hop?: Hop;
  /** Progress of the latest flight, 0 to 1. */
  progress: number;
  /** Frames since the last landing. Negative in the air. */
  rested: number;
}

export function dotAt(dot: Dot, frame: number): DotState {
  let hop: Hop | undefined;
  for (const h of dot.hops) {
    if (h.start > frame) break;
    hop = h;
  }
  if (!hop) {
    const rested = frame - dot.landing;
    const gravity = dot.landing === FIRST_LANDING ? 0.068 : GRAVITY;
    const fall = rested < 0 ? (gravity / 2) * rested * rested : 0;
    const { x, y } = drift(dot.path, runPosition(frame));
    return { x, y: y - fall, progress: 1, rested };
  }
  const t = Math.min((frame - hop.start) / (hop.end - hop.start), 1);
  const u = Easing.inOut(Easing.quad)(t);
  return {
    x: hop.from.x + (hop.to.x - hop.from.x) * u,
    y: hop.from.y + (hop.to.y - hop.from.y) * u - 4 * hop.lift * u * (1 - u),
    hop,
    progress: t,
    rested: frame - hop.end,
  };
}
