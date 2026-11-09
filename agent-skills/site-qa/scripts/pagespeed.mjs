#!/usr/bin/env node
/**
 * Mobile Lighthouse scores for a preview URL, run remotely by Google PageSpeed
 * Insights (the server has no browser). Uses PAGESPEED_API_KEY when set.
 *
 *   node pagespeed.mjs <url>
 *
 * Prints { url, performance, accessibility, seo, bestPractices, pass, below[], failedAudits[] }
 * or { "error": "rate_limited" | "pagespeed_error", "detail": "..." } (exit 1).
 */
import { pathToFileURL } from "node:url";

export const PASS_BARS = { performance: 80, accessibility: 95, seo: 95, bestPractices: 90 };
const CATEGORY_KEYS = { performance: "performance", accessibility: "accessibility", seo: "seo", "best-practices": "bestPractices" };
const IGNORED_MODES = new Set(["notApplicable", "informative", "manual", "error"]);

export function psiUrl(url, key) {
  const params = new URLSearchParams({ url, strategy: "mobile" });
  for (const category of Object.keys(CATEGORY_KEYS)) params.append("category", category);
  if (key) params.set("key", key);
  return `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params}`;
}

export function summarizePsi(json) {
  const lighthouse = json?.lighthouseResult ?? {};
  const summary = { performance: null, accessibility: null, seo: null, bestPractices: null, failedAudits: [] };
  const failing = new Map();
  for (const [categoryId, key] of Object.entries(CATEGORY_KEYS)) {
    const category = lighthouse.categories?.[categoryId];
    if (!category) continue;
    summary[key] = category.score == null ? null : Math.round(category.score * 100);
    for (const ref of category.auditRefs ?? []) {
      if (!ref.weight) continue;
      const audit = lighthouse.audits?.[ref.id];
      if (!audit || IGNORED_MODES.has(audit.scoreDisplayMode) || audit.score == null || audit.score >= 0.9) continue;
      failing.set(audit.id, { id: audit.id, title: audit.title, category: key, displayValue: audit.displayValue ?? null });
    }
  }
  summary.failedAudits = [...failing.values()].slice(0, 25);
  return summary;
}

/** Lighthouse follows redirects; a score for a login wall is not a score for the preview. */
export function scoredPageProblem(json, requestedUrl) {
  const lighthouse = json?.lighthouseResult ?? {};
  const final = lighthouse.finalDisplayedUrl ?? lighthouse.finalUrl ?? null;
  if (!final) return null;
  return new URL(final).origin === new URL(requestedUrl).origin ? null : "scored_a_different_page";
}

export function meetsBars(summary) {
  const below = Object.entries(PASS_BARS)
    .filter(([key, bar]) => summary[key] == null || summary[key] < bar)
    .map(([key]) => key);
  return { pass: below.length === 0, below };
}

async function main([url]) {
  if (!url) {
    console.log(JSON.stringify({ error: "usage", detail: "node pagespeed.mjs <url>" }));
    process.exit(1);
  }
  const res = await fetch(psiUrl(url, process.env.PAGESPEED_API_KEY));
  const body = await res.json().catch(() => ({}));
  if (res.status === 429) {
    console.log(JSON.stringify({ error: "rate_limited", detail: "PageSpeed quota exceeded. Set PAGESPEED_API_KEY (free Google API key)." }));
    process.exit(1);
  }
  if (!res.ok) {
    console.log(JSON.stringify({ error: "pagespeed_error", detail: `HTTP ${res.status}: ${body?.error?.message ?? ""}` }));
    process.exit(1);
  }
  const problem = scoredPageProblem(body, url);
  if (problem) {
    console.log(JSON.stringify({ error: problem, detail: `Lighthouse ended up on ${body.lighthouseResult?.finalDisplayedUrl}. Is the preview protected?` }));
    process.exit(1);
  }
  const summary = summarizePsi(body);
  console.log(JSON.stringify({ url, ...summary, ...meetsBars(summary) }, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2)).catch((err) => {
    console.log(JSON.stringify({ error: "pagespeed_error", detail: String(err?.message ?? err) }));
    process.exit(1);
  });
}
