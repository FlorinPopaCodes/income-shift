import React from "react";
import { BANDS_FROM, edges, first, overEdges, type YearData } from "../lib/data";
import {
  binRects,
  outlinePath,
  overBandRects,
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

const BAND_NAMES = overEdges.map((from, i) =>
  i === overEdges.length - 1
    ? `$${from / 1000}k+`
    : `$${from / 1000}\u2013${overEdges[i + 1] / 1000}k`,
);

interface LayerProps {
  spec: LayoutSpec;
  d: YearData;
}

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

/** The total sits above the column, and each band label is level with its slice. */
const overLabelsOf = ({ plot, label }: LayoutSpec, d: YearData) => {
  const over = overRect(plot, d);
  const bands = d.year >= BANDS_FROM ? overBandRects(plot, d) : [];
  return [
    {
      name: `$${AXIS_MAX / 1000}k+`,
      percent: d.over,
      size: label * 1.25,
      x: over.x + over.w,
      y: Math.min(over.y, overRect(plot, first).y) - 12,
    },
    ...bands.map((r, i) => ({
      name: BAND_NAMES[i],
      percent: d.overBands[i],
      size: label,
      x: over.x - 12,
      // At least 1% up, so the lowest label stays clear of the bars beside it.
      y: Math.min(r.y + r.h / 2, yOf(plot, 1)) + label * 0.35,
    })),
  ];
};

/** Gridlines and the y-axis. Goes behind the bars. */
export const Grid: React.FC<LayerProps> = ({ spec, d }) => {
  const { plot, label } = spec;
  const over = overRect(plot, d);
  return (
    <>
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

      {/* Stops the gridlines before the labels of the column. */}
      {overLabelsOf(spec, d).map((l) => (
        <rect
          key={l.name}
          x={l.x - l.size * 7.8}
          y={l.y - l.size}
          width={over.x + over.w - l.x + l.size * 7.8}
          height={l.size * 1.6}
          fill={color.bg}
        />
      ))}

      <text x={spec.pad} y={plot.y + label * 0.8}>
        % of adults
      </text>
    </>
  );
};

export const Bars: React.FC<LayerProps> = ({ spec: { plot }, d }) => {
  const lowerEnd = xOf(plot, (d.median * 2) / 3);
  const middleEnd = xOf(plot, d.median * 2);
  const bars = binRects(plot, d);

  // The thresholds fall inside bins, so each group is a clipped copy of the bars.
  const groups = [
    { id: "lower", from: plot.x, to: lowerEnd },
    { id: "middle", from: lowerEnd, to: middleEnd },
    { id: "upper", from: middleEnd, to: xOf(plot, AXIS_MAX) },
  ] as const;

  return (
    <>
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
      {d.year >= BANDS_FROM ? (
        overBandRects(plot, d).map((r, i) => (
          <Bar key={i} r={r} fill={color.overBands[i]} />
        ))
      ) : (
        <Bar r={overRect(plot, d)} fill={color.upper} />
      )}
    </>
  );
};

/** The 1971 outline, the median, the x-axis, and the labels. Goes over the bars. */
export const Annotations: React.FC<LayerProps> = ({ spec, d }) => {
  const { plot, label } = spec;
  const base = yOf(plot, 0);
  const medianX = xOf(plot, d.median);
  const over = overRect(plot, d);
  const firstBars = binRects(plot, first);
  const firstOver = overRect(plot, first);

  const xTicks: number[] = [];
  for (let v = 0; v < AXIS_MAX; v += spec.xTickStep) xTicks.push(v);

  // The outline label sits above the peak, where the median line never goes.
  const peak = firstBars.reduce((a, b) => (b.h > a.h ? b : a));

  return (
    <>
      <g fill="none" stroke={color.text} strokeWidth={2.5}>
        <path d={outlinePath(plot, firstBars)} />
        <path d={outlinePath(plot, [firstOver])} />
      </g>
      <text
        x={peak.x + peak.w}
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
      <text x={over.x + over.w} y={base + 12 + label} textAnchor="end">
        ${AXIS_MAX / 1000}k+
      </text>
      {overLabelsOf(spec, d).map((l) => (
        <g key={l.name} fontSize={l.size} textAnchor="end">
          <text x={l.x - l.size * 2.7} y={l.y}>
            {l.name}
          </text>
          <text x={l.x} y={l.y} fill={color.text} fontWeight={600}>
            {l.percent.toFixed(1)}%
          </text>
        </g>
      ))}
    </>
  );
};

/** Full-frame SVG with the text defaults that the layers expect. */
export const ChartSvg: React.FC<{
  spec: LayoutSpec;
  style?: React.CSSProperties;
  children: React.ReactNode;
}> = ({ spec, style, children }) => (
  <svg
    width={spec.width}
    height={spec.height}
    style={{
      position: "absolute",
      inset: 0,
      fontVariantNumeric: "tabular-nums",
      ...style,
    }}
    fontSize={spec.label}
    fill={color.textMuted}
  >
    {children}
  </svg>
);
