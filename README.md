# The Shifting Shape of American Income

Animated visualization of how US household income distribution has changed from 1971 to 2025, rendered as shareable video. Inspired by [Alan Smith's work at the Financial Times](https://www.ft.com/content/98ce14ee-99a6-11e5-95c7-d47aa298f769?syn-25a6b1a6=1) using Pew Research Center methodology.

![Dot histogram of US household income in 2025 with the 1971 shape as an outline](docs/hero.png)

From 1971 to 2025, the share of adults in middle-income households fell from 60% to 50%. The upper-income share grew from 12% to 18%, and the lower-income share grew from 29% to 32%. "Middle income" is relative here: it means two-thirds to double the median of the same year.

Incomes also rose. The median grew from $64,728 to $112,583 in 2025 dollars. If the 1971 thresholds stay fixed in real dollars, the lower-income share falls from 29% to 15%, and the upper-income share grows from 12% to 43%.

## What this does

A histogram of size-adjusted household income (in 2025 dollars) moves through all 55 years from 1971 to 2025. The colors show the lower, middle, and upper income groups. An outline keeps the 1971 shape for comparison, and a dashed line shows the median.

The adults appear as dots, and each dot is an equal share of adults. A dot keeps its rank as the income distribution moves, so it does not follow one person over time. The dots move smoothly between years, and their positions are averaged over neighboring years to reduce survey noise. The exact shares show as pale bars behind the dots.

At the end, the dots regroup into three blocks showing the 1971 shares. Hollow dots mark the decline in the middle-income share by 2025. Darker dots show how much the lower- and upper-income shares grew. The video lasts 29 seconds at 60 frames per second.

Output formats:
- **Landscape** (1920x1080) -- presentations, YouTube
- **Square** (1080x1080) -- Instagram, LinkedIn
- **Vertical** (1080x1920) -- Stories, TikTok, Reels

Rendered as MP4 and WebM via [Remotion](https://remotion.dev).

## Quick start

The repo includes pre-processed data (`video/src/data.json`), so you can preview immediately:

```bash
cd video
bun install
bun run dev          # opens Remotion Studio at localhost:3000
```

From `video/`, render all layouts with one command.

```bash
bun run render
```

Each layout writes four files to `output/` at the repository root. For example, `bun run render square` produces `square.mp4`, `square.webm`, `square-poster.png` (the 2025 histogram) and `square-final.png` (the closing comparison). You can pass any combination of `landscape`, `square` and `vertical` to update only those layouts.

To run the tests:

```bash
bun test                     # includes a test that bar area matches population share
```

## Reprocessing from source data

If you want to regenerate the data from raw microdata:

1. Create an account at [IPUMS CPS](https://cps.ipums.org/cps/)
2. Create an extract with variables: `YEAR`, `HFLAG`, `NUMPREC`, `HHINCOME`, `ASECWT`, `AGE`
3. Select all ASEC samples (1972-2025)
4. Download the `.dat.gz` and `.xml` codebook into `ipums_extract/`
5. Download the Census files for survey years 2020 and 2026 (no account needed):

```bash
mkdir -p census_extract && cd census_extract
curl -fLO https://www2.census.gov/programs-surveys/cps/datasets/2020/march/asecpub20csv.zip
curl -fLO https://www2.census.gov/programs-surveys/cps/datasets/2026/march/asecpub26csv.zip
curl -fLO https://www2.census.gov/programs-surveys/demo/datasets/income-poverty/time-series/data-extracts/2020/cps2020_ebw_covidnonresp.csv
cd ..
```

6. Run the processing script:

```bash
./process              # requires Python 3.10+ and uv
```

This reads both sources, applies the methodology below, and writes `video/src/data.json`.

## Methodology

### Income measure

Total household income (`HHINCOME`), adjusted for household size using the square-root equivalence scale and expressed as a 3-person equivalent household, following Pew Research Center practice:

```
adjusted_income = household_income / sqrt(household_size) * sqrt(3)
```

After inflation adjustment, negative adjusted incomes are set to $0 and counted in the first bar.

### Population

Adults age 18+, weighted by the ASEC person weight (`ASECWT`).

Survey years 2020 and 2026 (income years 2019 and 2025) come from the Census Bureau public use files. All other years come from IPUMS. As a test, the Census file for survey year 2025 gave exactly the same median and group shares as the IPUMS data.

For survey year 2020, nonresponse during COVID made incomes look too high. The pipeline uses the [Census weights that adjust for this](https://www.census.gov/data/datasets/2020/demo/cps/2020-pub-use-adj-nonresp-corono-pandemic.html). They lower the 2019 median by 2.4%.

For survey year 2014, only the redesigned income-question subsample (`HFLAG=1`) is used. That yields the point labeled 2013, which should be treated as a redesign break rather than a fully comparable continuation of the earlier series.

### Constant dollars

Deflated to 2025 dollars using the Census Bureau's hybrid price index:
- 1967-1977: CPI-U-X1
- 1978-1999: R-CPI-U-RS
- 2000-2025: C-CPI-U

Source: [Census price index table for P60-289](https://www2.census.gov/programs-surveys/demo/tables/p60/289/annual-index-value_annual-percent-change.xls). The value for October 2025 does not exist because of the government shutdown, so the Census Bureau estimated it.

### Bins

The x-axis is linear, with 30 bins of $10k from $0 to $300k. Equal area therefore means an equal number of adults.

Adults above $300k (9.7% in 2025) go into one more column after a gap. The column is as wide as a bin, so its height reads on the same y-axis as the bars, and its area uses the same scale.

From 1995, the column is cut into three slices: $300k to $400k, $400k to $500k, and over $500k. In 2025 they hold 4.7%, 2.2%, and 2.7% of adults. Before 1995 the column stays whole, because the survey recorded high incomes differently (see below).

### High incomes before 1995

The Census Bureau changed how it records very high incomes in the 1996 survey (income year 1995). Earlier files cap high values, and later files replace them with group averages ([Larrimore et al., NBER 13941](https://www.nber.org/papers/w13941.pdf)). Part of the growth at the top between 1994 and 1995 comes from this change. The medians are not sensitive to it.

### Middle income

Defined as 2/3 to 2x the weighted median, following Pew Research Center methodology. The pipeline computes the thresholds and the group shares from the microdata for each year.

## Project structure

```
income-shift/
  process                    # Python data pipeline (standalone, uv shebang)
  video/
    src/
      data.json              # pre-processed distribution data
      components/            # React chart components (SVG and canvas)
      lib/                   # data access, geometry, dots, layouts, timeline
    render.ts                # batch render script
  output/                    # rendered videos and stills (gitignored)
```

## Data citation

Sarah Flood, Miriam King, Renae Rodgers, Steven Ruggles, J. Robert Warren, Daniel Backman, Etienne Breton, Grace Cooper, Julia A. Rivera Drew, Stephanie Richards, David Van Riper, and Kari C.W. Williams. IPUMS CPS: Version 13.0 [dataset]. Minneapolis, MN: IPUMS, 2025. https://doi.org/10.18128/D030.V13.0

U.S. Census Bureau. Current Population Survey, Annual Social and Economic Supplement, 2020 and 2026 public use files. https://www.census.gov/data/datasets/time-series/demo/cps/cps-asec.html

## License

Code: MIT. Data: IPUMS data is subject to the [IPUMS terms of use](https://www.ipums.org/about/terms).
