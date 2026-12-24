import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { dataAt, first, last } from "../lib/data";
import { layouts, type Layout } from "../lib/layouts";
import { positionAt } from "../lib/timeline";
import { SANS, SERIF, color } from "../lib/tokens";
import { Figures } from "./Figures";
import { Histogram } from "./Histogram";

const TITLE = `Middle-income America shrank from ${Math.round(first.shares.middle)}% to ${Math.round(last.shares.middle)}% of adults`;

export const IncomeChart: React.FC<{ layout: Layout }> = ({ layout }) => {
  const spec = layouts[layout];
  const d = dataAt(positionAt(useCurrentFrame()));
  const block: React.CSSProperties = {
    position: "absolute",
    left: spec.pad,
    right: spec.pad,
  };

  return (
    <AbsoluteFill
      style={{ background: color.bg, color: color.text, fontFamily: SANS }}
    >
      <div style={{ ...block, top: spec.titleY }}>
        <div
          style={{
            fontFamily: SERIF,
            fontWeight: 600,
            fontSize: spec.title,
            lineHeight: 1.15,
            textWrap: "balance",
          }}
        >
          {TITLE}
        </div>
        <div
          style={{
            fontSize: spec.subtitle,
            lineHeight: 1.3,
            color: color.textMuted,
            marginTop: 12,
            textWrap: "balance",
          }}
        >
          % of adults in each $10k band of household income, in {last.year}{" "}
          dollars, adjusted to a household of three
        </div>
      </div>
      <Figures spec={spec} layout={layout} d={d} />
      <Histogram spec={spec} d={d} />
      <div
        style={{
          ...block,
          top: spec.sourceY,
          fontSize: spec.source,
          lineHeight: 1.3,
          color: color.textMuted,
        }}
      >
        Middle income: two-thirds to double the median of that year. Source:
        IPUMS CPS and Census Bureau, adults 18+.
      </div>
    </AbsoluteFill>
  );
};
