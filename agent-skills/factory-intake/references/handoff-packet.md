# Hand-off packet

Post this as the final comment on the parent issue after Approval 3.

> **<Property> is ready to hand over to Navarino**
>
> Create a project in **Navarino Property Management, LLC.** with:
>
> | Field | Value |
> |---|---|
> | Name | `<Property> Website` |
> | Repo | `https://github.com/navarino-dev/<slug>-website.git` |
> | Default branch | `main` |
> | Workspace strategy | `worktree_per_issue` |
> | Lead agent | Editor |
> | Production URL | leave blank until the domain points at Vercel |
>
> **Preview:** <preview URL>
> **Vercel project:** `<slug>-website` (team navarino-props-projects)
>
> **Before launch (Chris):**
> 1. Apply `supabase/migrations/<timestamp>_create_<schema>_contact_submissions.sql` to the shared Portfolio-Leads project. Then follow the commented steps at its end: the `public.leads` mirror trigger and the `public.properties` row that connect the leasing app and alerts.
> 2. Set `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_SCHEMA=<schema>` on the Vercel project. `SUPABASE_SCHEMA` must be exactly `<schema>`: if it names another property (for example, copied from another site), the form stays "not connected" so leads can't land in the wrong table. Also set `RENT_MANAGER_API_KEY_<Rent Manager property ID>` so floor plans show live availability. Then **redeploy**: the form decides whether it's connected when the site is built.
> 3. Point the domain's DNS at Vercel (currently at <DNS provider>, registered with <registrar>).
> 4. In `src/lib/data.ts` set `launch.indexable: true` and `launch.productionUrl`, so search engines can index the site.
>
> **Build cost:** $<total from cost-summary> across <n> agent runs
> **Still open:** <anything not done, or "nothing">
