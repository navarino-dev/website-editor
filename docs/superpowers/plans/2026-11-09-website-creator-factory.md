# Website Creator Factory Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Stand up a second Paperclip company, Website Creator Factory, whose five-agent crew turns a property's current website URL into a reviewed, renter-focused, standalone Next.js preview site.

**Architecture:** The work has four parts:
- **Part A:** three small Paperclip server changes (a per-company safety-gate switch, plus two new wakes).
- **Part B:** a new GitHub template repo, `navarino-dev/property-site-template`, built from Palazo Townhomes.
- **Part C:** the crew's instructions, skills and small Node tool scripts in this repo.
- **Part D:** production work, which is server prep, deploy, provisioning the company, and a pilot run.

**Tech Stack:**
- Paperclip: Node 20, Express, Drizzle and Postgres, React 19 + Vite, Vitest.
- Template: Next.js 16.3, Tailwind 4, zod 4, Supabase JS, Vitest, sharp.
- Tool scripts: Node ESM `.mjs` files tested with `node --test`, with no dependencies.
- Production: Docker Compose on the Hetzner VPS.

**Spec:** `docs/superpowers/specs/2026-11-09-website-creator-factory-design.md`

## Global Constraints

- **Company:** name `Website Creator Factory`. Issue prefix `WEB`, derived automatically. Owners are Chris (`chris@skylinestandard.com`) and Admin Dev (`navarinodev@gmail.com`). No PM members.
- **Upload limit:** `attachmentMaxBytes = 104857600` (100 MB). Budget `0` (no cap).
- **Agents:**
  - The five agents are named exactly `Producer`, `Site Researcher`, `Renter Researcher`, `Builder` and `QA`.
  - Every agent uses `adapterType: "claude_local"` and model `claude-sonnet-4-6`, with `runtimeConfig.heartbeat.maxConcurrentRuns = 1`.
  - Each agent's instructions are at `/opt/paperclip/agent-instructions/factory-<slug>.md`.
- **Secrets:** `VERCEL_TOKEN` (team `navarino-props-projects`) is a factory company secret, bound only to Builder and QA. Factory agents get **no Supabase credentials**.
- **No `next build` on the server.** The Builder runs type-check and lint only. When a Vercel build fails, it reads the log through the Vercel API and never falls back to a local build.
- **Photos:** web copies are at most 2560px wide, in WebP, with all metadata (including location) removed. Originals are never committed.
- **QA pass bars:** facts 100%, zero fair-housing findings, the first mobile screen answers the top 3 renter priorities, Lighthouse mobile performance ≥ 80, accessibility ≥ 95, SEO ≥ 95, best practices ≥ 90, no broken links or images, and no stand-in photos unless waived.
- **Fix loop:** at most 3 QA rounds, then escalate to Chris.
- **Fair-housing rule (verbatim):** "Demographics only decide what the site emphasizes, never who it's for. Copy describes the property and the place, never the ideal tenant."
- **v1 sites are English-only.** The Spanish recommendation is recorded only.
- **Chris's steps:** domain/DNS switch, applying lead migrations and setting the Supabase env vars, and creating the Navarino project at hand-off.
- **Navarino must behave exactly as before.** Its safety gate stays on, and its agents and token are unchanged.

## Review Focus

