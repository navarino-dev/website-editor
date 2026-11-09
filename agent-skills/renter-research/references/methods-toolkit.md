# Methods & Measures Toolkit

The analytical instruments. The skill of using them well is mostly knowing *which*
one a question calls for and *what it hides*. Each entry: what it is, the formula,
when to use it, and the trap. Pull these in Workflow step 5.

## Contents
1. Age & sex structure
2. Fertility
3. Mortality & longevity
4. Population change & decomposition
5. Migration
6. Households & family formation
7. Income, wealth & inequality
8. Education & labor
9. Segregation, diversity & concentration
10. Standardization (the great equalizer)
11. Projection: the cohort-component method
12. Decomposition methods
13. Spatial analysis caveats

---

## 1. Age & sex structure

- **Population pyramid** — age × sex distribution. Read its *shape*: a wide base =
  high fertility/young; a barrel = stable/aging; a top-heavy or inverted shape =
  sustained low fertility, often with labor-force and pension stress. Bulges and
  notches encode history (baby booms, wars, migration waves of a single cohort).
- **Median age** — half above, half below. The fastest one-number read on aging.
- **Sex ratio** — males per 100 females. Skews flag migration (labor in-migration
  is often male), group quarters, or differential mortality at older ages.
- **Dependency ratios:**
  - Youth: (pop 0–14) / (pop 15–64) × 100
  - Old-age: (pop 65+) / (pop 15–64) × 100
  - Total: (0–14 plus 65+) / (15–64) × 100
  Use to gauge the burden on the working-age population. *Trap:* the 15–64 bracket
  is a crude proxy for "working" — students, early retirees, and non-participants
  break it; pair with the actual labor-force-participation rate.

## 2. Fertility

- **Crude Birth Rate (CBR)** = births / total population × 1,000. *Trap:* sensitive
  to age structure — nearly useless for comparing differently-aged populations.
- **Age-Specific Fertility Rate (ASFR)** = births to women age *a* / women age *a*.
- **Total Fertility Rate (TFR)** = sum of ASFRs across reproductive ages (×5 if
  five-year groups) — the expected lifetime births per woman *if* current
  age-specific rates held. The standard fertility measure. **Replacement ≈ 2.1** in
  low-mortality settings. *Trap:* TFR is a *period* synthetic measure; it can be
  depressed or inflated by tempo effects (women shifting the timing of births) and
  isn't the completed fertility of any real cohort.
- **General Fertility Rate (GFR)** = births / women 15–49 × 1,000. A middle ground
  between CBR and TFR.

## 3. Mortality & longevity

- **Crude Death Rate (CDR)** = deaths / population × 1,000. *Trap:* dominated by
  age structure (an old population has a high CDR even if healthy). Age-standardize
  before comparing.
- **Age-Specific Death Rate (ASDR)** and the **life table**, which yields:
  - **Life expectancy at birth (e₀)** and at other ages (e.g., e₆₅).
  - **Infant Mortality Rate (IMR)** = infant deaths (<1 yr) / live births × 1,000 —
    a sensitive development indicator.
- **Age-standardized mortality rate** — see §10; the only fair cross-population
  comparison.

## 4. Population change & decomposition

The master identity — internalize it:

```
P(t+1) = P(t) + Births − Deaths + In-migration − Out-migration
       = P(t) + Natural Increase + Net Migration
```

- **Natural increase** = births − deaths. A population can grow on migration while
  natural increase is negative (or vice versa) — always split the two; they have
  different policy and durability implications (migration can reverse fast; an aged
  age-structure is sticky).
- **Components-of-change table** — for any place over any period, show natural
  increase and net migration separately. This single table answers most "why is it
  growing/shrinking" questions and is the heart of the "What's driving it" report
  section.
- **Growth rate** — prefer the exponential/continuous form for compounding:
  r = ln(P₂/P₁) / t. **Doubling time ≈ 70 / (r in %)** as a quick mental check.

## 5. Migration

- **Gross vs. net:** in-migrants, out-migrants, **net** = in − out, **gross** = in +
  out. A place with net zero migration but huge gross flows (high churn) behaves
  very differently from a truly static one.
- **Migration efficiency / effectiveness** = net / gross. Near 1 = a strong
  one-directional draw; near 0 = lots of churn, little net change.
- **Directional flow analysis (IRS SOI)** — rank origin and destination counties;
  attach the income of movers (in-migrant AGI vs. out-migrant AGI) to see whether a
  place is gaining or losing income, not just people. This is where migration
  analysis gets genuinely sharp.
- *Trap:* match the source to the concept — PEP gives net only (a residual); IRS/
  ACS give directional gross. Don't compare a net figure from one to a gross figure
  from another.

## 6. Households & family formation

Demand for housing, goods, and services tracks *households*, not just people.

- **Headship rate** = householders age *a* / population age *a*. The hinge variable
  for household projections: the same population produces more households if
  headship rises (later marriage, more living alone).
- **Average household size** = household population / households. Long secular
  decline in rich countries → more housing units needed per capita.
- **Household formation** — change in number of households; decompose into the
  population-growth component vs. the headship/size-change component.
- **Family vs. nonfamily; family type** (married-couple, single-parent, living
  alone). Drives unit size and tenure demand.
- *Trap:* don't infer household demand from population growth alone — shifting
  headship and household size can move demand sharply with flat population.

