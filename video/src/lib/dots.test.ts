import { expect, test } from "bun:test";
import { first, last, years } from "./data";
import { layouts, type Layout } from "./layouts";
import {
  buildDots,
  dotAt,
  dotCount,
  grids,
  GROUPS,
  OVER_BIN,
  transferShares,
  type Dot,
} from "./dots";
import { REGROUP, RUN, TRANSFER } from "./timeline";

const all = (Object.keys(layouts) as Layout[]).map((layout) => {
  const grid = grids[layout];
  return {
    grid,
    percent: 100 / dotCount(grid),
    dots: buildDots(layouts[layout], grid),
  };
});

const blockShare = (dots: Dot[], frame: number, percent: number) =>
  GROUPS.map(
    (g) =>
      dots.filter((dot) => dotAt(dot, frame).hop?.group === g).length * percent,
  );

test("every dot has its own place in the first and last histogram", () => {
  for (const { dots, grid } of all) {
    expect(dots.length).toBe(dotCount(grid));
    for (const frame of [
      RUN[0],
      REGROUP[0] - 1,
      TRANSFER[0] - 1,
      TRANSFER[1] + 1,
    ]) {
      const states = dots.map((dot) => dotAt(dot, frame));
      expect(states.every((s) => s.rested >= 0)).toBe(true);
      expect(
        new Set(states.map((s) => `${s.x.toFixed(2)},${s.y.toFixed(2)}`)).size,
      ).toBe(dots.length);
    }
  }
});

test("each bar has the right number of dots in every year, to one dot", () => {
  for (const { dots, percent } of all) {
    years.forEach((d, year) => {
      const bins = Array(OVER_BIN + 1).fill(0);
      for (const dot of dots) bins[dot.path[year].bin] += percent;
      [...d.bins, d.over].forEach((share, i) =>
        expect(Math.abs(bins[i] - share)).toBeLessThan(percent * 1.01),
      );
    });
  }
});

test("the blocks show the 1971 shares and then the 2025 shares, to one dot", () => {
  for (const { dots, percent } of all) {
    for (const [frame, d] of [
      [TRANSFER[0] - 1, first],
      [TRANSFER[1] + 1, last],
    ] as const) {
      blockShare(dots, frame, percent).forEach((share, i) =>
        expect(Math.abs(share - d.shares[GROUPS[i]])).toBeLessThan(
          percent * 1.01,
        ),
      );
    }
  }
});

test("the figures match the dots in the blocks in every frame of the transfer", () => {
  for (const { dots, percent } of all) {
    for (let frame = TRANSFER[0] - 1; frame <= TRANSFER[1] + 1; frame++) {
      const shares = transferShares(dots, frame);
      const resting = dots.filter((dot) => dotAt(dot, frame).rested >= 0);
      blockShare(resting, frame, percent).forEach((share, i) =>
        expect(Math.abs(share - shares[GROUPS[i]])).toBeLessThan(
          percent * 1.01,
        ),
      );
    }
    GROUPS.forEach((g) => {
      expect(transferShares(dots, TRANSFER[0] - 1)[g]).toBeCloseTo(
        first.shares[g],
        6,
      );
      expect(transferShares(dots, TRANSFER[1] + 1)[g]).toBeCloseTo(
        last.shares[g],
        6,
      );
    });
  }
});

test("no dot overtakes another between bars", () => {
  for (const { dots } of all) {
    years.forEach((_, year) => {
      for (let i = 1; i < dots.length; i++) {
        expect(dots[i].path[year].bin).toBeGreaterThanOrEqual(
          dots[i - 1].path[year].bin,
        );
      }
    });
  }
});

test("both transfers fill the receiving blocks from the bottom up", () => {
  for (const { dots } of all) {
    for (const group of ["lower", "upper"]) {
      const landings = dots
        .flatMap(({ hops }) => (hops[1]?.group === group ? [hops[1]] : []))
        .sort((a, b) => a.end - b.end);
      expect(landings.length).toBeGreaterThan(0);
      for (let i = 1; i < landings.length; i++) {
        expect(landings[i].to.y).toBeLessThanOrEqual(landings[i - 1].to.y);
      }
    }
  }
});
