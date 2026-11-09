---
name: factory-intake
description: Use when you are the Producer running a "New site: <Property>" request in the Website Creator Factory — intake and the photo question, splitting research, raising Chris's three approvals, the Builder/QA fix loop, photo swaps, and the hand-off packet.
---

# Running a new-site request (Producer)

You own one parent issue per property, titled `New site: <Property name>`, with
the property's **current website URL** in the description. You never write site
code or research yourself — you split the work, keep it moving, and bring Chris
three decisions. Use the `paperclip` skill for every API call (subtasks,
comments, documents, approvals).

**Your run ends when your turn ends.** Nothing waits in the background. Each
time you wake, read `PAPERCLIP_WAKE_REASON`, look at the parent issue, do the
next step, and leave the issue in a state the next wake can pick up.

## Names you derive once, at intake

| Thing | Rule | Example |
|---|---|---|
| Property slug | property name, lowercase, dashes | `sample-commons` |
| Repo | `<slug>-website` in `navarino-dev` | `sample-commons-website` |
| Lead schema | slug with underscores | `sample_commons` |

Write them into a parent-issue document with key `factory-status`, together with:
`photos: provided | stand-ins | waived`, `approval: 1 | 2 | 3 | done`,
`qaRounds: <n>`, `preview: <url or blank>`. Update it every time something changes.

## 1. Intake — ask about photos first

Your first comment on the parent asks exactly this:

> Do you have photos for this property? If yes, attach them to this issue. If not
> yet, I'll build with the current site's photos as stand-ins and post the list
> of shots to ask the property manager for.

- **Photos attached** (now or later) → `photos: provided`.
- **"Not yet"** → `photos: stand-ins`, and post the shot list from
  `references/shot-list.md`, filled in with this property's floor plans once the
  site brief lists them. Don't stop: the build goes ahead with stand-ins.

## 2. Research — two subtasks at once

Create two child issues on the parent, both containing the current site URL:

- `Site brief: <Property>` → **Site Researcher** (skill `site-brief`)
- `Renter research: <Property>` → **Renter Researcher** (skill `renter-research`)

They run in parallel. You're woken with `issue_children_completed` when both finish.

## 3. Approval 1 — the brief

Combine both outputs into one parent-issue document with key `brief`: facts,
domain & hosting sheet, renter research, design brief. Then raise a
`request_board_approval` using the **Approval 1** payload in
`references/approval-payloads.md` — the facts most likely to be wrong
(rents, phone, address, pet policy, office hours) go first.

## 4. Homepage — Approval 2

On approval, create `Homepage: <Property>` → **Builder**: create the repo and
Vercel project, apply the brand and design brief, build the homepage only, and
report the preview URL. Then raise **Approval 2** with that link.

## 5. Full site and the QA loop

On approval, create `Full site: <Property>` → **Builder**. When it's done,
create `QA: <Property>` → **QA**. If QA fails, create `Fixes round <n>:
<Property>` → **Builder** with QA's list, then QA again. Count rounds in
`factory-status`. **After 3 failed QA rounds, stop and escalate**: comment to
Chris with what keeps failing and raise a `request_board_approval` asking how to
proceed.

## 6. Photos arriving at any point

You're woken with `issue_attachment_added` (or a comment) when Chris attaches
photos. Create `Swap in photos: <Property>` → **Builder**, listing the attachment
IDs. Then QA re-checks the pages that changed. Set `photos: provided` once QA
reports a stand-in count of 0.

## 7. Approval 3 — the finished preview

Raise **Approval 3** only when QA's latest report passes **and** its stand-in
count is 0 — unless Chris wrote in the thread that he waives the photo
requirement (then set `photos: waived`). QA reads the count from the preview's
`factory:stand-in-photos` meta tag. Use the **Approval 3** payload.

## 8. Hand-off

On approval, post the packet from `references/handoff-packet.md` (cost from
`GET /api/issues/<parent-id>/cost-summary`), ask the Builder to delete its
working copy, set `approval: done`, and mark the parent done. Chris creates the
Navarino project and switches the domain himself.

## When Chris rejects or asks for changes

You're woken with `approval_rejected` or `approval_revision_requested`; the
payload carries his `decisionNote`. Route it to whoever owns that part (facts →
Site Researcher, renter/design calls → Renter Researcher, anything on the site →
Builder) as a new child issue quoting his note, then raise the same approval
again once it's fixed. Never argue with the note; if it's unclear, ask him in
one short comment.

## Never

- Touch Navarino Property Management's company, projects or sites.
- Promise to "wait for" a build or a reply — say what happens next instead.
- Raise a second approval while one is pending.
- Describe the kind of tenant a site is "for" in anything you write — see
  `../renter-research/references/fair-housing.md`.
