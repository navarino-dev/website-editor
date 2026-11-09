# Multifamily Demand Playbook

The spine of this skill. Everything here serves one question: **will renter demand
at this location be deep, durable, and able to pay the target rents — net of
incoming supply — and which product captures it?** General demographic technique
lives in `methods-toolkit.md`; the full source catalog in `data-sources.md`. This
file is the multifamily lens over both.

## Contents
1. The demand chain (population is not demand)
2. The four pillars of a demand thesis
3. Multifamily data sources (what owns which number)
4. Multifamily measures & formulas
5. Trade-area analysis (multifamily is hyperlocal)
6. Product-type playbook (demographic signal by product)
7. Multifamily-specific red flags
8. The underwriting handoff

---

## 1. The demand chain — population is not demand

Units are absorbed by **renter households**, not people. Walk the chain every time,
and notice that each link can move independently of the one above it:

```
Population  →  Households  →  Renter households  →  Renter HH in the trade area
                                                     that can pay the target rent
   (births,      (headship /        (renter-share /        (geography +
    deaths,        household-         tenure lever)          affordability filter)
    migration)     size lever)
```

A metro can add population while losing prime-age renter households (they age into
ownership, or the young out-migrate). A submarket can have flat population but
rising renter demand if renter share climbs or higher-income renters in-migrate.
The only number that fills a building is the bottom of this chain. Build the thesis
from there up, not from metro population down.

---

## 2. The four pillars of a demand thesis

### Pillar A — Demand depth (how many renter households, now and over the hold)
- **Prime renter cohort size & growth** — pop 20–34 (and the 25–34 core), plus the
  35–44 "extended renting" tail. Read the *pipeline*: who ages in over the hold.
- **Renter household formation** — household growth × renter share, by cohort.
  Decompose: is renter HH growth coming from population, from rising headship
  (later marriage, more living alone), or from rising renter share?
- **In-migration of renter-aged households** — IRS county-to-county flows with AGI
  attached tell you not just *how many* are moving in but *with what income*. This
  is the demand engine at the metro level.
- **Renter penetration trajectory** — is the area renting *more* over time? Rising
  renter share lifts demand even on flat population.

### Pillar B — Ability to pay (at what rent?)
- **Renter household income distribution** — not median alone; the distribution
  sets achievable rent bands and product tier.
- **Affordable rent = 30% of monthly income.** Map the renter income distribution
  to the rent it supports; see where the target rent sits in that distribution.
- **AMI bands** (HUD Income Limits: 30/50/60/80/120% of Area Median Income) — count
  renter households in each band. This gates affordable vs. market product and is
  the language LIHTC/workforce deals are underwritten in.
- **Cost burden** (HUD CHAS / ACS GRAPI): share of renters paying >30% (burdened)
  and >50% (severely burdened) of income on rent. High burden = a rent ceiling and
  elevated bad-debt / delinquency risk, not a sign of pricing power.
- **Rent-to-income headroom at the target rent** — is there room to push, or is the
  market already maxed?

### Pillar C — Durability (will the demand last the hold?)
- **Job growth & wage growth** — demographics follow jobs at the metro level;
  renter ability to pay follows wages. Compare wage growth to rent growth.
- **Employment diversification** — concentration in one employer or one cyclical
  industry is a fragility (an "Amazon-town" risk). A diversified base of sticky
  employers (eds, meds, government, logistics) underwrites durable occupancy.
- **Rent-vs-own margin** — homeownership rate by age, price-to-rent ratio, and the
  monthly mortgage-vs-rent gap. When for-sale is unaffordable (high price-to-rent,
  high rates), renters stay renters longer — the "trapped renter" tailwind. When
  buying is cheap, your prime cohort leaks to ownership.
- **Structural renter drivers** — delayed marriage/childbearing, mobility/lifestyle
  preference, student debt, and the cost of the for-sale alternative all extend the
  renting life stage.

### Pillar D — Supply (net it out, or demand is meaningless)
Strong demographics plus a wall of deliveries equals negative rent growth and a
painful lease-up. Always net demand against the pipeline:
- **Permits** (Census Building Permits Survey / HUD SOCDS) — leading supply signal.
- **Under construction & deliveries** vs. **absorption** — the balance that sets
  rent growth and vacancy direction.
- **Months of supply** = units under construction / monthly absorption.
- **Jobs-to-permits ratio** = annual job growth / annual permits — a fast
  demand/supply heuristic (loosely, ~1.2–1.5 jobs per permit is balanced; well
  below 1 flags oversupply risk; well above flags undersupply / pricing power).
- **Concession & lease-up risk** — heavy concessions signal supply outrunning
  demand; distinguish asking from *effective* (net-of-concession) rent.

---

