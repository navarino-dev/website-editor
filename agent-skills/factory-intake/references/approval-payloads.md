# Approval payloads

All three are `request_board_approval`, linked to the parent issue:

```json
POST /api/companies/{companyId}/approvals
{
  "type": "request_board_approval",
  "requestedByAgentId": "{your-agent-id}",
  "issueIds": ["{parent-issue-id}"],
  "payload": { "title": "...", "summary": "...", "recommendedAction": "...", "risks": ["..."] }
}
```

Keep each summary short and decision-ready. Chris reads it on his phone.

## Approval 1 — the brief

- **title:** `Approve the brief for <Property>`
- **summary**, in this order:
  1. Facts to double-check: starting rents per plan, phone, address, pet policy, office hours. Quote each exactly as the brief has it.
  2. Who rents here, in two sentences, with the main numbers and their sources.
  3. The design brief's calls: headline angle, homepage section order, main button, whether prices show, theme and font pair.
  4. Domain & hosting: registrar, expiry, owner (or "hidden by <privacy service>"), DNS provider, current platform.
  5. Photos: provided / stand-ins.
- **recommendedAction:** `Approve to start the homepage, or reject with what to fix.`
- **risks:** anything the researchers couldn't confirm (for example "1-bed square footage not published").

## Approval 2 — the homepage

- **title:** `Approve the homepage look for <Property>`
- **summary:** the preview link, what the first mobile screen leads with, and which design-brief calls it shows.
- **recommendedAction:** `Approve to build the remaining pages.`
- **risks:** stand-in photos still in use, if any.

## Approval 3 — the finished preview

- **title:** `Approve the <Property> preview`
- **summary:**
  - the preview link
  - the QA result (every pass bar with its score)
  - stand-in count (must be 0 unless waived)
  - the domain & hosting sheet again
  - "What changed from the brief": anything that differs from Approval 1
- **recommendedAction:** `Approve to hand the site over to Navarino.`
- **risks:** lead form not connected yet (Chris applies the migration); anything QA flagged as a warning.
