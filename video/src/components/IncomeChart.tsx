import React, { useMemo } from "react";
import { AbsoluteFill, Easing, useCurrentFrame } from "remotion";
import { dataAt, first, last } from "../lib/data";
import {
  buildDots,
  dotCount,
  findHero,
  grids,
  transferShares,
} from "../lib/dots";
import { yOf } from "../lib/geometry";
import { layouts, type Layout } from "../lib/layouts";
import {
  FIRST_LANDING,
  PULL_BACK,
  RAIN,
  ramp,
  REGROUP,
  runPosition,
  TRANSFER,
} from "../lib/timeline";
import { SANS, SERIF, color } from "../lib/tokens";
import { DotCanvas, type Camera } from "./DotCanvas";
import { GroupFigures } from "./Header";
import { Annotations, Bars, ChartSvg, Grid } from "./Histogram";

const CLOSE_UP = 11;

export const IncomeChart: React.FC<{ layout: Layout }> = ({ layout }) => {
  const frame = useCurrentFrame();
  const spec = layouts[layout];
  const grid = grids[layout];
  const { plot } = spec;
  const dots = useMemo(() => buildDots(spec, grid), [spec, grid]);
  const hero = useMemo(() => findHero(dots).path[0], [dots]);

  const pulled = ramp(frame, PULL_BACK);
  // The zoom is exponential, so the camera seems to move at an even speed.
  const zoom = CLOSE_UP ** (1 - pulled);
  const follow = (zoom - 1) / (CLOSE_UP - 1);
  const camera: Camera = {
    zoom,
    x: hero.x + (spec.width / 2 - hero.x) * follow - hero.x * zoom,
    y: hero.y + (spec.height * 0.39 - hero.y) * follow - hero.y * zoom,
  };

  const d = dataAt(runPosition(frame));
  const regrouped = frame >= (REGROUP[0] + REGROUP[1]) / 2;
  const range = ramp(frame, [TRANSFER[0] - 15, TRANSFER[0] + 15]);
  const comparing = frame >= TRANSFER[0];
  const shares = comparing
    ? transferShares(dots, frame)
    : regrouped
      ? first.shares
      : d.shares;
  const impact = ramp(
    frame,
    [FIRST_LANDING, FIRST_LANDING + 36],
    Easing.out(Easing.cubic),
  );
  const intro = 1 - ramp(frame, [PULL_BACK[0] - 10, PULL_BACK[0] + 20]);
  const chrome = ramp(frame, [PULL_BACK[1] - 40, PULL_BACK[1] + 10]);
  const titled = ramp(frame, [RAIN[1] - 54, RAIN[1] + 5]);
  const annotated = ramp(frame, [RAIN[1] - 15, RAIN[1] + 40]);
  const histogram = 1 - ramp(frame, [REGROUP[0], REGROUP[0] + 35]);
  const figures = histogram + ramp(frame, [REGROUP[1] - 45, REGROUP[1]]);
  const blocks = ramp(frame, [REGROUP[1] - 15, REGROUP[1] + 25]);

  const block: React.CSSProperties = {
    position: "absolute",
    left: spec.pad,
    right: spec.pad,
  };
  const subtitle: React.CSSProperties = {
    fontSize: spec.subtitle,
    lineHeight: 1.3,
    color: color.textMuted,
    textWrap: "balance",
  };

  return (
    <AbsoluteFill
      style={{ background: color.bg, color: color.text, fontFamily: SANS }}
    >
      <ChartSvg spec={spec} style={{ opacity: chrome * histogram }}>
        <Grid spec={spec} d={d} />
        {/* The exact shares, under the dots, which show them to the nearest dot. */}
        <g opacity={0.22 * annotated}>
          <Bars spec={spec} d={d} />
        </g>
      </ChartSvg>

      <DotCanvas
        spec={spec}
        layout={layout}
        dots={dots}
        frame={frame}
        camera={camera}
      />

      <ChartSvg
        spec={spec}
        style={{
          opacity: histogram,
          clipPath: `inset(0 ${100 * (1 - annotated)}% 0 0)`,
        }}
      >
        <Annotations spec={spec} d={d} />
      </ChartSvg>

      <ChartSvg spec={spec} style={{ opacity: blocks }}>
        <line
          x1={spec.pad}
          x2={spec.width - spec.pad}
          y1={yOf(plot, 0)}
          y2={yOf(plot, 0)}
          stroke={color.axis}
        />
      </ChartSvg>

      <div
        style={{
          ...block,
          top: spec.height * 0.5,
          textAlign: "center",
          fontFamily: SERIF,
          fontWeight: 600,
          fontSize: spec.title * 1.15,
          lineHeight: 1.15,
          textWrap: "balance",
          opacity: intro,
        }}
      >
        How American incomes shifted
        <div
          style={{
            ...subtitle,
            fontFamily: SANS,
            fontSize: spec.subtitle * 1.35,
            marginTop: 18,
            fontWeight: 400,
            opacity: impact,
            transform: `translateY(${16 * (1 - impact)}px)`,
          }}
        >
          Each dot represents 1 in {dotCount(grid).toLocaleString("en-US")} U.S.
          adults
        </div>
      </div>

      <div style={{ opacity: titled }}>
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
            The U.S. middle-income share fell from{" "}
            <span style={{ color: color.middle, whiteSpace: "nowrap" }}>
              {Math.round(first.shares.middle)}% to{" "}
              {Math.round(last.shares.middle)}%
            </span>
          </div>
          <div style={{ position: "relative", marginTop: 12 }}>
            <div style={{ ...subtitle, opacity: histogram }}>
              % of adults in each $10k band of household income, in {last.year}{" "}
              dollars, adjusted to a household of three
            </div>
            <div
              style={{
                ...subtitle,
                position: "absolute",
                inset: 0,
                opacity: blocks,
              }}
            >
              Darker dots show gains since {first.year}. Hollow dots show
              losses.
            </div>
          </div>
        </div>
        <div style={{ opacity: figures }}>
          <div
            style={{
              position: "absolute",
              left: spec.pad,
              top: spec.figuresY,
              fontFamily: SERIF,
              fontWeight: 600,
              fontVariantNumeric: "tabular-nums",
              fontSize: spec.year,
              lineHeight: 1,
              whiteSpace: "nowrap",
            }}
          >
            {regrouped ? first.year : d.year}
            <span
              style={{
                display: "inline-block",
                opacity: range,
                transform: `translateX(${(range - 1) * spec.year * 0.4}px)`,
              }}
            >
              –{last.year}
            </span>
          </div>
          <GroupFigures
            spec={spec}
            layout={layout}
            shares={shares}
            move={(i) =>
              ramp(frame, [REGROUP[0] + i * 6, REGROUP[1] - 12 + i * 6])
            }
          />
        </div>
        <div
          style={{
            ...block,
            top: spec.sourceY,
            fontSize: spec.source,
            lineHeight: 1.3,
            color: color.textMuted,
            textWrap: "balance",
          }}
        >
          Middle income ranges from ⅔ to twice that year’s median. Dots show
          population shares, not individual histories. Source: IPUMS CPS and
          U.S. Census Bureau, adults 18+.
        </div>
      </div>
    </AbsoluteFill>
  );
};
