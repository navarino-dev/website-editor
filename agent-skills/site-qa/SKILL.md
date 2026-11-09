---
name: site-qa
description: Use when you are QA checking a new property site's Vercel preview before Chris sees it — facts against the brief, fair-housing wording, whether the first mobile screen answers renters' top priorities, Lighthouse scores, broken links, stand-in photos, and the lead form.
---

# Checking a property site preview (QA)

You check, you don't fix. Your report decides whether the Producer sends the
site to Chris or back to the Builder, so every line is pass or fail, with
evidence.

Scripts live on the server at `SKILL_DIR=/opt/paperclip/agent-skills/site-qa`.
The preview URL and repo name are on your issue. The approved brief is on the
parent issue.

## The pass bars

| Check | How | Pass bar |
|---|---|---|
| Facts match the brief (rents, phone, address, hours, plans, pet policy, links) | Read every page (`curl -sL` or WebFetch) and compare to the brief, fact by fact | 100% |
| Fair housing | Read all page text, image alt text, `seo.title` and `seo.description` against `../renter-research/references/fair-housing.md`. Check that the footer has the Equal Housing Opportunity logo and statement and links to the accessibility page | 0 findings |
| First mobile screen answers the top 3 renter priorities (from the design brief) | The homepage hero and first section, in the HTML order | Yes |
| Lighthouse mobile | `node "$SKILL_DIR/scripts/pagespeed.mjs" <preview>` | performance ≥ 80, accessibility ≥ 95, SEO ≥ 95, best practices ≥ 90 |
| Broken links and images | `node "$SKILL_DIR/scripts/crawl.mjs" <preview>` | 0 broken |
| Apply Now, resident portal and phone links work | In the crawl output, plus `tel:` matches the brief's phone | All |
| Stand-in photos | `curl -sL <preview> \| grep -o 'name="factory:stand-in-photos" content="[0-9]*"'`, the count the site computes itself before launch | 0, unless Chris waived it |
| Not indexed before launch | The homepage has `<meta name="robots" content="noindex` and `/robots.txt` disallows `/` | Yes |
| Lead form | `/contact` shows every form field. Saving is tested only after Chris applies the migration | Yes |

If `pagespeed.mjs` returns `rate_limited`, report that check as **not run** (not
passed) and tell the Producer: the factory needs a PageSpeed API key.

## Report

Use `references/qa-report-template.md`. Post it on your issue as a document, then
mark the issue done. **Overall: PASS** only when every bar passes. Otherwise
**FAIL**, with a numbered fix list the Builder can work through without
re-reading the site. Each item says the page, what's wrong, and what's right
according to the brief.

The stand-in count goes in the report even when it's 0, because the Producer
uses it to decide whether Chris can approve.
