# Website Creator Factory — Design

**Date:** 2026-11-09
**Status:** Draft for Chris's approval
**Where it runs:** the existing production Paperclip instance (`root@5.161.125.124`, `/opt/paperclip`), as a second company next to Navarino Property Management, LLC.

Marking convention: **[Chris]** = decided by Chris in conversation. **[Accepted]** = proposed by Claude, Chris said it was fine. **[Claude's call]** = decided while writing this; Chris can overrule.

---

## 1. Intent

New property websites are built by hand today: Chris saves the property's current website, rebuilds it as a Next.js site, wires the lead form to Supabase, and deploys it on Vercel. Each one comes out a little different. Stonemont keeps its code at the repo root while Seaside and Palazo use `src/`, and the Navarino Editor's skills already carry a table to cope with that.

The Website Creator Factory turns this into a crew job. Chris gives the crew a property's current website. The crew:

1. reads that site and writes down every fact on it
2. studies the area and the people who rent there, and decides what the new site should lead with
3. builds a new standalone site from one shared template, tuned to those renters
4. checks it
5. hands Chris a preview to approve

Once Chris approves it, the site becomes a project in the Navarino company, and the existing Editor and Reviewer maintain it from then on.

**What success looks like:** Chris drops in a URL and gets back a correct, renter-focused, fair-housing-clean preview site after three short approvals. The Navarino Editor can maintain every factory site the same way.

## 2. Goals, non-goals, anti-goals

**Goals**
- One request (the current site's URL) produces a reviewed preview site, with three approval points for Chris. [Accepted]
- Every factory site starts from one template repo with the same structure and the same content file. [Accepted]
- Design and copy follow research on the area, its renter demographics, and what matters to tenants there. [Chris]
- The brief reports who the current domain is registered to and where it is hosted. [Chris]

**Non-goals**
- Switching the domain or DNS. Chris does this. [Chris]
- Asking PMs or regional managers for photos. Chris does this. [Chris]
- The `navarino-sites` engine. Factory sites are standalone repos. [Chris]
- Moving existing sites onto the template.
- Spanish or other second-language versions in v1. The research may recommend one, but v1 sites are English-only. A later project would add it to every factory site at once. [Chris]
- Giving PMs access to the factory company.
- Automatic hand-off into the Navarino company (v1 is a manual step; see §6.7).

**Anti-goals** (a failure even if everything technically works)
- A generic site that ignores who rents in the area.
- Copy or photos that state or imply a preferred kind of tenant (Fair Housing Act).
- Wrong facts going live, such as rent, phone, address, pet policy or office hours.
- The factory slowing down or breaking the live Navarino Editor on the shared server.
- Factory sites drifting into different structures again.

## 3. Constraints (verified 2026-11-09)

**The server**
- Hetzner VPS with 3 vCPU and 3.7 GiB RAM. About 1.5 GiB is free, and 1.7 GiB of the 4 GiB swap is already used.
- The Paperclip server container idles at about 720 MiB and peaked at **2.3 GiB** during agent runs.
- Disk is 87% used (9.9 GB free), and 39 GB of that is Docker build cache that can be cleared.
- The factory shares all of this with the live Navarino agents.

**The server image**
- It has `curl`, `wget`, `git`, `gh`, `jq`, `python3`, `node`, `npx` and `ripgrep`.
- It has no Chromium or Playwright, and no `whois` or `dig`.

**GitHub**
- The server's `GITHUB_TOKEN` authenticates as `navarino-dev`. It is a fine-grained token.
- It can see every `navarino-dev` repo (25 checked), so it appears to cover all repositories, including new ones.
- **Whether it can create repositories is still unverified.** Creating the template repo (§8.1) is the first test. If it can't, see §8.4.

**Vercel**
- There is no Vercel token on the server yet. The factory gets one (§8.4). [Chris]
- The Vercel team is `navarino-props-projects`.
- The deploy watch reads Vercel's commit statuses through GitHub.
- New Vercel projects have so far been created by hand.
- **Preview URLs are public.** A Seaside preview returned HTTP 200 without logging in, so QA can reach them.

**Paperclip behavior**
- **Safety gate:** every issue a user creates, and every comment a user posts, is scored by the safety gate in every company (`server/src/routes/issues.ts` around line 3594). Complex requests are held until an admin approves them.
- **Upload limit:** the per-company upload limit defaults to 10 MB per file and can be raised to 1 GB (`companies.attachment_max_bytes`).
- **Company scoping:** agents and their API keys only work inside their own company. Factory agents cannot create projects in Navarino.
- **Board approvals:** agents can ask the board to approve something through `POST /api/companies/{id}/approvals` with `type: request_board_approval`. The requesting agent is woken when the board decides.

**The existing site pattern**
- The standalone sites (Palazo Townhomes, Ortega Village, Lake Colonial Park, Seaside, Stonemont, Depot Village) use Next.js 16, Tailwind 4, shadcn and Supabase.
- All of their content lives in `lib/data.ts` or `src/lib/data.ts`.
- They share the same pages: home, amenities, floor plans, gallery, neighborhood, contact and residents. Ortega Village also has accessibility, privacy, disclaimer and do-not-sell pages.
- Leads go to `<schema>.contact_submissions` in the shared Portfolio-Leads Supabase project. The leasing app, n8n alerts, the data layer and the portal all read from there.

**How Navarino's agents are set up**
- Adapter `claude_local`, model `claude-sonnet-4-6`.
- Instructions live in `/opt/paperclip/agent-instructions/*.md` (tracked in the repo's `agent-instructions/`).
- Custom skills come from the repo's `agent-skills/` folder and are loaded as company skills.

## 4. The company

[Claude's call unless marked]

| Setting | Value |
|---|---|
| Name | Website Creator Factory |
| Issue prefix | `WEB` (Paperclip derives it from the first three letters of the name) |
| Members | Admin Dev and Chris, both owners. No PMs. |
| Upload limit | 100 MB per file, so photographers' originals fit |
| Budget | No cap at first, matching Navarino. The Producer reports each site's AI cost at hand-off. Revisit after the first two sites. |
| Safety gate | Off for this company (see §8) |
| Secrets | `VERCEL_TOKEN` for the `navarino-props-projects` team (Builder, QA) [Chris]. A factory-only `GITHUB_TOKEN` (Builder), needed because the shared token can't create repos. `CENSUS_API_KEY` (Renter Researcher) and `PAGESPEED_API_KEY` (QA), because both services now require keys. All are factory company secrets. Every factory agent also has the server's own `DATABASE_URL`, `BETTER_AUTH_SECRET`, `OPENAI_API_KEY` and shared `GITHUB_TOKEN` blanked in its env (final review). |

## 5. The crew (5 agents) [Accepted]

All agents use the `claude_local` adapter with the same model as Navarino's agents. Upgrading the model is a separate decision. Each agent's instructions go in `agent-instructions/factory-<agent>.md`.

| Agent | Reports to | Job | Main outputs |
|---|---|---|---|
| **Producer** (lead) | — | Takes the request, asks Chris about photos, creates and orders the subtasks, raises the three approvals, chases what's missing, writes the hand-off packet | Subtasks, approvals, hand-off packet |
| **Site Researcher** | Producer | Reads every page of the current site and checks the domain | Site brief (§7.1) and a stand-in photo set |
| **Renter Researcher** | Producer | Studies the area, its renters and the competition, and turns that into design decisions | Renter research and design brief (§7.2) |
| **Builder** | Producer | Creates the repo from the template, fills in the content, applies the brand and the design brief, adds the lead-form migration, gets a Vercel preview, fixes what QA finds | Repo, preview URL |
| **QA** | Producer | Checks the preview against both briefs, the fair-housing rules and the quality bar (§9) | QA report: pass, or a list of fixes |

The Site Researcher and Renter Researcher work in parallel.

There is no separate Designer. The site keeps the property's logo and colors with a modern layout, so the Builder does the design work, guided by the design brief. [Accepted]

## 6. The flow

```
Chris creates "New site: <Property>" with the current site's URL
 │
 ├─ Producer asks: "Do you have photos for this property?"
 │    ├─ yes → Chris attaches them to the request
 │    └─ not yet → build with stand-ins; Producer posts the shot list for Chris to forward
 │
 ├─ Site Researcher ──┐  (in parallel)
 ├─ Renter Researcher ┘
 │
 ├─ ✋ Approval 1: the brief (facts + renter research + design brief + domain sheet)
 │
 ├─ Builder: repo + homepage only → preview
 ├─ ✋ Approval 2: the homepage
 │
 ├─ Builder: every page → preview ⇄ QA (fix loop, at most 3 rounds, then escalate to Chris)
 ├─ ✋ Approval 3: the full preview (blocked while stand-in photos remain, unless Chris waives)
 │
 └─ Producer: hand-off packet → Chris adds the site to Navarino → Chris switches the domain whenever ready
```

### 6.1 Intake
- **The request.** Chris creates one issue in the factory titled `New site: <Property name>`, with the current site's URL in the description. That issue is the parent of everything that follows.
- **The photo question.** The Producer's first comment asks whether photos are available. [Chris]
  - If yes, Chris attaches them to the parent issue.
  - If not, the Producer marks the issue "waiting on photos" and posts a shot list Chris can forward to the PM. [Accepted] The shot list covers exterior, entrance and signage, the pool, the clubhouse and gym, other amenities, and the kitchen, living room, bedroom and bath for each floor plan.

### 6.2 Research
The Producer creates two subtasks at once, one for each researcher. Their outputs are described in §7.

### 6.3 Approval 1: the brief
- **What's shown.** The Producer combines both outputs into one document on the parent issue. It then raises a `request_board_approval` whose summary lists the facts most likely to be wrong (rents, phone, address, pet policy, office hours) and the design brief's main calls.
- **If Chris rejects or edits.** The relevant researcher revises the brief, and the Producer asks again.

### 6.4 Homepage
- **What gets built.** The Builder creates the repo from the template (§8.1) and creates its Vercel project with the factory token. It applies the brand and the design brief and builds the homepage only. It then pushes and waits for the Vercel preview. Chris has no manual step here. [Chris]
- **Approval 2.** The Producer raises an approval with the preview link. Settling the look on one page is cheaper than reworking eight. [Claude's call]

### 6.5 Full site and QA
- **Building the rest.** The Builder fills in every page and adds the lead-form migration (§8.3).
- **QA loop.** QA reviews the preview. Fixes go back to the Builder. After 3 rounds without a pass, the Producer escalates to Chris.
- **Photos arriving.** If Chris attaches photos at any point, the Producer wakes the Builder to swap them in. The Builder makes web versions of each photo (max 2560px wide, WebP, location data and other metadata removed). Originals are never committed to the repo.

### 6.6 Approval 3: the preview
- **What's shown.** The approval includes the preview link, the QA report, the domain sheet and a short "what changed from the brief" note.
- **Photo gate.** The Producer won't raise this approval while stand-in photos remain, unless Chris has said in the thread that he waives that. [Accepted]

### 6.7 Hand-off (manual in v1) [Claude's call]
Factory agents can't create projects in Navarino. Instead, the Producer posts a hand-off packet with everything needed to add the site to Navarino as a project:
- repo URL
- default branch `main`
- workspace strategy `worktree_per_issue`
- Editor as the lead agent
- preview URL
- cost of the build
- what's still open

Chris (or Admin Dev) creates that project in the Navarino UI. Chris fills in the production URL after the domain switch. The Producer then marks the factory request done, and the Builder deletes the site's working copy on the server to free disk space.

## 7. What the researchers produce

### 7.1 Site brief (Site Researcher)
**How the site is read**
- The researcher fetches every page of the current site, with `curl` for raw HTML and images, and WebFetch for reading.
- It records each fact with the page it came from.

**Facts**
- name, address, phone, email, office hours
- floor plans (name, beds, baths, sq ft, starting rent)
- community and apartment amenities
- pet policy, parking, utilities, fees
- neighborhood text
- reviews quoted on the site
- outside links: Apply Now, resident portal, Rent Manager
- the property's Rent Manager ID, if it can be found

**Brand**
- logo files, main colors (hex), fonts

**Photo inventory**
- every image on the site, downloaded and labeled by what it shows, to use as stand-ins

**Domain & hosting** [Chris] (read-only lookups)
- **Registrar, creation date and expiry date**, from RDAP (`https://rdap.org/domain/<domain>`).
- **Who the domain is registered to.** If privacy protection hides the owner, the sheet says so and lists any clues instead.
- **DNS provider and name servers**, from DNS-over-HTTPS (`https://dns.google/resolve`).
- **Current website platform** (RentCafe/Yardi, Entrata, G5, Rent Manager, AppFolio, Wix, WordPress, …), worked out from the page's code and headers, with the evidence that gave it away.

### 7.2 Renter research and design brief (Renter Researcher) [Chris]

**The area studied**
- Default: the census tracts within about a 10–15 minute drive of the property. The brief states exactly which area it used.
- Built on Chris's existing `demographic-researcher` skill, adapted from underwriting to "what should this website lead with". Its sourcing rules carry over: every number names its source, year and geography, and uses Census ACS 5-year data (`api.census.gov`, no key needed at this volume) or another primary source.

**Who rents here**
- share of households that rent
- renter age groups and household sizes
- household income, and the rent that income comfortably supports compared with this property's rents
- commute times and how people get to work
- languages spoken at home, especially the share of Spanish-speaking households with limited English

**What's nearby that brings renters**
- big employers, hospitals, colleges, military bases, transit, shopping and dining, each with drive time

**The competition**
- 3–5 nearby apartment communities: what their websites lead with, whether they show prices, and their main button

**What matters to these renters**
- a ranked list (for example: price up front, commute, pet friendliness, parking, in-unit laundry, nearby schools, quiet, walkability)
- each item backed by the data above

**Design brief**
- the homepage headline angle and what the first screen shows
- homepage section order
- which amenities and photos lead
- tone of the copy
- the main button (schedule a tour, apply, or call)
- whether rents show on the site
- whether a Spanish version would be worth having (recorded as a recommendation only; v1 doesn't build it) [Chris]
- accessibility needs, such as larger text and a simpler layout

**Fair-housing rule** [Accepted]
- **Demographics only decide what the site emphasizes, never who it's for.** Copy describes the property and the place ("8 minutes to Mayo Clinic", "two parks within a mile"). It never describes the ideal tenant ("perfect for young professionals", "great for families", "quiet adult community").
- **The research document itself never goes on the site.**

## 8. Platform and code changes

### 8.1 Site template [Claude's call]
**The repo**
- New GitHub template repo: `navarino-dev/property-site-template`.
- **Base:** Palazo Townhomes (the newest standalone site: Next.js 16.3, `src/` layout, three Supabase migrations).
- **Plus:** Ortega Village's accessibility, privacy, disclaimer and do-not-sell pages.

**Content**
- All content lives in one typed file, `src/lib/data.ts`, validated with zod.
- The file's shape follows the `navarino-sites` `ContentSchema` (theme, palette, hero, section order, amenities, neighborhood places, floor plans, contact, Rent Manager IDs, lead schema). That keeps a future move onto the engine mechanical, even though it isn't planned.

**Look**
- The look is set by design tokens (colors, fonts, hero layout) plus the homepage section order from the data file. This is so the design brief can be applied without editing components.

**Every factory site includes**
- the Equal Housing Opportunity logo and statement in the footer
- an accessibility page
- `sitemap.xml` and `robots.txt`
- per-page metadata
- schema.org `ApartmentComplex` data
- a no-index flag that stays on until launch

**Navarino Editor**
- Its `property-site-changes` skill gets a row for template sites.

### 8.2 New and reused skills (in `agent-skills/`)

**New**

| Skill | Used by | Covers |
|---|---|---|
| `factory-intake` | Producer | The flow above, the approvals, the shot list, the hand-off packet |
| `site-brief` | Site Researcher | How to read the current site, plus the domain and platform lookups |
| `renter-research` | Renter Researcher | Adapted from `demographic-researcher`, plus the design-brief format and the fair-housing rule |
| `property-site-build` | Builder | Starting from the template, applying the brief, preparing photos, the lead-form migration |
| `site-qa` | QA | The checks in §9 |

**Not reused:** `vercel-build-checks`. Its failed-build advice is to build locally, which the factory forbids, so the factory's own `vercel.mjs` covers preview state and build logs. (Changed after the final review.)

### 8.3 Lead forms
**The migration**
- The Builder adds a migration in the site repo that creates `<schema>.contact_submissions` in the shared Portfolio-Leads project, with the same shape as the existing sites.
- The schema name is the property name in snake_case.
- **Applying the migration and connecting the leasing app and n8n alerts stays with Chris for v1** [Claude's call]. Factory agents get no Supabase credentials.

**Until then**
- The preview's form is expected not to save leads, and QA checks the form's validation only.
- The Builder leaves the Supabase env vars unset on the Vercel project. The form shows a polite "not connected yet" message instead of failing.
- Chris sets the env vars when he applies the migration. [Claude's call]

### 8.4 Server-side changes
- **Safety gate toggle.** Add a per-company setting (default on) and turn it off for the factory [Claude's call]. Without it, Chris's request and every reply Chris posts get scored and can be held for admin approval. The gate exists for PM change requests to live sites, not for this.
- **Wake the Producer when Chris responds.** Today only *approving* an approval wakes the requesting agent; `/reject` and `/request-revision` in `server/src/routes/approvals.ts` only change the status. Uploading an attachment to an issue doesn't wake anyone either. Add a wake on reject and request-revision, and wake the issue's assignee when a board user uploads attachments to it. Without this, a rejected brief or newly uploaded photos would sit idle until Chris also posts a comment. [Claude's call]
- **Agent setup.** Each factory agent can have only one run at a time. The Builder never runs `next build` on the server. It runs type-check and lint only, and relies on Vercel's preview build for the full build. [Claude's call, because of the memory limits in §3]
- **Build failures.** When a Vercel build fails, the Builder reads the build log through the Vercel API using the factory token. It does not fall back to a local `npm run build`, which `vercel-build-checks` currently suggests. The factory's copy of that guidance says so. [Claude's call]
- **If the GitHub token can't create repos.** Create a factory-only fine-grained token with permission to create repos in `navarino-dev`, and store it as a factory company secret. Don't widen the shared token, because that would also widen what the live Navarino agents can do. [Claude's call]
- **No other new Paperclip features** beyond the safety-gate toggle and the wakes above.

### 8.5 Before the first site [Chris]
- **Clear the 39 GB Docker build cache** (`docker builder prune`). Approved.
- **Resize the server to the next Hetzner size up (8 GB).** Approved. It takes a few minutes of downtime, done in the Hetzner console or with a Hetzner API token Chris provides.
- After both are done, re-check free memory and disk before switching on the factory agents.
- With the resize, the two researchers run in parallel as §6.2 describes.

## 9. QA checks

Run against the Vercel preview URL. The server has no browser, so performance, accessibility and SEO use Google's PageSpeed Insights API, which runs Lighthouse remotely and returns a mobile screenshot. [Claude's call]

| Check | Pass bar [Claude's call; builder may tune] |
|---|---|
| Facts match the brief: rents, phone, address, hours, plans, pet policy, links | 100% |
| Fair-housing review of all copy, image alt text and photos showing people; Equal Housing Opportunity logo present | No findings |
| The homepage's first mobile screen answers the top 3 renter priorities from the design brief | Yes |
| Lighthouse mobile scores: performance / accessibility / SEO / best practices | at least 80 / 95 / 95 / 90 |
| Broken links and images (crawl with `curl`) | None |
| Apply Now, resident portal and phone links work | All |
| No stand-in photos remain, or Chris waived it | Yes |
| Lead form validates input and shows its confirmation (saving tested only after the migration is applied) | Yes |

## 10. Left to the builder
- Exact agent roles, titles and wording of their instructions and skills.
- How subtasks are created and linked, and which Paperclip status each step uses.
- Exactly how the template is pulled out of Palazo, and the data-file field names (following §8.1).
- How the safety-gate toggle is stored and shown in the UI.
- Tuning the QA bars after the first site.

## 11. Builder check (2026-11-09)

A reviewer read this document as the builder and raised four questions.
- **Chris answered three:** a factory Vercel token, clearing the cache and resizing to 8 GB, and no Spanish in v1.
- **Claude settled one:** waking the Producer on rejection, revision requests and photo uploads (§8.4).

Nothing is left open.
