import { years } from "./data";

export const FPS = 30;
const INTRO = 75;
const FRAMES_PER_YEAR = 6;
const HOLD = 120;

const STEPS = years.length - 1;
export const DURATION = INTRO + STEPS * FRAMES_PER_YEAR + HOLD;

/** Position in `years` for a frame: a hold, one even step per year, a hold. */
export const positionAt = (frame: number) =>
  Math.min(Math.max((frame - INTRO) / FRAMES_PER_YEAR, 0), STEPS);