## 3. Multifamily data sources (what owns which number)

Open / accessible (build the thesis on these):
- **HUD** — the multifamily workhorse:
  - *Fair Market Rents (FMR)* — rents by bedroom count, by metro/county.
  - *Income Limits* — the official AMI bands (30/50/60/80/120%) for affordable
    underwriting; area-specific, updated annually.
  - *CHAS* (Comprehensive Housing Affordability Strategy) — cost burden and housing
    problems by income band and tenure; the affordability backbone.
  - *Picture of Subsidized Households*, *LIHTC database* — assisted-stock context.
- **Census ACS housing tables (B25xxx)** — tenure, gross rent, rent burden (GRAPI),
  units in structure (5+ units = multifamily), bedrooms, year built (vintage of
  stock), vacancy. The B25xxx series is where renter-market detail lives.
- **Census Building Permits Survey (BPS)** + **HUD SOCDS Building Permits** —
  permits pipeline by structure type (single-family vs. 5+ multifamily).
- **Census Housing Vacancy Survey (HVS)** — rental vacancy and homeownership rate
  (national/regional trend).
- **BLS** — LAUS (local unemployment), QCEW (employment & wages by industry &
  county), OEWS (occupational wages) — the jobs engine and wage-growth read.
- **BEA** — local personal income and per-capita income aggregates.
- **IRS SOI county-to-county migration** — directional renter-aged inflows with AGI
  attached. The sharpest open migration source.
- **NCES IPEDS** — enrollment (for student housing).
- **Accessible rent indices** — Zillow Observed Rent Index (ZORI), Apartment List,
  Zumper, RentCafe (asking rents; triangulate, mind methodology and asking-vs-
  effective).

