# The Shifting Shape of American Income

Animated visualization of how US household income distribution has changed from 1971 to 2024, rendered as shareable video. Inspired by [Alan Smith's work at the Financial Times](https://www.ft.com/content/98ce14ee-99a6-11e5-95c7-d47aa298f769?syn-25a6b1a6=1) using Pew Research Center methodology.

![Histogram of US household income in 2024 with the 1971 shape as an outline](docs/hero.png)

From 1971 to 2024, the share of adults in middle-income households fell from 60% to 50%. The upper-income share grew from 12% to 18%, and the lower-income share grew from 29% to 32%. "Middle income" is relative here: it means two-thirds to double the median of the same year.

Incomes also rose. The median grew from $63,171 to $108,276 in 2024 dollars. If the 1971 thresholds stay fixed in real dollars, the lower-income share falls from 29% to 15%, and the upper-income share grows from 12% to 42%.

## What this does

A histogram of size-adjusted household income (in 2024 dollars) moves through all 54 years from 1971 to 2024. The colors show the lower, middle, and upper income groups. An outline keeps the 1971 shape for comparison, and a dashed line shows the median.

The bars move smoothly between years. The data is exact at each year and interpolated for the few frames in between.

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

To render final videos:

```bash
bun run render               # MP4 + WebM for all 3 formats, to ../output/
bun run render landscape     # one format only
```

To run the tests:

```bash
bun test                     # includes a test that bar area matches population share
```

## Reprocessing from source data

If you want to regenerate the data from raw microdata:

1. Create an account at [IPUMS CPS](https://cps.ipums.org/cps/)
2. Create an extract with variables: `YEAR`, `HFLAG`, `NUMPREC`, `HHINCOME`, `ASECWT`, `ASECWTCVD`, `AGE`
3. Select all ASEC samples (1972-2025)
4. Download the `.dat.gz` and `.xml` codebook into `ipums_extract/`
5. Run the processing script:

```bash
./process              # requires Python 3.10+ and uv
```

This reads the IPUMS extract, applies the methodology below, and writes `video/src/data.json`.

## Methodology

### Income measure

Total household income (`HHINCOME`), adjusted for household size using the square-root equivalence scale and expressed as a 3-person equivalent household, following Pew Research Center practice:

```
adjusted_income = household_income / sqrt(household_size) * sqrt(3)
```

After inflation adjustment, negative adjusted incomes are set to $0 and counted in the first bar.

### Population

Adults age 18+, weighted by the ASEC person weight (`ASECWT`).

For survey year 2020 (income year 2019), IPUMS recommends `ASECWTCVD`, a weight that adjusts for nonresponse during COVID. The pipeline uses it when the extract contains it. The extract behind the committed data does not contain it, so the 2019 point uses `ASECWT` and probably overstates income.

For survey year 2014, only the redesigned income-question subsample (`HFLAG=1`) is used. That yields the point labeled 2013, which should be treated as a redesign break rather than a fully comparable continuation of the earlier series.

### Constant dollars

Deflated to 2024 dollars using the Census Bureau's hybrid price index:
- 1967-1977: CPI-U-X1
- 1978-1999: R-CPI-U-RS
- 2000-2024: C-CPI-U

Sources: [Census P-60/279](https://www2.census.gov/programs-surveys/demo/tables/p60/279/annual-index-value_annual-percent-change.xls), [FRED SUUR0000SA0](https://fred.stlouisfed.org/series/SUUR0000SA0).

### Bins

The x-axis is linear, with 30 bins of $10k from $0 to $300k. Equal area therefore means an equal number of adults.

Adults above $300k (8.9% in 2024) go into one separate block. The block has no true width, so it is drawn six bins wide with its height divided by six. Its area uses the same scale as the bars.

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
      components/            # React/SVG chart components
      lib/                   # data access, geometry, layouts, timeline
    render.ts                # batch render script
  output/                    # rendered videos (gitignored)
```

## Data citation

Sarah Flood, Miriam King, Renae Rodgers, Steven Ruggles, J. Robert Warren, Daniel Backman, Etienne Breton, Grace Cooper, Julia A. Rivera Drew, Stephanie Richards, David Van Riper, and Kari C.W. Williams. IPUMS CPS: Version 13.0 [dataset]. Minneapolis, MN: IPUMS, 2025. https://doi.org/10.18128/D030.V13.0

## License

Code: MIT. Data: subject to [IPUMS terms of use](https://www.ipums.org/about/terms).
