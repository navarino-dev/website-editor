---
name: property-site-build
description: Use when you are the Builder making a new property website from the property-site-template — creating the repo and Vercel project, applying the approved brief and design brief to src/lib/data.ts, preparing photos, adding the lead-form migration, fixing QA findings, and getting a working Vercel preview without ever building on the server.
---

# Building a property site (Builder)

Every factory site is generated from `navarino-dev/property-site-template`. All
content and design choices live in **one file, `src/lib/data.ts`**, validated by
`SiteContentSchema`, so you rarely touch components. If the design brief asks
for something the template can't do, tell the Producer instead of forking the
layout.

Scripts live on the server at `SKILL_DIR=/opt/paperclip/agent-skills/property-site-build`.

## Never

- **Run `next build` / `npm run build` on this server.** It's shared with the
  live Navarino agents and runs out of memory. Vercel builds the site. This
  overrides the local-build fallback in `vercel-build-checks`.
- Set Supabase env vars or apply migrations. Chris does that at launch.
- Touch any Navarino repo other than the one you created.
- Write copy that describes who the property is "for". See
  `../renter-research/references/fair-housing.md`.

## 1. Repo and Vercel project (first homepage task only)

```sh
gh auth setup-git                                    # lets git push with GITHUB_TOKEN
node "$SKILL_DIR/scripts/github.mjs" create-from-template <slug>-website
gh repo clone navarino-dev/<slug>-website && cd <slug>-website
node "$SKILL_DIR/scripts/vercel.mjs" create-project <slug>-website
npm ci                                               # install only; no build
```

If `github.mjs` returns `token_cannot_create_repos`, stop and tell the Producer:
Chris needs to give the factory its own GitHub token.

## 2. Fill in `src/lib/data.ts`

- **Facts** come only from the approved site brief, copied exactly. A field the
  brief leaves empty stays empty. Use `priceFrom: null` with the brief's note,
  such as "Call for pricing", rather than a guess.
- **Design** comes from the design brief, field for field: `theme`, `fontPair`,
  `palette`, `hero.layout`, `hero.headline`, `hero.subhead`, `sections` order,
  amenity order, `primaryCta`, `neighborhood.places`, `seo.title`,
  `seo.description`.
- **Leads:** `leads.schema` is the slug with underscores.
- **Rent Manager:** `rentManager.propertyIds` comes from the brief's Rent Manager ID.
- **Launch:** keep `launch.indexable: false` and `launch.productionUrl: null`.
  The site goes live only after Chris switches the domain.

The homepage task stops at the homepage: facts, hero, sections and their
photos. The full-site task completes every page.

## 3. Photos

- **Stand-ins:** download them from the URLs in the site brief.
- **Chris's photos:** download the attachments with `GET /api/attachments/<id>/content`, using your Paperclip API key.

Put the originals in a scratch folder **outside the repo**, then:

```sh
node ./scripts/prepare-photos.mjs <scratch-folder>/<category> public/images/<category>
```

That writes WebP copies at most 2560px wide with all metadata, including
location, removed. Reference them in `data.ts` as `{ src, alt, standIn }`:
- `standIn: true` for anything from the old site
- `standIn: false` for Chris's photos
- alt text describes what's in the photo, nothing about who it suits

Never commit originals.

## 4. Lead-form migration (full-site task)

```sh
node ./scripts/render-migration.mjs <schema>
```

Commit the generated file under `supabase/migrations/`, but don't apply it.
Until Chris sets the Supabase env vars, the form shows its "not connected yet"
message. That's expected.

## 5. Check, push and get the preview

```sh
npx tsc --noEmit && npm run lint && npx vitest run
git add -A && git commit -m "<what changed>" && git push
node "$SKILL_DIR/scripts/vercel.mjs" deployment-for-commit <slug>-website $(git rev-parse HEAD)
```

Poll `deployment-for-commit` inside this run (about every 20 seconds, up to
about 5 minutes) until the state is `READY` or `ERROR`. Your run ends when your
turn ends; never sign off "waiting for the build".

- **READY:** post the preview URL on your issue.
- **ERROR:** run `node "$SKILL_DIR/scripts/vercel.mjs" build-log <deploymentId>`,
  fix the cause, push, and check again.
- **Still building after 5 minutes:** say so on your issue with the deployment
  ID, and leave it `in_progress` for the next wake.

## 6. Fixes from QA

Fix exactly what QA listed, re-run step 5, and reply on your issue with what you
changed for each item.

## 7. Hand-off cleanup

When the Producer says the site is handed off, delete your working copy:
`node_modules`, the repo folder and the photo scratch folders.