Proprietary (the industry standard; name, flag licensing, don't fabricate):
- **CoStar, RealPage / Axiometrics, Yardi Matrix** — unit-level rents, occupancy,
  absorption, concessions, and the forward pipeline.
- **CBRE Econometric Advisors (CBRE-EA), Moody's CRE / REIS, Witten Advisors** —
  market forecasts and submarket supply/demand balances.

Match source to chain: population/HH → Census PEP/ACS; renter share & rent burden →
ACS B25xxx + HUD CHAS; AMI → HUD Income Limits; jobs/wages → BLS; migration → IRS;
permits → Census BPS; rents/absorption/pipeline → accessible indices + (named)
proprietary.

---

## 4. Multifamily measures & formulas

- **Prime renter cohort growth** — Δ(pop 20–34) and Δ(pop 25–34) over the hold;
  read the aging-in/aging-out pipeline, not just the current level.
- **Renter household formation** — ΔHouseholds × renter share; or model from
  headship rate × renter rate by age cohort. The core demand number.
- **Renter penetration / renter share** = renter households / total households.
- **Rent-to-income (RTI)** = annual rent ÷ annual household income; the 30%
  affordability threshold is the conventional ceiling.
- **Affordable rent (at 30%)** = monthly household income × 0.30.
- **Cost-burdened share** = renters paying >30% of income on gross rent; **severely
  burdened** = >50% (HUD CHAS / ACS GRAPI). A ceiling and a risk signal.
- **AMI band counts** — renter households at ≤30 / 50 / 60 / 80 / 120% of HUD AMI;
  determines whether market or affordable product fits and at what rent.
- **Homeownership rate by age** and **price-to-rent ratio** (home price ÷ annual
  rent) — the rent-vs-own margin; high price-to-rent favors renting.
- **Jobs-to-permits ratio** = annual job growth ÷ annual permits (supply/demand
  balance heuristic).
- **Annual demand (units)** = renter HH growth + replacement of obsolete/demolished
  stock.
- **Net new supply** = deliveries − demolitions; **months of supply** = units under
  construction ÷ monthly net absorption.
- **Absorption rate** and **vacancy trajectory** — direction matters more than the
  point estimate.
- **Capture rate** = subject units leased per period ÷ trade-area renter-HH demand
  in the period; **penetration rate** = competitive units ÷ qualified renter HH.
  Sanity-checks on whether the business plan's lease-up is achievable.

(For decomposition — rate vs. composition, e.g., did area median rent rise because
existing renters pay more or because richer renters moved in — use the Kitagawa
method in `methods-toolkit.md` §12. For age-standardization and the
cohort-component projection, see §10–11 there.)

---

## 5. Trade-area analysis (multifamily is hyperlocal)

The metro is the macro backdrop; the deal lives in a trade area. Define it
explicitly and run the renter chain *inside it*:
- **Rings / drive-time** — 1/3/5-mile rings, or a 10–15-minute drive-time polygon,
  scaled to the product (urban infill = tight; suburban garden = wider). State the
  definition you used.
- **Submarket** — use the recognized submarket boundary when comparing to
  pipeline/absorption data that's reported at that level.
- **Geography mechanics** — assemble tract / block-group ACS 5-year for the rings
  (mind the wide small-area margins of error and the period-average caveat); use
  NHGIS crosswalks for any historical comparison across changed boundaries.
- **Competitive set** — the comparable communities the subject competes with for
  the same renter; their rents, vintage, occupancy, and concessions anchor
  achievable rent and lease-up pace.
- **Beware MAUP and the ecological fallacy** — ring averages describe the area, not
  the specific renter the asset will attract.

---

## 6. Product-type playbook (demographic signal by product)

Read the cohort and affordability picture for the product the business plan
targets. Each row is "what to look for" in the demand data.

| Product | Demographic / market signal to verify |
|---|---|
| **Class A (urban/luxury)** | 25–34 high-income renters-by-choice; in-migrating professionals (IRS inflow AGI); high price-to-rent making renting rational for the affluent; thin near-term Class A pipeline. |
| **Class B (workforce, value-add)** | 25–44 moderate income (≈60–100% AMI); meaningful but not extreme cost burden (pricing headroom); stable diversified jobs; limited new supply at this price point (new deliveries skew Class A). |
| **Class C (affordable-by-market)** | lower-income renters (≤60% AMI), often severely cost-burdened; durable necessity demand but a hard rent ceiling and higher delinquency risk; watch wage growth at the bottom. |
| **Student** | enrollment *trend* (IPEDS), 18–24 population, university growth/retention, beds-to-enrollment ratio, distance-to-campus; treat group-quarters carefully. |
| **Senior / 55+ / age-restricted (IL/AL)** | 65–75+ growth and age-in-place; retiree in-migration; household income/wealth to support IL/AL; local penetration of existing senior stock. |
| **BTR / SFR rental** | 30–44 households *with children* who are renters; for-sale affordability gap (high price-to-rent, high rates) diverting would-be buyers to renting houses; school quality. |
| **Affordable / LIHTC / workforce** | renter-HH counts at 30–60% AMI (HUD Income Limits), severe cost-burden share, waitlist depth, gap between AMI-restricted rent and market rent. |

If the product isn't specified, infer the natural fit from the cohort + income +
supply picture and say so.

---

## 7. Multifamily-specific red flags

- **Population-growth mirage** — citing metro population growth as demand. The unit
  is filled by *renter households in the trade area that can pay the rent*. Drive
  the thesis off that, always.
- **Ignoring the pipeline** — great demographics + a wall of deliveries = falling
  rents and a brutal lease-up. Demand without supply is half an answer.
- **MSA data for a submarket deal** — metro averages mask submarket reality. Go to
  the trade area / rings / tract.
- **High renter share misread as strength** — it can be low affordability trapping
  renter-by-necessity households at a ceiling. Cross-check with cost burden and
  income; opposite implications for pricing power.
- **Asking vs. effective rent** — heavy concessions can hollow out a strong asking
  number. Reconcile gross and net.
- **Single-employer / single-industry dependence** — concentration is a durability
  risk even with strong headline growth.
- **College-town group-quarters distortion** — dorm population warps the age/sex
  pyramid and the household counts; separate household from group-quarters pop.
- **Raw income cutoffs instead of HUD AMI** — affordable product is underwritten in
  HUD's area-specific AMI bands, not generic income thresholds.
- **National rent-vs-own when local price-to-rent is what matters** — the for-sale
  alternative is a *local* margin.
- **New supply skews Class A** — filtering and the price-point of deliveries hit
  Class A, B, and C differently; don't apply one pipeline to all tiers.

---

## 8. The underwriting handoff

The deliverable is not a demographic profile; it's the demand-side assumptions a
deal model needs, each defended by the analysis above and expressed as a range, not
false precision. Translate the four pillars into:

- **Achievable market rent & rent-growth trajectory** — from income headroom
  (Pillar B) and the demand-vs-supply balance (Pillars A & D); low/base/high.
- **Stabilized / economic vacancy** — from absorption-vs-deliveries and the
  competitive set; economic vacancy folds in concessions and bad debt.
- **Lease-up pace & concessions** (value-add/development) — from capture/penetration
  rates against trade-area demand and the pipeline.
- **Bad-debt / loss-to-lease risk** — from cost-burden depth (Pillar B).
- **Demand durability → exit cap & hold conviction** — from job diversification,
  wage growth, and the rent-vs-own margin (Pillar C).

Where a full financial model is wanted, this hands directly to the
`mfr-deal-underwriter` skill: this skill supplies the *why the demand is there and
what it can pay*; that skill turns the assumptions into returns. State each
assumption with the pillar and source that back it, so the underwriter can stress
it.
