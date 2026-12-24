import React from "react";
import { edges, first, type YearData } from "../lib/data";
import {
  binRects,
  outlinePath,
  overRect,
  xOf,
  yOf,
  Y_MAX,
  type Rect,
} from "../lib/geometry";
import type { LayoutSpec } from "../lib/layouts";
import { color } from "../lib/tokens";

const AXIS_MAX = edges[edges.length - 1];
const Y_TICKS = Array.from(
  { length: Math.floor((Y_MAX - 1) / 2) + 1 },
  (_, i) => i * 2,
);

const Bar: React.FC<{ r: Rect; fill: string }> = ({ r, fill }) => (
  <rect
    x={r.x}
    y={r.y}
    width={r.w}
    height={r.h}
    fill={fill}
    stroke={color.bg}
    strokeWidth={2}
  />
);

export const Histogram: React.FC<{ spec: LayoutSpec; d: YearData }> = ({
  spec,
  d,
}) => {
  const { plot, label } = spec;
  const base = yOf(plot, 0);
  const lowerEnd = xOf(plot, (d.median * 2) / 3);
  const middleEnd = xOf(plot, d.median * 2);
  const axisEnd = xOf(plot, AXIS_MAX);
  const medianX = xOf(plot, d.median);

  const bars = binRects(plot, d);
  const over = overRect(plot, d);
  const firstBars = binRects(plot, first);
  const firstOver = overRect(plot, first);

  // The thresholds fall inside bins, so each group is a clipped copy of the bars.
  const groups = [
    { id: "lower", from: plot.x, to: lowerEnd },
    { id: "middle", from: lowerEnd, to: middleEnd },
    { id: "upper", from: middleEnd, to: axisEnd },
  ] as const;

  const xTicks: number[] = [];
  for (let v = 0; v <= AXIS_MAX; v += spec.xTickStep) xTicks.push(v);

  // The outline label sits above and left of the peak, where the median line never goes.
  const peak = firstBars.reduce((a, b) => (b.h > a.h ? b : a));

  return (
    <svg
      width={spec.width}
      height={spec.height}
      style={{ position: "absolute", inset: 0 }}
      fontSize={label}
      fill={color.textMuted}
    >
      {Y_TICKS.map((v) => (
        <g key={v}>
          <line
            x1={plot.x}
            x2={plot.x + plot.w}
            y1={yOf(plot, v)}
            y2={yOf(plot, v)}
            stroke={v === 0 ? color.axis : color.grid}
          />
          <text x={plot.x - 12} y={yOf(plot, v) + label * 0.35} textAnchor="end">
            {v}%
          </text>
        </g>
      ))}

      {groups.map(({ id, from, to }) => (
        <g key={id}>
          <clipPath id={`clip-${id}`}>
            <rect x={from} y={plot.y} width={to - from} height={plot.h} />
          </clipPath>
          <g clipPath={`url(#clip-${id})`}>
            {bars.map((r, i) => (
              <Bar key={i} r={r} fill={color[id]} />
            ))}
          </g>
        </g>
      ))}
      <Bar r={over} fill={color.upper} />

      <g fill="none" stroke={color.text} strokeWidth={2.5}>
        <path d={outlinePath(plot, firstBars)} />
        <path d={outlinePath(plot, [firstOver])} />
      </g>
      <text
        x={peak.x - 8}
        y={peak.y - 10}
        textAnchor="end"
        fill={color.text}
        fontWeight={600}
      >
        {first.year}
      </text>

      <line
        x1={medianX}
        x2={medianX}
        y1={plot.y}
        y2={base}
        stroke={color.text}
        strokeWidth={2}
        strokeDasharray="6 4"
      />
      <text x={medianX + 12} y={plot.y + label * 0.8} fill={color.text}>
        Median ${Math.round(d.median / 1000)}k
      </text>

      {xTicks.map((v) => (
        <g key={v}>
          <line
            x1={xOf(plot, v)}
            x2={xOf(plot, v)}
            y1={base}
            y2={base + 8}
            stroke={color.axis}
          />
          <text x={xOf(plot, v)} y={base + 12 + label} textAnchor="middle">
            {v === 0 ? "$0" : `$${v / 1000}k`}
          </text>
        </g>
      ))}
      <text
        x={over.x + over.w}
        y={Math.min(over.y, firstOver.y) - 14}
        textAnchor="end"
        fill={color.text}
      >
        <tspan>Over ${AXIS_MAX / 1000}k: </tspan>
        <tspan fontWeight={600}>{Math.round(d.over)}%</tspan>
      </text>
    </svg>
  );
};
