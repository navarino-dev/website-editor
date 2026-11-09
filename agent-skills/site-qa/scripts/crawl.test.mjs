import { test } from "node:test";
import assert from "node:assert/strict";
import { extractLinks, isPage, retryWithGet, startPageProblem } from "./crawl.mjs";

test("skips tel, mailto and fragments", () =>
  assert.deepEqual(
    extractLinks('<a href="tel:1"></a><a href="#x"></a><a href="/a"></a><img src="/i.webp">', "https://p.vercel.app/"),
    ["https://p.vercel.app/a", "https://p.vercel.app/i.webp"],
  ));

test("drops fragments and de-duplicates", () =>
  assert.deepEqual(extractLinks('<a href="/a#top"></a><a href="/a"></a><a href="https://x.com/b">', "https://p.vercel.app/"), [
    "https://p.vercel.app/a",
    "https://x.com/b",
  ]));

test("only crawls same-origin pages, not files or other sites", () => {
  const origin = "https://p.vercel.app";
  assert.equal(isPage("https://p.vercel.app/floor-plans", origin), true);
  assert.equal(isPage("https://p.vercel.app/images/pool.webp", origin), false);
  assert.equal(isPage("https://x.com/", origin), false);
});

test("decodes HTML entities in link addresses", () =>
  assert.deepEqual(
    extractLinks('<a href="https://x.com/ApplyNow?propertyID=154&amp;locations=1"></a><img src="/_next/image?url=%2Fa.jpg&#38;w=640">', "https://p.vercel.app/"),
    ["https://x.com/ApplyNow?propertyID=154&locations=1", "https://p.vercel.app/_next/image?url=%2Fa.jpg&w=640"],
  ));

test("retries with a normal GET whenever the HEAD check fails (some apply portals 404 on HEAD)", () => {
  assert.equal(retryWithGet(404), true);
  assert.equal(retryWithGet(405), true);
  assert.equal(retryWithGet(0), true);
  assert.equal(retryWithGet(200), false);
  assert.equal(retryWithGet(301), false);
});

test("refuses to report on a preview that didn't load", () => {
  assert.equal(startPageProblem(401, "https://p.vercel.app/", "https://p.vercel.app/"), "start_page_unreachable");
  assert.equal(startPageProblem(0, "https://p.vercel.app/", "https://p.vercel.app/"), "start_page_unreachable");
});

test("refuses to report on a preview that redirected to a login page", () =>
  assert.equal(startPageProblem(200, "https://p.vercel.app/", "https://vercel.com/login?next=%2F"), "redirected_off_site"));

test("accepts a preview that loaded on its own address", () =>
  assert.equal(startPageProblem(200, "https://p.vercel.app/", "https://p.vercel.app/"), null));
