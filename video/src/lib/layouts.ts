import type { Plot } from "./geometry";

export type Layout = "landscape" | "square" | "vertical";

export interface LayoutSpec {
  width: number;
  height: number;
  pad: number;
  /** Top of the title, the figures row, and the source line. */
  titleY: number;
  figuresY: number;
  sourceY: number;
  plot: Plot;
  /** Font sizes. */
  title: number;
  subtitle: number;
  year: number;
  figure: number;
  label: number;
  source: number;
  xTickStep: number;
}

export const layouts: Record<Layout, LayoutSpec> = {
  landscape: {
    width: 1920,
    height: 1080,
    pad: 80,
    titleY: 48,
    figuresY: 208,
    sourceY: 1016,
    plot: { x: 140, y: 380, w: 1700, h: 550 },
    title: 56,
    subtitle: 30,
    year: 136,
    figure: 68,
    label: 26,
    source: 22,
    xTickStep: 50_000,
  },
  square: {
    width: 1080,
    height: 1080,
    pad: 50,
    titleY: 36,
    figuresY: 256,
    sourceY: 1000,
    plot: { x: 106, y: 410, w: 924, h: 500 },
    title: 48,
    subtitle: 26,
    year: 104,
    figure: 54,
    label: 24,
    source: 20,
    xTickStep: 100_000,
  },
  // Social apps cover the top and bottom of vertical video, so both stay empty.
  vertical: {
    width: 1080,
    height: 1920,
    pad: 60,
    titleY: 210,
    figuresY: 480,
    sourceY: 1580,
    plot: { x: 126, y: 850, w: 894, h: 640 },
    title: 60,
    subtitle: 32,
    year: 170,
    figure: 72,
    label: 30,
    source: 25,
    xTickStep: 100_000,
  },
};