## 7. Income, wealth & inequality

- **Median over mean** for income/value/rent — the distribution is right-skewed and
  the mean is dragged by the top tail.
- **Real vs. nominal** — always deflate cross-year comparisons with CPI (or a
  regional price parity for cross-place comparison; BEA publishes RPPs).
- **Which income unit:** household vs. family vs. per-capita vs. equivalized. They
  differ; state which you're using. Equivalence scales adjust for household size.
- **Distribution measures:** quintile/decile shares; **Gini coefficient** (0 =
  perfect equality, 1 = maximal inequality); ratios like 90/10 or 80/20.
- **Poverty:** the **Official Poverty Measure** (thresholds × cash income) vs. the
  **Supplemental Poverty Measure (SPM)** (adds in-kind benefits and taxes, adjusts
  for local cost of living) — the SPM is usually the better picture; name which
  you're citing.
- *Trap:* a rising area median income can reflect *who moved in/out* (composition),
  not existing residents getting richer — decompose (see §12).

## 8. Education & labor

- **Educational attainment** — share with bachelor's+ etc.; a strong correlate of
  income, migration, and fertility. Track by cohort, not just cross-section.
- **Labor-Force Participation Rate (LFPR)** = labor force / civilian
  noninstitutional pop 16+.
- **Employment-population ratio** = employed / population — often more informative
  than the unemployment rate (which excludes the discouraged who've left the force).
- **Unemployment rate (U-3)** vs. **U-6** (adds underemployed and marginally
  attached) — cite U-6 when slack matters.

## 9. Segregation, diversity & concentration

- **Index of Dissimilarity (D)** — the share of one group that would have to move to
  achieve an even distribution across areal units. 0 = perfectly integrated, 1 =
  complete segregation. The standard segregation measure. *Trap:* it's a measure of
  *evenness*, not *contact*.
- **Isolation / exposure indices** — the probability a member of group A shares a
  unit with group A (isolation) or group B (exposure) — captures *contact*, which D
  misses.
- **Entropy / Theil index** — multi-group segregation, decomposable across
  geographic levels.
- **Diversity index** (Simpson: 1 − Σpᵢ², or Shannon entropy) — probability two
  random residents differ in group.
- **Location Quotient (LQ)** = (local share of group) / (reference-area share). LQ >
  1 = over-represented locally. Quick concentration read for any subgroup or
  industry.

## 10. Standardization (the great equalizer)

When comparing rates across populations with different age structures (mortality,
fertility, disease, anything age-sensitive), crude rates lie. Standardize:

- **Direct standardization** — apply each population's age-specific rates to a
  *single common standard* age structure. Gives "what the rate would be if both
  populations had the same age mix." Use when age-specific rates are reliable.
- **Indirect standardization** — apply a standard set of age-specific rates to each
  population's actual age structure; yields the **Standardized Mortality Ratio
  (SMR)** = observed / expected. Use when local age-specific rates are noisy
  (small populations).

If you take one technique from this file into every age-sensitive comparison, make
it this one. Comparing crude rates across differently-aged places is the single
most common way serious-looking analysis goes wrong.

## 11. Projection: the cohort-component method

The workhorse of population projection. Do not straight-line a total population.
Instead, project each age-sex cohort forward and roll the components:

1. **Survive** each cohort forward using age-specific survival rates (from a life
   table) → it ages into the next group with some attrition.
2. **Add births** by applying age-specific fertility rates to women of each
   reproductive-age cohort; split newborns by sex ratio at birth; survive them
   through the interval.
3. **Add net migration** by age and sex.
4. Repeat per interval to the horizon.

State the three assumption sets — **fertility, mortality, migration** — explicitly,
and run **low / medium / high** scenarios. At the *local* level, migration
dominates the uncertainty and is the hardest to call, so vary it most. Never
present a single-line local projection as if it were known.

## 12. Decomposition methods

When a rate changes between two times or differs between two places, split the
change into "the rate genuinely changed" vs. "the composition changed":

- **Kitagawa decomposition** — partitions a difference in a crude/overall rate into
  a **rate effect** (age-specific rates differing) and a **composition effect** (age
  structure differing). The rigorous version of "is median income up because people
  got richer or because the mix of people changed?"
- More generally, any aggregate measure that's a weighted average can be decomposed
  into within-group change and between-group (compositional) shift. Reach for this
  whenever an aggregate moves and the cause is ambiguous — which, with demographics,
  is most of the time.

## 13. Spatial analysis caveats

- **Modifiable Areal Unit Problem (MAUP)** — results depend on how you draw and
  scale the boundaries. The same underlying data can show a relationship at the
  county level that vanishes or reverses at the tract level. Report the level you
  used and, where it matters, check robustness at another.
- **Ecological fallacy** — a correlation between *area averages* does not hold for
  *individuals* within the areas. "Areas with more immigrants have higher incomes"
  does not mean immigrants have higher incomes.
- **Spatial autocorrelation** — nearby areas resemble each other (Moran's I, LISA
  for local clusters). Treating adjacent units as independent overstates certainty;
  flag clustering when you see it.
- **Edge effects & commuting** — administrative boundaries cut through real human
  geographies. A county's daytime population (with commuters) can differ wildly from
  its residential population; pick the one the decision needs.
