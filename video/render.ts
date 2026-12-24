#!/usr/bin/env bun

import { bundle } from "@remotion/bundler";
import {
  openBrowser,
  renderMedia,
  renderStill,
  selectComposition,
} from "@remotion/renderer";
import fs from "node:fs";
import path from "node:path";
import { layouts } from "./src/lib/layouts";
import { RUN } from "./src/lib/timeline";

const output = path.resolve(import.meta.dir, "../output");

async function main() {
  const requested = process.argv.slice(2);
  const available = Object.keys(layouts);
  const ids = requested.length ? requested : available;
  for (const id of ids) {
    if (!available.includes(id)) {
      throw new Error(
        `Unknown layout "${id}". Choose from ${available.join(", ")}.`,
      );
    }
  }

  fs.mkdirSync(output, { recursive: true });
  const serveUrl = await bundle({
    entryPoint: path.join(import.meta.dir, "src/index.ts"),
  });
  const puppeteerInstance = await openBrowser("chrome");
  try {
    for (const id of ids) {
      const composition = await selectComposition({
        serveUrl,
        puppeteerInstance,
        id,
      });
      const options = { composition, serveUrl, puppeteerInstance };
      const prefix = path.join(output, id);

      console.log(`Rendering ${id} stills...`);
      await renderStill({
        ...options,
        frame: RUN[1],
        output: `${prefix}-poster.png`,
      });
      await renderStill({
        ...options,
        frame: composition.durationInFrames - 1,
        output: `${prefix}-final.png`,
      });

      console.log(`Rendering ${id}.mp4...`);
      await renderMedia({
        ...options,
        codec: "h264",
        outputLocation: `${prefix}.mp4`,
      });

      console.log(`Rendering ${id}.webm...`);
      await renderMedia({
        ...options,
        codec: "vp9",
        outputLocation: `${prefix}.webm`,
        // Keep VP9 for color fidelity and enable parallel row encoding.
        ffmpegOverride: ({ args }) => [
          ...args.slice(0, -1),
          "-deadline",
          "good",
          "-cpu-used",
          "5",
          "-row-mt",
          "1",
          args[args.length - 1],
        ],
      });
    }
  } finally {
    await puppeteerInstance.close({ silent: true });
  }
  console.log(`Rendered ${ids.join(", ")} in ${output}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
