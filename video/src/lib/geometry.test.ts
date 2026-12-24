import { expect, test } from "bun:test";
import { dataAt, edges, years } from "./data";
import { binRects, overRect, Y_MAX, type Plot, type Rect } from "./geometry";

const plot: Plot = { x: 50, y: 100, w: 1800, h: 600 };
const area = (r: Rect) => r.w * r.h;

test("drawn area is proportional to population share in every year", () => {
  for (const d of years) {
    const bins = binRects(plot, d);
    const over = overRect(plot, d);
    const areaPerPercent = [...bins, over].reduce((s, r) => s + area(r), 0) /
      (d.bins.reduce((s, v) => s + v, 0) + d.over);
    bins.forEach((r, i) =>
      expect(area(r)).toBeCloseTo(d.bins[i] * areaPerPercent, 4),
    );
    expect(area(over)).toBeCloseTo(d.over * areaPerPercent, 4);
  }
});

test("every bar fits inside the plot", () => {
  for (const d of years) {
    for (const r of [...binRects(plot, d), overRect(plot, d)]) {
      expect(r.y).toBeGreaterThanOrEqual(plot.y);
      expect(r.x + r.w).toBeLessThanOrEqual(plot.x + plot.w + 1e-6);
    }
  }
  expect(Math.max(...years.flatMap((d) => d.bins))).toBeLessThan(Y_MAX);
});

test("bins have equal width and end above the upper-income threshold", () => {
  const width = edges[1] - edges[0];
  edges.slice(1).forEach((e, i) => expect(e - edges[i]).toBe(width));
  for (const d of years) {
    expect(d.median * 2).toBeLessThan(edges[edges.length - 1]);
  }
});

test("each year label coincides with the real data of that year", () => {
  years.forEach((d, i) => {
    const shown = dataAt(i);
    expect(shown.year).toBe(d.year);
    expect(shown.median).toBeCloseTo(d.median, 6);
    d.bins.forEach((v, k) => expect(shown.bins[k]).toBeCloseTo(v, 6));
  });
});

test("shares and bins each add up to 100%", () => {
  for (const d of years) {
    const { lower, middle, upper } = d.shares;
    expect(lower + middle + upper).toBeCloseTo(100, 1);
    expect(d.bins.reduce((s, v) => s + v, 0) + d.over).toBeCloseTo(100, 1);
  }
});
