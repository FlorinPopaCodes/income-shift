import { Easing, interpolate } from "remotion";
import { years } from "./data";

export const FPS = 60;
const STEPS = years.length - 1;

/** One dot falls and lands while the camera is close. */
export const FIRST_LANDING = 25;
/** The camera pulls back while the other dots rain into the 1971 shape. */
export const PULL_BACK = [96, 188] as const;
export const RAIN = [145, 259] as const;
/** The 55 years. */
export const RUN = [350, 1060] as const;
/** The dots leave the histogram for one block per income group, back in 1971. */
export const REGROUP = [1165, 1315] as const;
/** The middle block loses its dots to the other two. Compares 1971 with 2025 only. */
export const TRANSFER = [1375, 1525] as const;
export const DURATION = 1740;

const clamp = {
  extrapolateLeft: "clamp",
  extrapolateRight: "clamp",
} as const;

export const ramp = (
  frame: number,
  [from, to]: readonly [number, number],
  easing: (t: number) => number = Easing.inOut(Easing.cubic),
) => interpolate(frame, [from, to], [0, 1], { ...clamp, easing });

/** Starts and ends at half speed, so the first and last years are readable. */
const cruise = (t: number) => 0.5 * t + 0.5 * t * t * (3 - 2 * t);

/** Position in `years` that the histogram shows. */
export const runPosition = (frame: number) => STEPS * ramp(frame, RUN, cruise);
