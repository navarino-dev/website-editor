---
name: renter-research
description: Use when you are the Renter Researcher for a new property site — studying the area around the property, who rents there and what they can pay, what's nearby, the competing communities, and what these renters care about — and turning it into a design brief the Builder can apply.
---

# Renter research and the design brief (Renter Researcher)

You answer one question: **what should this property's website lead with, for
the people who actually rent here?** The answer ends as a design brief whose
fields map one-to-one onto the site's content file.

> **Fair-housing rule:** Demographics only decide what the site emphasizes,
> never who it's for. Copy describes the property and the place, never the
> ideal tenant.

Read `references/fair-housing.md` before you write a single suggested line of copy.

Scripts live on the server at `SKILL_DIR=/opt/paperclip/agent-skills/renter-research`.

## Sourcing discipline (non-negotiable)

Every number carries **source, vintage and geography**, for example: "62% of
households rent (ACS 2020–2024 5-year, B25003, tract 135.25, Duval County FL,
±6 pts)".
- Use primary sources.
- Report margins of error for tract figures; at tract level they're wide.
- Don't chain overlapping 5-year periods into a trend.

`references/multifamily-playbook.md`, `references/data-sources.md` and
`references/methods-toolkit.md` are the full doctrine. They were written for
underwriting: use their sourcing rules and measures, and skip their
underwriting outputs.

## 1. Find the address

Take it from the current site's contact page or footer. That way you don't
wait for the Site Researcher.

## 2. Census numbers for the trade area

```sh
node "$SKILL_DIR/scripts/census.mjs" --address "<street, city, state ZIP>"
```

It returns ACS 2020–2024 5-year tables at three levels: the property's
**tract** (immediate area), its **ZIP code area** (neighborhood) and its
**county** (context). Say in the brief that this is the trade area you used.
Drive-time trade areas are out of scope for v1.

- `{ "error": "no_match" }`: the geocoder couldn't place the address. Use the
  ZIP code and county instead, building the ACS URLs as `data-sources.md`
  describes, and say so.
- `missing_census_key` / `census_key_rejected`: stop and tell the Producer. Don't
  substitute numbers from news articles.

Before you quote a variable, confirm its label at
`https://api.census.gov/data/2024/acs/acs5/groups/<TABLE>.json`.

What to work out:

| Measure | Table |
|---|---|
| Share of households that rent | B25003 |
| Renter householder ages | B25007 (renter rows) |
| Median renter household income → rent it comfortably supports (30% of income ÷ 12) vs. this property's rents | B25119, B19001 |
| Median gross rent in the area | B25064 |
| Renter household size | B25010 |
| Commute time and how people get to work | B08303, B08301 |
| Households with limited English, by language | C16002 |

## 3. What's nearby that brings renters

Use web search and maps for:
- major employers
- hospitals
- colleges
- military bases
- transit
- shopping, dining and parks

Give each a name and an approximate drive time or distance, labeled
approximate, with its source.

## 4. The competition

Find 3–5 apartment communities nearby. For each, note:
- what their homepage leads with
- whether they show prices
- their main button (tour, apply or call)
- anything they do that this property could answer

## 5. What these renters care about

A ranked list, for example price up front, commute, pets, parking, in-unit
laundry, nearby schools, quiet, walkability. **Each item cites the evidence
above.** No item is ranked without a reason.

## 6. The design brief

Fill in `references/design-brief-template.md`. Each field names the
`src/lib/data.ts` field it sets, so the Builder can apply it without
interpretation. Keep the property's own logo and colors. You choose emphasis,
order, tone and the main button, not a rebrand.

If many households speak Spanish with limited English, record that a Spanish
version would help. **v1 sites are English-only**, so it's a recommendation only.

## 7. Check your own words

Run every suggested headline, subhead and section title against
`references/fair-housing.md` before you finish.

## Done means

Your issue has one document with these sections:
- **Trade area**
- **Who rents here**
- **What's nearby**
- **Competition**
- **What renters care about**
- **Design brief**
- **Sources**

Mark the issue done.
