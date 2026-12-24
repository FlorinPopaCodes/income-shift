import React from "react";
import { Composition } from "remotion";
import { IncomeChart } from "./components/IncomeChart";
import { layouts, type Layout } from "./lib/layouts";
import { DURATION, FPS } from "./lib/timeline";

export const RemotionRoot: React.FC = () => (
  <>
    {(Object.keys(layouts) as Layout[]).map((layout) => (
      <Composition
        key={layout}
        id={layout}
        component={IncomeChart}
        durationInFrames={DURATION}
        fps={FPS}
        width={layouts[layout].width}
        height={layouts[layout].height}
        defaultProps={{ layout }}
      />
    ))}
  </>
);
