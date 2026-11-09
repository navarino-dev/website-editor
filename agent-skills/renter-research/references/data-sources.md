# Data Sources Catalog

The rule: go to the source that *owns* the variable, not the one that's easiest to
Google. This catalog says who owns what, where to get it, and — critically — where
each source will mislead you if you're not careful. Match source to variable in
Workflow step 2.

## Contents
1. United States — population & geography
2. United States — vital statistics, fertility, mortality, health
3. United States — economic, labor, income
4. United States — housing, education, migration
5. International & comparative
6. Survey, opinion & social
7. Proprietary / commercial segmentation
8. Source-selection cheat sheet
9. The gotchas that separate pros from amateurs

---

## 1. United States — population & geography

**U.S. Census Bureau** (census.gov, data.census.gov, the Census Data API) is the
backbone. Know its distinct products — they are *not* interchangeable:

- **Decennial Census** — the constitutionally-mandated full count every ten years
  (2020 is current). Best for: total population, basic age/sex/race/ethnicity/
  housing-occupancy at fine geography. It is a *count*, not a survey, so no
  sampling error — but see differential-privacy gotcha below.
- **American Community Survey (ACS)** — the rolling survey that carries almost
  everything detailed: income, education, occupation, commute, ancestry, language,
  disability, detailed housing. Two flavors:
  - *1-year estimates*: most recent, but only for areas with population ≥ 65,000.
  - *5-year estimates*: cover every geography down to the block group; they are a
    **period average over five years centered on the midpoint**, not a single-year
    snapshot. Higher reliability, lower currency.
- **Population Estimates Program (PEP)** — annual intercensal estimates of
  population and components of change (births, deaths, net migration) for the years
  between censuses. Best for "what's the population *now* and what's driving the
  change" at nation/state/county/metro level.
- **Population Projections** — official national projections by age/sex/race.
- **TIGER/Line + geography hierarchy** — the boundary files and the nesting of
  nation → region → state → county → tract → block group → block, plus places
  (cities) and the CBSA (metro/micro) definitions.

**IPUMS** (ipums.org, University of Minnesota) — the analyst's secret weapon.
Harmonized *microdata* (individual-record) that lets you build any custom
cross-tab and keep variables consistent across decades:
- **IPUMS USA** — decennial + ACS microdata, 1850–present.
- **IPUMS CPS** — Current Population Survey microdata.
- **IPUMS NHGIS** — historical census *tables* + GIS boundary files + crosswalks
  for changing geographies. Indispensable for any historical comparison.
- **IPUMS International, Time Use, Health surveys.**
Reach for IPUMS whenever the pre-tabulated Census tables don't give you the exact
cross-tab you need (e.g., income by age by tenure by household type).

---

## 2. United States — vital statistics, fertility, mortality, health

**CDC / National Center for Health Statistics (NCHS)** owns births and deaths:
- **National Vital Statistics System** — natality (births, by age of mother →
  fertility rates) and mortality (deaths, causes) files; **CDC WONDER** is the
  query front-end.
- **U.S. life tables** — life expectancy by age/sex/race.
- **NSFG** (National Survey of Family Growth) — fertility intentions, family
  formation, contraception.
- **NHIS / NHANES** — health and nutrition.
For fertility (TFR, age-specific rates) and mortality (life expectancy, age-
specific death rates), NCHS is primary; the Census Bureau *uses* these as inputs.

---

## 3. United States — economic, labor, income

**Bureau of Labor Statistics (BLS)** — labor and prices:
- **Local Area Unemployment Statistics (LAUS)** — unemployment down to county/city.
- **QCEW** — near-universe employment & wages by industry & county.
- **OEWS** — occupational employment & wages.
- **CPI** — the deflator you use to convert nominal → real dollars. Always deflate
  when comparing income across years.
- **Consumer Expenditure Survey** — spending patterns by demographic.
- **Current Population Survey (CPS)** — jointly run with Census; the monthly labor
  force survey, and its **ASEC** supplement is the official source for annual
  income and poverty.

**Bureau of Economic Analysis (BEA)** — personal income and GDP by county and
metro. Best for local income *aggregates* and per-capita income trends.

**Federal Reserve (FRED, fred.stlouisfed.org)** — not an original source but the
best aggregator of demographic and economic time series; good for quick history
and charts. Always note the underlying source FRED is republishing.

**IRS Statistics of Income (SOI)** — see migration below; also income distribution
by ZIP.

---

## 4. United States — housing, education, migration

**Housing:**
- **HUD** — CHAS data (housing problems/affordability by income), Fair Market
  Rents, assisted-housing data.
- **Census Building Permits Survey** — new residential construction (supply-side
  signal for household formation).
- ACS carries tenure, rent/value, cost burden, vacancy.

**Education:**
- **NCES** (National Center for Education Statistics) — K-12 enrollment (CCD),
  postsecondary (IPEDS).

**Migration — handle with care, the sources measure different things:**
- **IRS SOI county-to-county migration** — derived from year-over-year address
  changes on tax returns. The best source for *directional gross flows* (who moved
  from county A to county B) and the income attached to movers. Misses non-filers.
- **ACS migration** — "residence one year ago"; gross flows with rich demographic
  detail but survey error.
- **Census PEP net migration** — a *residual* (population change minus natural
  increase), so it's net only and carries the accumulated error of the other terms.
- **USPS / change-of-address & private data** — timelier but noisier; flag method.
Net vs. gross is the constant trap: PEP gives net; IRS/ACS give gross and
directional. Use the right one for the question.

**USDA ERS** — rural/urban continuum codes, county economic typologies — essential
when "rural" vs. "metro" matters.

