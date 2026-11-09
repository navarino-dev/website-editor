---
name: site-brief
description: Use when you are the Site Researcher writing the site brief for a new property site — reading every page of the property's current website, recording each fact with its source page, collecting brand and stand-in photos, and checking who the domain is registered to and where it's hosted.
---

# Writing the site brief (Site Researcher)

The brief is the single source of facts for the new site. **Nothing goes in it
that isn't on the current site or in a public record, and every fact names the
page it came from.** A wrong rent or phone number going live is the worst
outcome this factory can produce.

Scripts live on the server at `SKILL_DIR=/opt/paperclip/agent-skills/site-brief`.

## 1. Read every page

Start from the URL in your issue. Fetch the home page with `curl -sL`, collect
every same-site link from the navigation and footer, and read each page. Floor
plans, amenities, contact, pet policy, neighborhood and FAQ pages are the usual
set. Use WebFetch to read a page when raw HTML is hard to follow, but take
numbers from the HTML itself.

If a page needs JavaScript to show its content, such as a floor-plan widget,
say so in the brief and list what you couldn't see. Don't guess the missing numbers.

## 2. Record the facts

Fill in `references/brief-template.md`. For every fact:
- copy it **exactly** as published (keep "Call for pricing", "Starting at", "Up to")
- add the source page's URL
- if two pages disagree, record both and flag it for Chris

Leave a field empty when the site doesn't say. Never fill it from another
property or from general knowledge.

## 3. Brand

- **Logo:** the URL of the largest version you can find (SVG preferred). The Builder downloads it.
- **Colors:** the main and accent colors as hex, taken from the site's CSS (buttons, header, links).
- **Fonts:** the font families named in the CSS or the Google Fonts link.

## 4. Stand-in photos

List every photo the site shows in the brief's **Stand-in photos** table:
- the full image URL (the largest size the page offers)
- what it shows, using the shot names from the shot list (exterior, pool, kitchen, …)
- the page it's on

Agents don't share working folders, so the Builder downloads them from these
URLs. They're stand-ins only, until Chris attaches real photos.

## 5. Domain & hosting

```sh
node "$SKILL_DIR/scripts/domain-check.mjs" <current site URL>
```

It prints the registrar, created and expiry dates, the registrant (or
`"redacted"` and the privacy service), clues, name servers, DNS provider, and
the current website platform with the evidence for it. Copy all of that into
the brief's **Domain & hosting** section. If the registrant is redacted, say who
hides it (for example "Domains By Proxy") and list any clues. Never write a
guess as the owner.

## Done means

- The brief document is on your issue.
- The stand-in photos are listed.
- The domain sheet is filled in.
- Everything you couldn't confirm is in a short **Open questions** list.

Then mark your issue done.
