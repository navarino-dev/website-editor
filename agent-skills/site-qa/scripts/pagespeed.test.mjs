import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { summarizePsi, meetsBars, psiUrl, PASS_BARS, scoredPageProblem } from "./pagespeed.mjs";

const fixture = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), "utf8"));
const pick = ({ performance, accessibility, seo, bestPractices }) => ({ performance, accessibility, seo, bestPractices });

test("turns Lighthouse scores into 0–100", () =>
  assert.deepEqual(pick(summarizePsi(fixture("psi.json"))), { performance: 87, accessibility: 96, seo: 100, bestPractices: 93 }));

test("lists the failing audits that count toward a score", () => {
  const ids = summarizePsi(fixture("psi.json")).failedAudits.map((a) => a.id);
  assert.ok(ids.includes("color-contrast"));
  assert.ok(ids.includes("largest-contentful-paint"));
  assert.ok(!ids.includes("image-alt"));
  assert.ok(!ids.includes("uses-responsive-images"));
});

test("uses the spec's pass bars", () => assert.deepEqual(PASS_BARS, { performance: 80, accessibility: 95, seo: 95, bestPractices: 90 }));

test("flags scores below the pass bars", () =>
  assert.deepEqual(meetsBars({ performance: 79, accessibility: 95, seo: 95, bestPractices: 90 }), { pass: false, below: ["performance"] }));

test("passes when every score meets its bar", () =>
  assert.deepEqual(meetsBars({ performance: 80, accessibility: 95, seo: 95, bestPractices: 90 }), { pass: true, below: [] }));

test("asks for mobile and all four categories, with the key when given", () => {
  const url = psiUrl("https://p.vercel.app/", "k1");
  assert.match(url, /strategy=mobile/);
  for (const c of ["performance", "accessibility", "seo", "best-practices"]) assert.match(url, new RegExp(`category=${c}`));
  assert.match(url, /key=k1/);
});

test("flags a score for a different page than the preview (e.g. a login wall)", () => {
  const json = fixture("psi.json");
  json.lighthouseResult.finalDisplayedUrl = "https://vercel.com/login";
  assert.equal(scoredPageProblem(json, "https://sample-commons-website-git-main-navarino-props-projects.vercel.app/"), "scored_a_different_page");
});

test("accepts a score for the preview itself", () => {
  const json = fixture("psi.json");
  json.lighthouseResult.finalDisplayedUrl = "https://sample-commons-website-git-main-navarino-props-projects.vercel.app/";
  assert.equal(scoredPageProblem(json, "https://sample-commons-website-git-main-navarino-props-projects.vercel.app/"), null);
});
