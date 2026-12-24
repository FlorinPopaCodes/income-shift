# Income shift: audit and rebuild plan
## Summary
The data pipeline is sound. The chart is not: it breaks the first design principle of the project, "never distort perception". The x-axis compresses high incomes, so the chart hides about half of the growth it exists to show.

The plan keeps the pipeline and the video format, and replaces the chart design. The decisions are at the end.
## What was tested
- The pipeline ran on the local IPUMS extract. The output is byte-identical to the committed `video/src/data.json`.
  
- All 56 overlapping price index values (1967 to 2022) match the Census table. The 2023 and 2024 values match FRED.
  
- The TypeScript code compiles without errors.
  
- Four frames of the current video were rendered and inspected.
  
## Findings
### 1. Bar area does not match population share (critical)
The README says that bar area is proportional to population share. This is true only on a linear axis. The chart gives $0 to $70k the same width as $140k to $280k, but it still draws density per $1,000. The bars in the second range therefore show half of their true area, and the bars above $280k show less.

| Adults in 2024 | True share | Share of drawn bar area |
| --- | --- | --- |
| Under $70k | 30.6% | 39.4% |
| $70k to $140k | 32.4% | 41.6% |
| $140k to $280k | 26.7% | 17.1% |
| $280k to $500k | 8.0% | 1.8% |
| Over $500k | 2.3% | 0.1% |

In total, 37% of adults are above $140k. The chart gives them 19% of the area.
### 2. Most year labels show invented data (high)
The video uses 12 of the 54 available years and interpolates between them. The large year label still counts through every year. When it says "1973", the bars are a blend of 1971 and 1976. The real 1973 data is in the file, but the chart does not use it.

The last step also covers three years in the time that the others use for five.
### 3. The chart never states its finding (high)
The title is "Size-adjusted household income". No number for the median or for the size of any group appears. The y-axis has grid lines without values, and the subtitle says "% of adults" although the bars show density.

These are the numbers that a viewer needs. Middle income means two thirds to double the median of that year.

| Group | 1971 | 2024 | Change in points |
| --- | --- | --- | --- |
| Lower income | 28.6% | 31.8% | +3.2 |
| Middle income | 59.8% | 50.2% | -9.6 |
| Upper income | 11.6% | 18.1% | +6.5 |

The median rose from $63,171 to $108,276, in 2024 dollars.
### 4. The README tells half of the story (high)
The README says that the middle class "hollows out". Relative to each year's median, about two thirds of the decline in the middle went up and one third went down.

With the 1971 thresholds held constant in real dollars, the result is different. The lower group falls from 28.6% to 15.3%, and the upper group grows from 11.6% to 42.3%. Both views are correct, and the chart must say which one it uses.
### 5. The 2019 value has a known bias (medium)
The README names `ASECWTCVD`, the COVID weight, as the weight for survey year 2020. The local extract does not contain that variable, so the published data uses the standard weight. The median jumps from $99,357 to $105,929 in 2019. Part of that jump can come from survey nonresponse.

Only a new IPUMS extract can fix this, and it needs your account.
### 6. Survey changes are not marked (medium)
- The 2013 value comes from a smaller sample with redesigned questions (43,665 adults, compared with about 145,000 in the years around it).
  
- The share above $500k jumps from 0.2% in 1994 to 1.1% in 1995. This pattern suggests a change in how the survey records very high incomes, not a real change. The cause needs a source before the chart mentions it.
  
### 7. Layout (medium)
- The 1971 line crosses the year label in every format.
  
- The vertical format leaves almost half of the frame empty.
  
- The "middle income" label and the source line are pale and small for a phone screen.
  
- The $5,000 bins show spikes from people who round their income.
  
### 8. Repository (low)
- `video/bun.lock` is ignored by git, so installs are not reproducible.
  
- `react` and `react-dom` are used but not declared.
  
- No test covers the claim about bar area. The first problem stayed hidden for that reason.
  
- The household-size median, the mean, and the adult count are exported, but the chart does not use them.
  
- The README says that `data.json` is 97KB. It is 24KB.
  
## The new version
### Chart
- A linear axis from $0 to $300k with $10k bins. Equal area then means equal numbers of people.
  
- A separate block for "over $300k", which is 8.9% of adults in 2024. Its area uses the same scale as the bars.
  
- Bars colored by group: lower, middle, and upper. The share of each group appears as a large number that updates with the year.
  
- The 1971 shape stays as an outline, because it makes the shift visible in a still image.
  
- A marker for the median, with its dollar value.
  
- A title that states the finding, for example "The American middle shrank from 60% to 50% of adults". The subtitle explains the measure.
  
- All 54 real years. The bars move smoothly between two adjacent years, and the label always names a year with real data.
  
- A vertical layout that fills the frame.
  
### Code
1. Reshape the data first, as a separate commit. The pipeline exports the new bins and the exact group shares, and drops the unused fields. The bin edges live only in the data file.
  
2. Replace the zone scale with a linear scale. This removes most of `scales.ts`.
  
3. Rebuild the chart components and the three layouts.
  
4. Add tests: the drawn area equals the population share, and the shares add up to 100%.
  
5. Commit the lockfile, declare React, and correct the README.
  

The work happens on a branch. Nothing is pushed.
## Decisions

1. The output is video only, published through the GitHub repository. There is no web page.
2. The relative definition of "middle" leads, because it follows Pew. The README also gives the result with the 1971 thresholds held constant.
3. The 2019 value uses the public Census file with the weights that adjust for COVID nonresponse. No new IPUMS extract is necessary.
4. The series includes income year 2025, from the public Census file. All dollar values are in 2025 dollars. The findings above describe the earlier version, in 2024 dollars.
