import React from "react";
import { first, type Group, type YearData } from "../lib/data";
import type { LayoutSpec, Layout } from "../lib/layouts";
import { SERIF, color } from "../lib/tokens";

const GROUPS: { id: Group; name: string }[] = [
  { id: "lower", name: "Lower income" },
  { id: "middle", name: "Middle income" },
  { id: "upper", name: "Upper income" },
];

/** The year and the share of each group. Also the color legend of the chart. */
export const Figures: React.FC<{
  spec: LayoutSpec;
  layout: Layout;
  d: YearData;
}> = ({ spec, layout, d }) => (
  <div
    style={{
      position: "absolute",
      top: spec.figuresY,
      left: spec.pad,
      right: spec.pad,
      display: "flex",
      flexDirection: layout === "vertical" ? "column" : "row",
      alignItems: layout === "vertical" ? "stretch" : "center",
      justifyContent: "space-between",
      gap: layout === "vertical" ? 14 : 24,
      fontVariantNumeric: "tabular-nums",
      lineHeight: 1,
    }}
  >
    <div style={{ fontFamily: SERIF, fontWeight: 600, fontSize: spec.year }}>
      {d.year}
    </div>
    <div style={{ display: "flex", gap: layout === "landscape" ? 72 : 28, justifyContent: "space-between" }}>
      {GROUPS.map(({ id, name }) => (
        <div
          key={id}
          style={{ borderLeft: `8px solid ${color[id]}`, paddingLeft: 16 }}
        >
          <div style={{ fontSize: spec.label }}>{name}</div>
          <div style={{ fontSize: spec.figure, fontWeight: 600, margin: "6px 0" }}>
            {Math.round(d.shares[id])}%
          </div>
          <div style={{ fontSize: spec.label, color: color.textMuted }}>
            {Math.round(first.shares[id])}% in {first.year}
          </div>
        </div>
      ))}
    </div>
  </div>
);
