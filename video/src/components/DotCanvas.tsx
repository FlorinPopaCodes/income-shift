import React, { useLayoutEffect, useMemo, useRef } from "react";
import {
  dataAt,
  overEdges,
  BANDS_FROM,
  years,
  type YearData,
} from "../lib/data";
import { xOf } from "../lib/geometry";
import type { Layout, LayoutSpec } from "../lib/layouts";
import { color } from "../lib/tokens";
import {
  cellSize,
  dotAt,
  grids,
  OVER_BIN,
  type Dot,
  type DotState,
} from "../lib/dots";
import { FIRST_LANDING, runPosition, TRANSFER } from "../lib/timeline";

export interface Camera {
  zoom: number;
  /** Moves the zoomed chart on the screen. */
  x: number;
  y: number;
}

type Rgb = [number, number, number];
const rgb = (hex: string): Rgb => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
const css = (c: Rgb, alpha = 1) =>
  `rgba(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])},${alpha})`;

const groupColor = {
  lower: rgb(color.lower),
  middle: rgb(color.middle),
  upper: rgb(color.upper),
};
const gainColor = {
  lower: rgb(color.gains.lower),
  upper: rgb(color.gains.upper),
};
const bandColors = color.overBands.map(rgb);
const bandsFrom = years.findIndex((y) => y.year === BANDS_FROM);

/** Changes color quickly in mid-flight, so mixed colors show only briefly. */
const turn = (t: number) => Math.min(Math.max((t - 0.4) / 0.2, 0), 1);

/** Frames between the samples that make the tail of a moving dot. */
const TAIL = [1, 2, 3];

export const DotCanvas: React.FC<{
  spec: LayoutSpec;
  layout: Layout;
  dots: Dot[];
  frame: number;
  camera: Camera;
}> = ({ spec, layout, dots, frame, camera }) => {
  const ref = useRef<HTMLCanvasElement>(null);
  const grid = grids[layout];
  const cell = useMemo(() => cellSize(spec, grid), [spec, grid]);

  useLayoutEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    const position = runPosition(frame);
    const d = dataAt(position);
    const radius = Math.min(cell.w, cell.h) * 0.44;
    const lowerEnd = xOf(spec.plot, (d.median * 2) / 3);
    const middleEnd = xOf(spec.plot, d.median * 2);
    const bandsOn = Math.min(Math.max(position - bandsFrom + 0.5, 0), 1);

    // A dot takes the color of the group whose incomes it is over right now.
    const colorAt = (dot: Dot, s: DotState): Rgb => {
      if (s.hop) {
        const { group } = s.hop;
        const target =
          s.hop === dot.hops[1] && group !== "middle"
            ? gainColor[group]
            : groupColor[group];
        if (s.progress >= 0.6) return target;
        const start = dotAt(dot, s.hop.start - 0.01);
        return mix(colorAt(dot, start), target, turn(s.progress));
      }
      if (s.x < lowerEnd) return groupColor.lower;
      if (s.x < middleEnd) return groupColor.middle;
      const slot = dot.path[Math.round(position)];
      if (slot.bin !== OVER_BIN) return groupColor.upper;
      return mix(
        groupColor.upper,
        bandColors[bandOf(d, slot.row, grid.perPercent)],
        bandsOn,
      );
    };

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, spec.width, spec.height);
    ctx.setTransform(camera.zoom, 0, 0, camera.zoom, camera.x, camera.y);
    ctx.lineCap = "round";

    const circle = (x: number, y: number, r: number) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 2 * Math.PI);
    };

    const flying: [Dot, DotState][] = [];
    for (const dot of dots) {
      const s = dotAt(dot, frame);
      if (s.rested < 0) {
        flying.push([dot, s]);
        continue;
      }
      // A dot lands large and settles into its cell.
      const landed = 1 + 0.32 * Math.exp(-s.rested / 5);
      if (dot.landing === FIRST_LANDING && s.rested < 36) {
        const t = s.rested / 36;
        ctx.strokeStyle = css(groupColor.middle, 0.5 * (1 - t) ** 2);
        ctx.lineWidth = radius * 0.09;
        circle(s.x, s.y, radius * (1.3 + 1.6 * t));
        ctx.stroke();
      }
      ctx.fillStyle = css(colorAt(dot, s));
      circle(s.x, s.y, radius * landed);
      ctx.fill();
    }

    // Rings mark the places that dots left in the middle group.
    if (frame > TRANSFER[0]) {
      ctx.strokeStyle = css(groupColor.middle, 0.7);
      ctx.lineWidth = radius * 0.35;
      for (const dot of dots) {
        const hop = dot.hops[dot.hops.length - 1];
        const previous = dot.hops[dot.hops.length - 2];
        if (!previous || hop.start > frame) continue;
        circle(hop.from.x, hop.from.y, radius - ctx.lineWidth / 2);
        ctx.stroke();
      }
    }

    for (const [dot, s] of flying) {
      if (s.y * camera.zoom + camera.y < -200) continue;
      const c = colorAt(dot, s);
      // Flights rise toward the viewer.
      const r =
        radius * (s.hop ? 1 + 0.45 * Math.sin(Math.PI * s.progress) : 1);
      let from: { x: number; y: number } = s;
      TAIL.forEach((back, i) => {
        const to = dotAt(dot, frame - back);
        if (to.hop !== s.hop) return;
        ctx.strokeStyle = css(c, 0.29 - i * 0.1);
        ctx.lineWidth = 2 * r * (0.85 - i * 0.22);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.lineTo(to.x, to.y);
        ctx.stroke();
        from = to;
      });
      ctx.fillStyle = css(c);
      circle(s.x, s.y, r);
      ctx.fill();
    }
  });

  return (
    <canvas
      ref={ref}
      width={spec.width}
      height={spec.height}
      style={{ position: "absolute", inset: 0 }}
    />
  );
};

/** Band above $300k that holds the dot at this height of the column. */
function bandOf(d: YearData, row: number, perPercent: number): number {
  let top = 0;
  for (let i = 0; i < overEdges.length - 1; i++) {
    top += d.overBands[i] * perPercent;
    if (row + 0.5 < top) return i;
  }
  return overEdges.length - 1;
}
