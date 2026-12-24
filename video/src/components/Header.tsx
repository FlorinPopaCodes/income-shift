import React from "react";
import { first, type Group, type YearData } from "../lib/data";
import type { Layout, LayoutSpec } from "../lib/layouts";
import { color } from "../lib/tokens";
import { blockOf, grids, GROUPS } from "../lib/dots";

const NAMES: Record<Group, string> = {
  lower: "Lower income",
  middle: "Middle income",
  upper: "Upper income",
};

/** Left edge of each figure while the histogram shows, and the top of the row. */
const HEADER: Record<Layout, { x: number[]; y: number }> = {
  landscape: { x: [1159, 1407, 1663], y: 210 },
  square: { x: [450, 655, 868], y: 246 },
  vertical: { x: [60, 405, 750], y: 664 },
};

/** Height of one figure: two labels, the number, and its margins. */
const figureHeight = (spec: LayoutSpec) => 2 * spec.label + spec.figure + 12;

/** The share of each group. The figures move from the header to above the blocks. */
export const GroupFigures: React.FC<{
  spec: LayoutSpec;
  layout: Layout;
  shares: YearData["shares"];
  /** 0 in the header, 1 above the blocks. */
  move: (index: number) => number;
}> = ({ spec, layout, shares, move }) => (
  <>
    {GROUPS.map((id, i) => {
      const t = move(i);
      const block = blockOf(spec, grids[layout], id);
      const tallest = block.heightOf(first.shares.middle);
      const to = {
        x: block.x,
        y: spec.plot.y + spec.plot.h - tallest - figureHeight(spec) - 40,
      };
      const from = { x: HEADER[layout].x[i], y: HEADER[layout].y };
      return (
        <div
          key={id}
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            transform: `translate(${from.x + (to.x - from.x) * t}px, ${from.y + (to.y - from.y) * t}px)`,
            paddingRight: 8,
            borderLeft: `8px solid ${color[id]}`,
            paddingLeft: 16,
            lineHeight: 1,
            whiteSpace: "nowrap",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <div style={{ fontSize: spec.label }}>{NAMES[id]}</div>
          <div
            style={{ fontSize: spec.figure, fontWeight: 600, margin: "6px 0" }}
          >
            {Math.round(shares[id])}%
          </div>
          <div style={{ fontSize: spec.label, color: color.textMuted }}>
            {Math.round(first.shares[id])}% in {first.year}
          </div>
        </div>
      );
    })}
  </>
);
