import { loadFont as loadSerif } from "@remotion/google-fonts/SourceSerif4";
import { loadFont as loadSans } from "@remotion/google-fonts/SourceSans3";

const serif = loadSerif("normal", { weights: ["600"], subsets: ["latin"] });
const sans = loadSans("normal", { weights: ["400", "600"], subsets: ["latin"] });

export const SERIF = `${serif.fontFamily}, serif`;
export const SANS = `${sans.fontFamily}, sans-serif`;

export const color = {
  bg: "#faf4ec",
  text: "#33302e",
  textMuted: "#66605c",
  grid: "#e6ddd2",
  axis: "#a89f96",
  lower: "#b8831a",
  middle: "#a8483f",
  upper: "#2a78b0",
  /** Dots that a group gains. Not a band color, so a gain does not read as an income band. */
  gains: { lower: "#774509", upper: "#1d3f8c" },
  /** Bands above $300k, lowest first. */
  overBands: ["#2a78b0", "#1b5078", "#0c2a40"],
} as const;