---

## 5. International & comparative

- **UN World Population Prospects (WPP)** — *the* global standard for country-level
  population, fertility, mortality, and migration estimates **and** projections,
  back to 1950 and forward to 2100, with low/medium/high variants. Cite the
  **revision year** (e.g., WPP 2024) — revisions change historical numbers.
- **UN World Urbanization Prospects** — urban/rural and city populations.
- **World Bank — World Development Indicators (WDI)** — convenient cross-country
  series (population, fertility, life expectancy, income), largely re-packaging UN
  and national sources.
- **OECD.Stat** — rich, comparable data for member (mostly high-income) countries.
- **Eurostat** — the EU's statistical office; fine-grained for Europe (NUTS
  regions).
- **National statistics offices** — for any single country, the national office is
  more current and detailed than the global aggregators: ONS (UK), Statistics
  Canada, INSEE (France), Destatis (Germany), ABS (Australia), etc.
- **IHME — Global Burden of Disease** — modeled mortality/morbidity by cause,
  age-standardized, comparable across countries.
- **DHS Program** (Demographic and Health Surveys) — the primary fertility/health
  microdata for low- and middle-income countries.
- **Wittgenstein Centre / IIASA** — population projections stratified by education,
  a genuinely different and often more informative lens than age/sex alone.

---

## 6. Survey, opinion & social

For attitudes, behaviors, and the *why* behind demographic patterns:
- **Pew Research Center** — high-quality survey research on social, political,
  religious, and generational trends; transparent methodology.
- **General Social Survey (GSS)** — the long-running benchmark for U.S. social
  attitudes; great for trend-over-time.
- **Gallup** — polling and wellbeing indices.
- **American National Election Studies (ANES)** — political behavior.
These are survey-based: mind sample sizes, weighting, and mode effects, and never
treat a single poll as fact.

---

## 7. Proprietary / commercial segmentation

Powerful but paid and licensed — you generally won't have direct access:
- **Esri Tapestry**, **Claritas PRIZM**, **Experian Mosaic** — household-level
  geodemographic segmentation ("lifestyle clusters") down to block group / ZIP+4.
- **Nielsen** — media/consumer panels.
When a question really calls for these (consumer marketing, retail site selection),
name the product, say what it would add, flag the licensing, and then deliver the
strongest possible answer from open data — which usually gets most of the way
there via ACS + IPUMS custom cross-tabs.

---

## 8. Source-selection cheat sheet

| Need | Reach for |
|---|---|
| Total population now (US local) | Census PEP (annual); Decennial for the base |
| Detailed local profile (income, education, etc.) | ACS 5-yr (small areas) or 1-yr (big areas) |
| Custom cross-tab not in published tables | IPUMS microdata |
| Historical comparison across changing boundaries | IPUMS NHGIS (+ crosswalks) |
| Fertility / TFR / births | NCHS natality (CDC WONDER) |
| Mortality / life expectancy | NCHS life tables; IHME for cross-country |
| Income & poverty (official) | CPS ASEC; BEA for local aggregates |
| Real vs. nominal dollars | Deflate with BLS CPI |
| Employment / wages / unemployment (local) | BLS LAUS, QCEW, OEWS |
| Directional migration flows | IRS SOI county-to-county; ACS for detail |
| Net migration (component of change) | Census PEP |
| Housing supply / affordability | Census Building Permits; HUD CHAS |
| Country-level + projections (global) | UN WPP (cite revision year) |
| Cross-country comparison | World Bank WDI / OECD / Eurostat |
| Attitudes & social trends | Pew, GSS, Gallup |
| Consumer/lifestyle segmentation | Esri/Claritas/Experian (proprietary) |

---

## 9. The gotchas that separate pros from amateurs

- **2020 Census differential privacy.** The Census Bureau injected statistical
  noise (the TopDown algorithm) to protect confidentiality. Small geographies and
  small population groups (e.g., a single race in a single block) can be
  meaningfully off. Aggregate up before trusting small-cell counts.
- **ACS 5-year is a period average, not a year.** It's centered on the midpoint of
  its five years. Never chain *overlapping* 5-year periods (e.g., 2015–19 vs.
  2016–20) as a time series — the overlap makes the "change" mostly an artifact.
- **ACS margins of error explode at small geographies.** A tract-level estimate can
  have a MOE so wide the number is nearly useless. Always pull and report the MOE;
  consider rolling up to a larger geography.
- **Hispanic origin is an ethnicity, not a race**, in U.S. data. Hispanics appear
  across all race categories. Don't add "Hispanic" to race totals — you'll double
  count.
- **2020 race coding changed.** Improvements to the race question produced far more
  "two or more races" responses; 2010→2020 race comparisons are not clean.
- **Geographic boundaries move** between censuses (tracts split, places annex).
  Use NHGIS crosswalks for any longitudinal small-area work.
- **Group quarters distort age/sex** locally. A college town, a prison, or a large
  nursing facility warps the pyramid — separate household vs. group-quarters
  population when it matters.
- **Crude rates mislead across differently-aged populations.** Florida's crude
  death rate exceeds Alaska's largely because Florida is older. Age-standardize.
- **Median, not mean, for skewed distributions** (income, home value, rent). Means
  get dragged by the top tail.
- **WPP revisions rewrite history.** Two reports citing different WPP revisions
  will disagree on a country's 1990 population. Always state the revision year.
- **Projection ≠ prediction.** It's conditional on assumptions, dominated at the
  local level by the migration assumption (the most volatile and hardest to call).
  Present scenarios, never a single false-precision figure.