1. **Existing companies (Navarino) must keep the safety gate.** A company row from before the migration, or a missing company, counts as gate on. → Task 1 test `keeps gating when the company record is missing`.
2. **Old sites often have no prices or square footage** (Palazo's 1-bed). Those fields must accept `null`, not fail validation. → Task 4 test `accepts floor plans without price or sqft`.
3. **Privacy-protected domains.** When RDAP hides the registrant, the domain check reports `"redacted"` instead of crashing or making a name up. → Task 8 test `reports a redacted registrant`.
4. **Addresses the Census geocoder can't match** (new construction, rural) return an explicit `no_match` result, so the agent can fall back to the ZIP code. → Task 8 test `returns no_match when the geocoder finds nothing`.
5. **Uploads to a closed or unassigned issue, and uploads that are part of a comment,** must not wake anyone (a comment already wakes). → Task 3 tests `does not wake for closed issues`, `does not wake when the upload belongs to a comment`.

---

## Part A: Paperclip server changes

All Part A work happens on branch `feat/website-creator-factory` in this repo.

### Task 1: Per-company safety-gate switch

**Files:**
- Modify: `packages/db/src/schema/companies.ts` (add the column next to `requireBoardApprovalForNewAgents`)
- Create: the generated migration under `packages/db/src/migrations/` (from `pnpm db:generate`)
- Modify: `packages/shared/src/types/company.ts`, `packages/shared/src/validators/company.ts`
- Modify: `server/src/services/companies.ts:44-50` (select mapping)
- Modify: `server/src/routes/issues.ts` (the two `evaluateAndGate` call sites, near lines 3594 and 5734)
- Modify: `ui/src/api/companies.ts:36`, `ui/src/pages/CompanySettings.tsx` (add a toggle next to the "require board approval" toggle near line 361)
- Test: `server/src/__tests__/issue-safety-gate-switch-routes.test.ts` (new; copy the mock setup from `issue-attachment-routes.test.ts`)
- Test: `packages/shared/src/validators/company.test.ts` (add a case, or create the file if it doesn't exist)

**Interfaces:**
- Produces:
  - DB column `companies.safety_gate_enabled boolean not null default true`.
  - `Company.safetyGateEnabled: boolean`.
  - `updateCompanySchema.safetyGateEnabled?: boolean`.
  - In the issues router: `async function isSafetyGateEnabled(companyId: string): Promise<boolean>`.

- [ ] **Step 1: Write the failing tests**

```ts
// issue-safety-gate-switch-routes.test.ts
it("skips the safety gate on issue create when the company has it switched off", async () => {
  mockCompanyService.getById.mockResolvedValue({ id: COMPANY_ID, safetyGateEnabled: false, attachmentMaxBytes: 10485760 });
  await request(app).post(`/api/companies/${COMPANY_ID}/issues`).send({ title: "New site: Test", description: "https://example.com" });
  expect(evaluateAndGate).not.toHaveBeenCalled();
});
it("skips the safety gate on a user comment when switched off", async () => { /* same, POST /api/issues/:id/comments */ });
it("still gates when the company has it switched on", async () => {
  mockCompanyService.getById.mockResolvedValue({ id: COMPANY_ID, safetyGateEnabled: true });
  /* create */ expect(evaluateAndGate).toHaveBeenCalledTimes(1);
});
it("keeps gating when the company record is missing", async () => {
  mockCompanyService.getById.mockResolvedValue(null);
  /* create */ expect(evaluateAndGate).toHaveBeenCalledTimes(1);
});
```
```ts
// company.test.ts
expect(updateCompanySchema.parse({ safetyGateEnabled: false }).safetyGateEnabled).toBe(false);
expect(() => updateCompanySchema.parse({ safetyGateEnabled: "no" })).toThrow();
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm --filter @paperclipai/server exec vitest run src/__tests__/issue-safety-gate-switch-routes.test.ts`
Expected: FAIL. `evaluateAndGate` is still called when the switch is off.

- [ ] **Step 3: Add the column, type, validator and service mapping, then generate the migration**

Run: `pnpm db:generate`
Expected: one new SQL migration containing `ADD COLUMN "safety_gate_enabled" boolean DEFAULT true NOT NULL`.

- [ ] **Step 4: Implement `isSafetyGateEnabled(companyId)` in the issues router**

It returns `company?.safetyGateEnabled !== false`, so a missing company means the gate stays on. Wrap both `if (actor.actorType === "user")` gate blocks in `&& (await isSafetyGateEnabled(companyId))`. When the gate is skipped, log nothing new; the issue proceeds exactly as an ungated one does today.

- [ ] **Step 5: Add the UI toggle in CompanySettings**

Label: "Safety review for change requests". Help text: "When on, people's requests are scored and risky ones wait for admin approval." It patches `{ safetyGateEnabled }` and follows the same pattern as the board-approval toggle.

- [ ] **Step 6: Run the tests and type-check**

Run: `pnpm --filter @paperclipai/server exec vitest run src/__tests__/issue-safety-gate-switch-routes.test.ts src/__tests__/safety-gate.test.ts && pnpm --filter @paperclipai/shared exec vitest run src/validators && pnpm -r typecheck`
Expected: all PASS, and typecheck exits 0.

- [ ] **Step 7: Commit**

```bash
git add packages/db packages/shared server/src/services/companies.ts server/src/routes/issues.ts server/src/__tests__/issue-safety-gate-switch-routes.test.ts ui/src/api/companies.ts ui/src/pages/CompanySettings.tsx
git commit -m "feat(server,ui): per-company safety gate switch (default on)"
```

### Task 2: Wake the requester when an approval is rejected or sent back

**Files:**
- Modify: `server/src/routes/approvals.ts`. Pull the requester-wake block out of the approve handler (lines ~235–295) into a helper, and call it from `/approvals/:id/reject` (line 302) and `/approvals/:id/request-revision` (line 364).
- Modify: `server/src/services/heartbeat.ts:321`. Add `"approval_rejected"` and `"approval_revision_requested"` to `RUNNING_ISSUE_WAKE_REASONS_REQUIRING_FOLLOWUP`.
- Test: `server/src/__tests__/approval-decision-wakeups.test.ts` (new; copy the mock setup from `approval-routes-idempotency.test.ts`)

**Interfaces:**
- Produces: inside `approvalRoutes`, the helper
  ```ts
  async function queueRequesterWakeup(
    approval: Approval,
    reason: "approval_approved" | "approval_rejected" | "approval_revision_requested",
    req: Request,
  ): Promise<void>
  ```
  - It looks up the linked issues itself and puts `decisionNote: approval.decisionNote ?? null` in both `payload` and `contextSnapshot`.
  - It keeps the existing `approval.requester_wakeup_queued` and `approval.requester_wakeup_failed` activity entries.
- The wake reasons `approval_rejected` and `approval_revision_requested` already map to `approval.decided` in `server/src/services/activity-log.ts`.

- [ ] **Step 1: Write the failing tests**

```ts
it("wakes the requesting agent when an approval is rejected", async () => {
  mockApprovalService.reject.mockResolvedValue({ approval: { ...APPROVAL, status: "rejected", requestedByAgentId: AGENT_ID, decisionNote: "Wrong phone" }, applied: true });
  await request(app).post(`/api/approvals/${APPROVAL.id}/reject`).send({ decisionNote: "Wrong phone" });
  expect(mockHeartbeat.wakeup).toHaveBeenCalledWith(AGENT_ID, expect.objectContaining({
    reason: "approval_rejected",
    payload: expect.objectContaining({ approvalId: APPROVAL.id, decisionNote: "Wrong phone" }),
  }));
});
it("wakes the requesting agent when a revision is requested", async () => { /* reason: "approval_revision_requested" */ });
it("does not wake anyone when the approval has no requesting agent", async () => { /* requestedByAgentId: null → wakeup not called */ });
it("does not wake when a reject was not applied (already decided)", async () => { /* applied: false → not called */ });
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm --filter @paperclipai/server exec vitest run src/__tests__/approval-decision-wakeups.test.ts`
Expected: FAIL, because `wakeup` is never called.

- [ ] **Step 3: Implement `queueRequesterWakeup` and call it from all three handlers**

In the approve path, behavior must not change.

- [ ] **Step 4: Run the new and existing approval tests**

Run: `pnpm --filter @paperclipai/server exec vitest run src/__tests__/approval-decision-wakeups.test.ts src/__tests__/approval-routes-idempotency.test.ts src/__tests__/approvals-safety-review.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/routes/approvals.ts server/src/services/heartbeat.ts server/src/__tests__/approval-decision-wakeups.test.ts
git commit -m "feat(server): wake the requesting agent on approval reject and revision request"
```

### Task 3: Wake the assignee when a board user uploads an attachment

**Files:**
- Modify: `server/src/routes/issues.ts`, in the `POST /companies/:companyId/issues/:issueId/attachments` handler (line ~5987), after the `issue.attachment_added` activity entry.
- Modify: `server/src/services/heartbeat.ts:321`. Add `"issue_attachment_added"` to the follow-up set.
- Test: `server/src/__tests__/issue-attachment-routes.test.ts` (extend; the file already mocks `heartbeatService().wakeup`, so expose that mock as `mockHeartbeat`)

**Interfaces:**
- Produces: wake reason `"issue_attachment_added"`, with payload `{ issueId, attachmentId, mutation: "attachment" }` and contextSnapshot `{ issueId, taskId: issueId, source: "issue.attachment", wakeReason: "issue_attachment_added" }`.
- Wake only when all of these are true:
  - the actor is a user
  - `issue.assigneeAgentId` is set
  - `!isClosedIssueStatus(issue.status)`
  - `parsedMeta.data.issueCommentId` is empty
- Fire-and-forget with `.catch(logger.warn)`, the same as `queueAnnotationCommentWakeup`.

- [ ] **Step 1: Write the failing tests**

```ts
it("wakes the assignee when a board user uploads a file", async () => {
  mockIssueService.getById.mockResolvedValue({ ...ISSUE, status: "todo", assigneeAgentId: AGENT_ID });
  await uploadAsUser(ISSUE.id, "photo.jpg");
  expect(mockHeartbeat.wakeup).toHaveBeenCalledWith(AGENT_ID, expect.objectContaining({ reason: "issue_attachment_added" }));
});
it("does not wake for agent uploads", async () => { /* actor agent → not called */ });
it("does not wake for closed issues", async () => { /* status "done" → not called */ });
it("does not wake when the upload belongs to a comment", async () => { /* issueCommentId set → not called */ });
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm --filter @paperclipai/server exec vitest run src/__tests__/issue-attachment-routes.test.ts`
Expected: the first new test FAILS.

- [ ] **Step 3: Implement the wake as described in Interfaces**

- [ ] **Step 4: Run the tests and confirm they pass, then run the full server test suite**

Run: `pnpm --filter @paperclipai/server exec vitest run src/__tests__/issue-attachment-routes.test.ts && pnpm test:run`
Expected: PASS.

- [ ] **Step 5: Commit**

```bash
git add server/src/routes/issues.ts server/src/services/heartbeat.ts server/src/__tests__/issue-attachment-routes.test.ts
git commit -m "feat(server): wake the issue assignee when a board user uploads an attachment"
```

---

## Part B: Site template (`navarino-dev/property-site-template`)

Build the template locally at `/Users/chrispaul/Desktop/Consulting/Website Clones/property-site-template`. Start from a fresh copy of `navarino-dev/palazo-townhomes` with its git history removed. Use `GH_TOKEN=$(gh auth token --user navarino-dev)` for every `gh` call, and don't run `gh auth switch`.

### Task 4: Content schema, sample data, theme and section order

**Files:**
- Create: `src/lib/content-schema.ts`, `src/lib/content-schema.test.ts`
- Rewrite: `src/lib/data.ts`. It exports `site: SiteContent`, holding fictional sample content ("Sample Commons, 100 Example Ave, Jacksonville, FL 32210") with every photo marked `standIn: true`.
- Create: `src/lib/theme.ts`. It maps `theme`, `fontPair` and `palette` to CSS variables and `next/font` instances.
- Modify: `src/app/layout.tsx` (apply the theme), `src/app/page.tsx` (render `site.sections` in order through a `SECTION_COMPONENTS` map), and every page and component that imported Palazo's old exports (they now read from `site`)
- Delete: Palazo-specific copy, photos and docs. Keep `availability-core.ts`, `availability.ts` and their tests, reading `site.rentManager.propertyIds`.
- Modify: `README.md` (how to start a site from the template), `.env.example`, `package.json` (`"name": "property-site-template"`)

**Interfaces:**
- Produces (`src/lib/content-schema.ts`):
  ```ts
  export const THEMES = ["village", "coastal", "modern"] as const
  export const HERO_LAYOUTS = ["split", "full", "mosaic"] as const
  export const SECTIONS = ["intro", "availability", "amenities", "gallery", "neighborhood", "visit"] as const
  export const FONT_PAIRS = ["editorial", "classic", "clean"] as const   // each = one display + one body next/font, preloaded in theme.ts
  export const PRIMARY_CTAS = ["tour", "apply", "call"] as const
  export const PhotoSchema       // { src: string starting "/images/", alt: string min 1, standIn: boolean default false }
  export const FloorPlanSchema   // { slug /^[a-z0-9-]+$/, name, beds 0-6, baths 1-5, sqft int|null, priceFrom int|null, priceNote string default "", rmUnitTypes string[] default [], photo PhotoSchema|null }
  export const SiteContentSchema // fields below
  export type SiteContent = z.infer<typeof SiteContentSchema>
  export function standInCount(site: SiteContent): number
  ```
  `SiteContentSchema` fields are shaped like `navarino-sites` `ContentSchema`, with photos as paths instead of UUIDs:
  - `name`, `shortName`, `tagline`, `theme`, `fontPair`
  - `palette {primary hex, accent hex}`
  - `brand {logo: string path, logoAlt: string}`
  - `hero {layout, headline max 90, subhead max 200 default "", photos max 3}`
  - `sections` (unique entries of SECTIONS, at least 1)
  - `intro {title, body}`
  - `amenities {community[], apartment[], photos[]}`
  - `gallery {photos[]}`
  - `neighborhood {body, places[{name, category, distance}], photos[]}`
  - `floorPlans[]`
  - `contact {phone, email, street, city, state, zip, officeHours[{days, hours}], applyUrl url|null, residentPortalUrl url|null}`
  - `primaryCta`
  - `rentManager {propertyIds[], showMarketRent default true}`
  - `leads {schema /^[a-z_]+$/}`
  - `market`
  - `seo {title max 60, description max 160}`
  - `launch {indexable default false, productionUrl url|null}`
  - `analytics {gtmId string|null default null}`
- `site` in `data.ts` is `SiteContentSchema.parse({...})`, so bad content fails the build.

- [ ] **Step 1: Write the failing tests in `content-schema.test.ts`**

```ts
it("parses the sample site", () => expect(SiteContentSchema.parse(sample)).toBeTruthy())
it("accepts floor plans without price or sqft", () =>
  expect(FloorPlanSchema.parse({ ...plan, sqft: null, priceFrom: null }).priceFrom).toBeNull())
it("rejects a palette colour that is not #rrggbb", () =>
  expect(() => SiteContentSchema.parse({ ...sample, palette: { primary: "red", accent: "#123456" } })).toThrow())
it("rejects a hero headline over 90 characters", () => /* "x".repeat(91) */ ...)
it("rejects a lead schema with capitals or dashes", () => /* "Sample-Commons" */ ...)
it("rejects duplicate homepage sections", () => /* ["intro","intro"] */ ...)
it("counts stand-in photos across hero, amenities, gallery, neighborhood and plans", () =>
  expect(standInCount(sampleWithTwoStandIns)).toBe(2))
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npx vitest run src/lib/content-schema.test.ts`
Expected: FAIL, because the module doesn't exist.

- [ ] **Step 3: Implement the schema, the sample `data.ts`, `theme.ts`, and the section-ordered homepage. Update every page to read from `site`.**

- [ ] **Step 4: Run the tests, type-check, lint and build locally (on the Mac, never on the server)**

Run: `npx vitest run && npx tsc --noEmit && npm run lint && npm run build`
Expected: all exit 0.

- [ ] **Step 5: Commit** (to the template repo's local `main`)

```bash
git add -A && git commit -m "feat: content schema, themed layout and section-ordered homepage"
```

### Task 5: Compliance and SEO

**Files:**
- Create: `src/app/accessibility/page.tsx`, `src/app/privacy-policy/page.tsx`, `src/app/disclaimer/page.tsx`, `src/app/do-not-sell/page.tsx`. Port these from `navarino-dev/ortega-village` and replace Ortega's facts with fields from `site`.
- Create: `public/images/equal-housing-opportunity.svg`
- Modify: `src/components/layout/Footer.tsx`. Add the EHO logo, the sentence "We are pledged to the letter and spirit of U.S. policy for the achievement of equal housing opportunity throughout the Nation.", and links to the four legal pages.
- Create: `src/lib/seo.ts`, `src/lib/seo.test.ts`
- Modify: `src/app/robots.ts`, `src/app/sitemap.ts` and `src/app/layout.tsx` to use `seo.ts`. The layout adds the JSON-LD `<script>` and the `robots` metadata.

**Interfaces:**
- Produces (`src/lib/seo.ts`):
  ```ts
  export function robotsFor(site: SiteContent): MetadataRoute.Robots
  export function metadataFor(site: SiteContent, page?: { title?: string; description?: string; path?: string }): Metadata
  export function apartmentComplexJsonLd(site: SiteContent): Record<string, unknown>
  ```

- [ ] **Step 1: Write the failing tests in `seo.test.ts`**

```ts
it("blocks all crawlers before launch", () =>
  expect(robotsFor({ ...site, launch: { indexable: false, productionUrl: null } }))
    .toEqual({ rules: [{ userAgent: "*", disallow: "/" }] }))
it("allows crawlers and points to the sitemap after launch", () => {
  const r = robotsFor({ ...site, launch: { indexable: true, productionUrl: "https://www.example.com" } })
  expect(r.rules).toEqual([{ userAgent: "*", allow: "/" }]); expect(r.sitemap).toBe("https://www.example.com/sitemap.xml")
})
it("marks pages noindex before launch", () =>
  expect(metadataFor(site).robots).toEqual({ index: false, follow: false }))
it("describes the property as an ApartmentComplex", () => {
  const j = apartmentComplexJsonLd(site)
  expect(j["@type"]).toBe("ApartmentComplex")
  expect(j.address).toEqual(expect.objectContaining({ "@type": "PostalAddress", streetAddress: site.contact.street, postalCode: site.contact.zip }))
  expect(j.telephone).toBe(site.contact.phone)
})
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npx vitest run src/lib/seo.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement `seo.ts`, the legal pages, the footer and the layout wiring**

- [ ] **Step 4: Run the tests and build, then confirm the rendered HTML contains the EHO statement and noindex**

Run: `npx vitest run && npm run build && grep -l "equal housing opportunity" -ri .next/server/app/index.html && grep -c 'name="robots" content="noindex' .next/server/app/index.html`
Expected: tests pass, the build exits 0, the first grep prints the file, and the second prints `1`.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: equal housing, legal pages, noindex-until-launch and ApartmentComplex data"
```

### Task 6: "Not connected" leads, migration renderer, photo preparation

**Files:**
- Create: `src/lib/lead-capture.ts`, `src/lib/lead-capture.test.ts`
- Modify: `src/app/contact/actions.ts`. Return the not-connected result before touching Supabase.
- Modify: `src/components/ContactForm.tsx`. When the status is `not_connected`, show the message and keep the form fields usable, so QA can test validation.
- Create: `supabase/templates/contact_submissions.sql`, generalized from Palazo's `20261008154000_create_palazzo_townhomes_contact_submissions.sql` and its grant file, with `__SCHEMA__` placeholders. Delete Palazo's migrations.
- Create: `scripts/render-migration.mjs`, `scripts/render-migration.test.mjs`
- Create: `scripts/prepare-photos.mjs`, `scripts/prepare-photos.test.mjs`
- Modify: `package.json`. Add `sharp` to devDependencies, and set `"test": "vitest run && node --test scripts/"`.

**Interfaces:**
- Produces:
  ```ts
  // src/lib/lead-capture.ts
  export type LeadCaptureStatus = "ready" | "not_connected"
  export function leadCaptureStatus(env: Record<string, string | undefined>): LeadCaptureStatus  // needs SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, SUPABASE_SCHEMA
  export const NOT_CONNECTED_MESSAGE = "Online enquiries aren't switched on yet — please call us at the number above."
  ```
  ```js
  // scripts/render-migration.mjs  — CLI: node scripts/render-migration.mjs <schema>  → writes supabase/migrations/<UTC yyyymmddHHMMss>_create_<schema>_contact_submissions.sql, prints the path
  export function renderMigration(template, schema)  // throws on schema not matching /^[a-z_]+$/
  // scripts/prepare-photos.mjs   — CLI: node scripts/prepare-photos.mjs <inputDir> <outputDir>  → prints JSON [{ input, output, width, height }]
  export async function preparePhoto(inputPath, outputDir)  // sharp: rotate(), resize({ width: 2560, withoutEnlargement: true }), webp({ quality: 82 }); never withMetadata()
  ```

- [ ] **Step 1: Write the failing tests**

```ts
// lead-capture.test.ts
it("is not connected when any Supabase variable is missing", () =>
  expect(leadCaptureStatus({ SUPABASE_URL: "x", SUPABASE_SERVICE_ROLE_KEY: "y" })).toBe("not_connected"))
it("is ready when all three are set", () =>
  expect(leadCaptureStatus({ SUPABASE_URL: "x", SUPABASE_SERVICE_ROLE_KEY: "y", SUPABASE_SCHEMA: "sample_commons" })).toBe("ready"))
it("submitContact returns the not-connected message without calling Supabase", async () => { /* vi.mock supabase-server; expect getSupabaseAdmin not called; result { ok: false, error: NOT_CONNECTED_MESSAGE } */ })
```
```js
// render-migration.test.mjs (node:test)
test("replaces every placeholder", () => { const sql = renderMigration(tpl, "sample_commons"); assert.ok(sql.includes("create schema if not exists sample_commons")); assert.ok(!sql.includes("__SCHEMA__")) })
test("rejects unsafe schema names", () => assert.throws(() => renderMigration(tpl, "x; drop table y")))
// prepare-photos.test.mjs
test("shrinks to 2560 wide, writes webp, strips location data", async () => {
  // fixture: sharp 4000x3000 jpeg created in a temp dir with withMetadata({ exif: { IFD0: { Copyright: "x" } } })
  const out = await preparePhoto(fixture, tmpOut)
  const meta = await sharp(out.output).metadata()
  assert.equal(meta.format, "webp"); assert.equal(meta.width, 2560); assert.equal(meta.exif, undefined)
})
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `npx vitest run src/lib/lead-capture.test.ts; node --test scripts/`
Expected: FAIL.

- [ ] **Step 3: Implement the three units and the form change**

- [ ] **Step 4: Run all tests and build**

Run: `npm test && npm run build`
Expected: PASS, and the build exits 0.

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: not-connected lead form, migration renderer, photo preparation"
```

### Task 7: Publish the template, which also tests whether the server's token can create repos

**Files:** none new.

**Interfaces:**
- Produces: the private template repo `navarino-dev/property-site-template` with `is_template: true`. The Builder generates each site from it (Task 9).

- [ ] **Step 1: Try to create the empty repo with the server's own token**

```bash
ssh root@5.161.125.124 'docker exec docker-server-1 sh -c "curl -s -o /dev/null -w %{http_code} -X POST -H \"Authorization: Bearer \$GITHUB_TOKEN\" https://api.github.com/user/repos -d \"{\\\"name\\\":\\\"property-site-template\\\",\\\"private\\\":true}\""'
```
Expected: `201` means the token can create repos. `403` or `404` means it can't; in that case, create the repo with the local `navarino-dev` gh account and record in the factory memory that **Chris must create a factory-only fine-grained GitHub token** (Administration and Contents: write on navarino-dev), to be added in Task 14.

- [ ] **Step 2: Push and mark it as a template**

```bash
cd "/Users/chrispaul/Desktop/Consulting/Website Clones/property-site-template"
git remote add origin https://github.com/navarino-dev/property-site-template.git && GH_TOKEN=$(gh auth token --user navarino-dev) git push -u origin main
GH_TOKEN=$(gh auth token --user navarino-dev) gh api -X PATCH repos/navarino-dev/property-site-template -F is_template=true --jq .is_template
```
Expected: the push succeeds, and the last command prints `true`.

---

## Part C: Crew instructions, skills and tool scripts

All Part C work happens in this repo, on the same branch. Tool scripts are Node 20 ESM with no dependencies. They use global `fetch`, print JSON to stdout, and exit non-zero with `{ "error": "<code>", "detail": "..." }` on failure. Pure functions are exported and tested with `node --test`.

### Task 8: Research tool scripts

**Files:**
- Create: `agent-skills/site-brief/scripts/domain-check.mjs`, `agent-skills/site-brief/scripts/domain-check.test.mjs`, and fixtures in `agent-skills/site-brief/scripts/fixtures/`: an RDAP response with the registrant redacted, an RDAP response with a named registrant, and HTML snippets for RentCafe, Entrata, G5, Rent Manager and WordPress.
- Create: `agent-skills/renter-research/scripts/census.mjs`, `agent-skills/renter-research/scripts/census.test.mjs`, and fixtures: a geocoder match, a geocoder no-match, and an ACS response.

**Interfaces:**
- Produces:
  ```js
  // domain-check.mjs — CLI: node domain-check.mjs <url-or-domain>
  //   → { domain, registrar, created, expires, registrant, nameservers[], dnsProvider, platform: { name, evidence[] } }
  export function parseRdap(json)             // → { registrar, created, expires, registrant: string | "redacted" | null }
  export function guessDnsProvider(nameservers) // "Cloudflare" | "GoDaddy" | "AWS Route 53" | "Google" | "Namecheap" | "Squarespace" | "Wix" | null
  export function detectPlatform(html, headers) // { name: "RentCafe/Yardi" | "Entrata" | "G5" | "Rent Manager" | "AppFolio" | "Wix" | "WordPress" | "Squarespace" | "Unknown", evidence: string[] }
  //   uses RDAP https://rdap.org/domain/<d> and DNS-over-HTTPS https://dns.google/resolve?name=<d>&type=NS
  // census.mjs — CLI: node census.mjs --address "<one-line address>"
  //   → { geography: { state, county, tract, zcta }, vintage, tables: { [tableId]: { tract, zcta, county, source } } } or { error: "no_match" }
  export function parseGeocoder(json)          // → { state, county, tract, zcta } | null
  export function acsUrl(vintage, variables, geo) // geo: { level: "tract"|"zcta"|"county", ... } → https://api.census.gov/data/<vintage>/acs/acs5?get=...&for=...&in=...
  export const ACS_VINTAGE = 2024
  export const ACS_TABLES = ["B25003", "B25007", "B25119", "B25064", "B25010", "B08303", "B08301", "C16002", "B19001"] // tenure, age of householder by tenure, income by tenure, median gross rent, household size by tenure, travel time, means of transport, limited-English households, income distribution
  //   geocoder: https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?benchmark=Public_AR_Current&vintage=Current_Current&layers=all&format=json
  ```

- [ ] **Step 1: Write the failing tests**

```js
test("reports a redacted registrant", () => assert.equal(parseRdap(fixture("rdap-redacted.json")).registrant, "redacted"))
test("reads registrar and dates", () => { const r = parseRdap(fixture("rdap-named.json")); assert.equal(r.registrar, "GoDaddy.com, LLC"); assert.match(r.expires, /^\d{4}-\d{2}-\d{2}/) })
test("spots Cloudflare name servers", () => assert.equal(guessDnsProvider(["ada.ns.cloudflare.com"]), "Cloudflare"))
test("detects RentCafe from page code", () => assert.equal(detectPlatform(fixture("rentcafe.html"), {}).name, "RentCafe/Yardi"))
test("returns Unknown with no evidence rather than guessing", () => assert.deepEqual(detectPlatform("<html></html>", {}), { name: "Unknown", evidence: [] }))
test("returns no_match when the geocoder finds nothing", () => assert.equal(parseGeocoder(fixture("geocoder-nomatch.json")), null))
test("builds a tract-level ACS URL", () => assert.equal(acsUrl(2024, ["B25003_001E"], { level: "tract", state: "12", county: "031", tract: "014000" }),
  "https://api.census.gov/data/2024/acs/acs5?get=NAME,B25003_001E&for=tract:014000&in=state:12+county:031"))
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `node --test agent-skills/site-brief/scripts/ agent-skills/renter-research/scripts/`
Expected: FAIL.

- [ ] **Step 3: Implement both scripts.** Each CLI prints `{ error: "no_match" }` and exits 2 when the geocoder finds nothing.

- [ ] **Step 4: Run the tests, then smoke-test against real public endpoints**

Run: `node --test agent-skills/site-brief/scripts/ agent-skills/renter-research/scripts/ && node agent-skills/site-brief/scripts/domain-check.mjs seasideaptsfl.com && node agent-skills/renter-research/scripts/census.mjs --address "6650 103rd Street, Jacksonville, FL 32210"`
Expected: tests pass. Domain-check prints JSON with a non-null `registrar`. Census prints JSON with `geography.state = "12"` and a populated `tables.B25003`.

- [ ] **Step 5: Commit**

```bash
git add agent-skills/site-brief agent-skills/renter-research
git commit -m "feat(factory): domain/platform check and Census renter data scripts"
```

### Task 9: Build and QA tool scripts

**Files:**
- Create: `agent-skills/property-site-build/scripts/github.mjs` + `.test.mjs`
- Create: `agent-skills/property-site-build/scripts/vercel.mjs` + `.test.mjs`
- Create: `agent-skills/site-qa/scripts/pagespeed.mjs` + `.test.mjs` + `fixtures/psi.json`
- Create: `agent-skills/site-qa/scripts/crawl.mjs` + `.test.mjs`

**Interfaces:**
- Produces:
  ```js
  // github.mjs — CLI: node github.mjs create-from-template <repo-name>   (uses GITHUB_TOKEN)
  export function templateGeneratePayload(name) // → { owner: "navarino-dev", name, private: true, include_all_branches: false }
  export function validRepoName(name)            // /^[a-z0-9-]{3,60}$/
  // vercel.mjs — uses VERCEL_TOKEN; team resolved by slug "navarino-props-projects" via GET /v2/teams
  //   CLI: create-project <repo> | deployment-for-commit <project> <sha> | build-log <deploymentId>
  export function projectPayload(repo)           // → { name: repo, framework: "nextjs", gitRepository: { type: "github", repo: `navarino-dev/${repo}` } }
  export function summarizeDeployment(d)         // → { id, url: `https://${d.url}`, state: d.readyState }   state ∈ QUEUED|BUILDING|READY|ERROR|CANCELED
  export function buildLogText(events)           // joins event payload.text lines; keeps the last 200 lines
  // pagespeed.mjs — CLI: node pagespeed.mjs <url>  (mobile; optional PAGESPEED_API_KEY)
  export function summarizePsi(json)             // → { performance, accessibility, seo, bestPractices } as 0–100 integers, plus { failedAudits: [{ id, title }] }
  export const PASS_BARS = { performance: 80, accessibility: 95, seo: 95, bestPractices: 90 }
  export function meetsBars(summary)             // → { pass: boolean, below: string[] }
  // crawl.mjs — CLI: node crawl.mjs <previewUrl>  → { pages: n, broken: [{ url, status, foundOn }] }  same-origin pages; checks every <a href> and <img src>
  export function extractLinks(html, baseUrl)    // → absolute URLs, de-duplicated, skipping mailto:, tel:, #fragments
  ```

- [ ] **Step 1: Write the failing tests**

```js
test("refuses unsafe repo names", () => assert.equal(validRepoName("Sample Commons!"), false))
test("generates a private repo in navarino-dev", () => assert.deepEqual(templateGeneratePayload("sample-commons-website"), { owner: "navarino-dev", name: "sample-commons-website", private: true, include_all_branches: false }))
test("links the Vercel project to the GitHub repo", () => assert.equal(projectPayload("sample-commons-website").gitRepository.repo, "navarino-dev/sample-commons-website"))
test("reports a deployment that is still building", () => assert.equal(summarizeDeployment({ id: "d1", url: "x.vercel.app", readyState: "BUILDING" }).state, "BUILDING"))
test("turns Lighthouse scores into 0–100", () => assert.deepEqual(pick(summarizePsi(fixture("psi.json"))), { performance: 87, accessibility: 96, seo: 100, bestPractices: 93 }))
test("flags scores below the pass bars", () => assert.deepEqual(meetsBars({ performance: 79, accessibility: 95, seo: 95, bestPractices: 90 }).below, ["performance"]))
test("skips tel, mailto and fragments", () => assert.deepEqual(extractLinks('<a href="tel:1"></a><a href="#x"></a><a href="/a"></a><img src="/i.webp">', "https://p.vercel.app/"), ["https://p.vercel.app/a", "https://p.vercel.app/i.webp"]))
```

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `node --test agent-skills/property-site-build/scripts/ agent-skills/site-qa/scripts/`
Expected: FAIL.

- [ ] **Step 3: Implement the four scripts**

- [ ] **Step 4: Run the tests, then smoke-test PageSpeed and the crawler against a live Navarino preview**

Run: `node --test agent-skills/property-site-build/scripts/ agent-skills/site-qa/scripts/ && node agent-skills/site-qa/scripts/pagespeed.mjs https://seaside-website-8mnw1ogh1-navarino-props-projects.vercel.app && node agent-skills/site-qa/scripts/crawl.mjs https://seaside-website-8mnw1ogh1-navarino-props-projects.vercel.app`
Expected: tests pass, and both commands print JSON. If PageSpeed returns `{ "error": "rate_limited" }`, note that **Chris needs to supply a free Google PageSpeed API key** (it goes in as factory secret `PAGESPEED_API_KEY` in Task 14).

- [ ] **Step 5: Commit**

```bash
git add agent-skills/property-site-build agent-skills/site-qa
git commit -m "feat(factory): GitHub, Vercel, PageSpeed and link-crawl scripts"
```

### Task 10: The five factory skills

**Files:**
- Create: `agent-skills/factory-intake/SKILL.md`, with references:
  - `references/shot-list.md`
  - `references/approval-payloads.md`
  - `references/handoff-packet.md`
- Create: `agent-skills/site-brief/SKILL.md`, with `references/brief-template.md`
- Create: `agent-skills/renter-research/SKILL.md`, adapted from `~/.claude/skills/synced/cded809c-724c-484f-a2f7-519fae401d86_19494c8c-eb32-4619-b6d9-d2e98ffba068/demographic-researcher/`. Copy its `references/` and keep the provenance doctrine. Swap the underwriting outputs for the design brief. Add:
  - `references/design-brief-template.md`
  - `references/fair-housing.md`
- Create: `agent-skills/property-site-build/SKILL.md`. It covers the template workflow from Task 6's scripts, mapping the design brief onto `SiteContent` fields, photo preparation, and the no-local-build rule.
- Create: `agent-skills/site-qa/SKILL.md`, with `references/qa-report-template.md`. The fair-housing checklist is shared by linking to `../renter-research/references/fair-housing.md`.
- Test: `scripts/check-factory-skills.mjs` (new, in this repo's `scripts/`)

**Interfaces:**
- Consumes: the CLIs from Tasks 6, 8 and 9 (named exactly as above), and `SiteContent` field names from Task 4.
- Produces: skill slugs `factory-intake`, `site-brief`, `renter-research`, `property-site-build`, `site-qa`. Task 14 assigns them to agents by these slugs. Each `SKILL.md` has frontmatter with `name` (equal to its slug) and `description`.

**Content each skill must pin** (copy values from the spec; everything else is the writer's call):
- **`factory-intake`:**
  - Ask the photo question on intake.
  - Create two research subtasks in parallel.
  - Use `request_board_approval` payloads for each approval. Approval 1 lists rents, phone, address, pet policy and hours first.
  - Hold Approval 3 while the QA report's stand-in count is above 0, unless Chris waived it in the thread. QA counts `standIn: true` entries in the site's `src/lib/data.ts`.
  - Escalate after 3 QA rounds.
  - Hand-off packet fields: repo URL, branch `main`, `worktree_per_issue`, Editor as lead, preview URL, AI cost, open items.
- **`site-brief`:**
  - Every fact cites its source page.
  - The domain & hosting sheet comes from `domain-check.mjs`.
  - Stand-in photos are downloaded and labeled.
- **`renter-research`:**
  - Trade area: the property's tract, its ZCTA, and its county for context. State it in the brief. Drive-time approximation is out of scope for v1.
  - Every number carries source, vintage and geography.
  - Competition: 3–5 nearby communities.
  - What renters care about: a ranked list.
  - Design-brief fields map 1:1 to `hero.headline`, `sections`, amenity and photo order, `primaryCta`, whether `priceFrom` is shown, and `fontPair`/`theme`.
  - The Spanish recommendation is recorded only.
  - The fair-housing rule, verbatim.
- **`property-site-build`:**
  - Repo name `<property-slug>-website`.
  - Run `render-migration.mjs` with the snake_case schema.
  - Never set Supabase env vars.
  - `npx tsc --noEmit && npm run lint` only. On a failed build, read the log with `vercel.mjs build-log`. This overrides the local-build fallback in `vercel-build-checks`, and the skill says so explicitly.
  - Delete `node_modules` and the working copy at hand-off.
- **`site-qa`:** the full pass-bar table from Global Constraints, plus the report template.

- [ ] **Step 1: Write `scripts/check-factory-skills.mjs`**

It exits non-zero if any of the five `SKILL.md` files are missing, if any frontmatter lacks `name` or `description`, if `name` differs from the folder name, or if any `references/...` or `scripts/...` path mentioned in a SKILL.md doesn't exist.

- [ ] **Step 2: Run it and confirm it fails**

Run: `node scripts/check-factory-skills.mjs`
Expected: FAIL, listing the five missing skills.

- [ ] **Step 3: Write the five skills and their references**

- [ ] **Step 4: Run the check and confirm it passes**

Run: `node scripts/check-factory-skills.mjs && grep -c "never who it's for" agent-skills/renter-research/references/fair-housing.md`
Expected: exit 0, and a count of at least `1`.

- [ ] **Step 5: Commit**

```bash
git add agent-skills/factory-intake agent-skills/site-brief/SKILL.md agent-skills/site-brief/references agent-skills/renter-research agent-skills/property-site-build/SKILL.md agent-skills/site-qa scripts/check-factory-skills.mjs
git commit -m "feat(factory): intake, site-brief, renter-research, build and QA skills"
```

### Task 11: Agent instructions

**Files:**
- Create: `agent-instructions/factory-producer.md`, `factory-site-researcher.md`, `factory-renter-researcher.md`, `factory-builder.md`, `factory-qa.md`
- Modify: `agent-skills/property-site-changes/SKILL.md`. Add a row to its layout table for `property-site-template` sites: `src/` layout, all content in `src/lib/data.ts`, validated by `SiteContentSchema`.
- Modify: `scripts/check-factory-skills.mjs`. Also require the five instruction files, and require each to name its skill(s).

**Interfaces:**
- Consumes: skill slugs from Task 10.
- Produces: each agent's `instructionsFilePath` is `/opt/paperclip/agent-instructions/factory-<slug>.md`.

Each file states:
- the agent's job (spec §5)
- who it reports to (Producer, except the Producer itself)
- which skill(s) to load
- what "done" means for its subtask
- what it must never do: no Supabase, no `next build`, no touching Navarino projects, no site copy describing a preferred tenant

- [ ] **Step 1: Extend the check to cover the instruction files, and confirm it fails**

Run: `node scripts/check-factory-skills.mjs`
Expected: FAIL, listing the five missing instruction files.

- [ ] **Step 2: Write the five files and the Editor skill row**

- [ ] **Step 3: Run the check and confirm it passes**

Run: `node scripts/check-factory-skills.mjs`
Expected: exit 0.

- [ ] **Step 4: Commit**

```bash
git add agent-instructions agent-skills/property-site-changes/SKILL.md scripts/check-factory-skills.mjs
git commit -m "feat(factory): agent instructions; Editor knows template-site layout"
```

---

## Part D: Production

Run these in order. **Steps marked Chris need him.**

### Task 12: Server preparation

- [ ] **Step 1: Record the baseline, then clear the build cache** (approved by Chris)

Run: `ssh root@5.161.125.124 'free -h; df -h /; docker builder prune -af | tail -1; df -h /'`
Expected: free disk rises from about 9.9 GB to at least 45 GB.

- [ ] **Step 2: Chris resizes the server to the next Hetzner size up (8 GB RAM) in the Hetzner console**

Keep the disk size so the resize can be undone. It takes a few minutes of downtime.

- [ ] **Step 3: Verify after the resize**

Run: `ssh root@5.161.125.124 'free -h; nproc; docker ps --format "{{.Names}} {{.Status}}"'`
Expected:
- `Mem: total` is at least 7.5Gi.
- All three containers are `Up` (and `healthy` where they have a health check).
- `curl -s https://<PAPERCLIP_DOMAIN>/api/health` returns `{"status":"ok"}`.

### Task 13: Deploy the Paperclip changes

- [ ] **Step 1: Run full verification locally**

Run: `pnpm -r typecheck && pnpm test:run && pnpm build`
Expected: all exit 0.

- [ ] **Step 2: Merge to `master` and push to the fork**

```bash
git checkout master && git merge --ff-only feat/website-creator-factory
GH_TOKEN=$(gh auth token --user navarino-dev) git push fork master
```

- [ ] **Step 3: Deploy on the server**

```bash
ssh root@5.161.125.124 'cd /opt/paperclip && git status --short && git pull --ff-only && cd docker && docker compose --env-file .env.production -f docker-compose.production.yml up -d --build'
```
Expected:
- `git status` shows no tracked-file changes. If it does, stop and reconcile; the earlier plan mentions `.prebak` files on the server.
- The pull fast-forwards.
- The server comes back `healthy`.

- [ ] **Step 4: Confirm the migration ran and Navarino keeps its gate**

Run: `ssh root@5.161.125.124 'docker exec docker-db-1 psql -U paperclip -d paperclip -tAc "select name, safety_gate_enabled from companies"'`
Expected: `Navarino Property Management, LLC.|t`

### Task 14: Provision the factory company

- [ ] **Step 1 (Chris): Approve the board login**

Run: `pnpm paperclipai auth login --api-base https://<PAPERCLIP_DOMAIN>`. Chris opens the printed approval URL while logged in and approves it.
Expected: `pnpm paperclipai auth whoami --api-base …` shows Chris's user.

- [ ] **Step 2: Create the company and apply its settings**

`POST /api/companies` with `{ "name": "Website Creator Factory", "attachmentMaxBytes": 104857600 }`, then `PATCH /api/companies/<id>` with `{ "safetyGateEnabled": false }`.
Expected: SQL shows `WEB | 104857600 | f`, and Chris and Admin Dev both have `owner` rows in `company_memberships`. Add Admin Dev's membership through the API if it's missing.

- [ ] **Step 3: Import the skills from the server's checkout**

Import these five with `POST /api/companies/<id>/skills/import`, each with `{ "source": "/opt/paperclip/agent-skills/<slug>" }`:
- `factory-intake`
- `site-brief`
- `renter-research`
- `property-site-build`
- `site-qa`
Expected: five skills in `company_skills` for the factory. (`vercel-build-checks` is not imported: its failed-build advice is to build locally. See the final-review ruling in the ledger.) Record their keys for Step 5.

- [ ] **Step 4 (Chris): Provide the tokens, then store them as secrets**

Chris provides:
- **Required:** `VERCEL_TOKEN`, scoped to team `navarino-props-projects`.
- **Only if needed:** `PAGESPEED_API_KEY` (Task 9 found rate limiting) and a factory `GITHUB_TOKEN` (Task 7 found the shared token can't create repos).

Store each with `pnpm paperclipai secrets create --key <NAME> --value-env <NAME> -C <companyId>`.
Expected: `secrets list -C <companyId>` shows them, and their values are never printed.

- [ ] **Step 5: Create the five agents**

Create the Producer first, then the other four with `reportsTo` set to the Producer's ID. Use `POST /api/companies/<id>/agents`:

| name | role | title | desiredSkills | env (secret_ref) |
|---|---|---|---|---|
| Producer | pm | Site Producer | factory-intake | — |
| Site Researcher | researcher | Site Researcher | site-brief | — |
| Renter Researcher | researcher | Renter & Market Researcher | renter-research | CENSUS_API_KEY |
| Builder | engineer | Site Builder | property-site-build | VERCEL_TOKEN, GITHUB_TOKEN (factory-only) |
| QA | qa | Site QA | site-qa | VERCEL_TOKEN, PAGESPEED_API_KEY |

Every agent gets this `adapterConfig`, with `<slug>` matching its instruction file from Task 11 (`producer`, `site-researcher`, `renter-researcher`, `builder`, `qa`):
```json
{ "model": "claude-sonnet-4-6", "dangerouslySkipPermissions": true, "instructionsFilePath": "/opt/paperclip/agent-instructions/factory-<slug>.md", "paperclipSkillSync": { "desiredSkills": ["<keys>"] }, "env": { } }
```
**Every agent's `env` also blanks the server's own credentials**, which agents otherwise inherit from the server process. Empty strings override the inherited values (`packages/adapters/claude-local/src/server/execute.ts:263-276`):
```json
{ "DATABASE_URL": "", "BETTER_AUTH_SECRET": "", "OPENAI_API_KEY": "", "GITHUB_TOKEN": "" }
```
The Builder's `GITHUB_TOKEN` is then the factory-only secret_ref instead of `""`. Verify after creating the agents: run one throwaway agent run that prints `env | cut -d= -f1`, and confirm none of the blanked names carry a value.

Every agent gets this `runtimeConfig`:
```json
{ "heartbeat": { "enabled": false, "wakeOnDemand": true, "maxConcurrentRuns": 1 } }
```
Expected: SQL lists the 5 agents, all `idle`, with the Producer as everyone else's `reports_to`.

- [ ] **Step 6: Re-check memory and disk with the factory agents idle**

Run: the Task 12 Step 3 command.
Expected: available memory is at least 4 GiB.

### Task 15: Pilot run

- [ ] **Step 1 (Chris): Pick the first real property and create the request**

Chris creates `New site: <Property>` in the factory, with the property's current URL, and assigns it to the Producer.

- [ ] **Step 2: Watch intake and research through Approval 1**

Expected:
- The photo question appears.
- Two research subtasks run.
- One `request_board_approval` appears containing the facts, renter research with sourced numbers, the design brief, and the domain sheet.
- Server memory stays out of heavy swap (`free -h` while the researchers run).

- [ ] **Step 3: Exercise the rejection wake**

Chris requests one revision on Approval 1 (any real correction).
Expected: the Producer wakes within a minute without a comment, and the researcher revises.

- [ ] **Step 4: Continue through Approval 2, QA and Approval 3**

Expected:
- A private `navarino-dev/<slug>-website` repo and a Vercel project exist.
- The preview loads and shows the EHO footer and noindex.
- The QA report lists every pass bar.
- If stand-in photos remain, the Producer holds Approval 3.

- [ ] **Step 5: Hand-off**

Expected: the Producer posts the hand-off packet. Chris creates the Navarino project from it. Update the factory memory file with what the pilot taught.
