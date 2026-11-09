import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseRdap, mergeRdap, guessDnsProvider, detectPlatform, relatedRdapUrl, normalizeDomain } from "./domain-check.mjs";

const fixture = (name) => {
  const text = readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), "utf8");
  return name.endsWith(".json") ? JSON.parse(text) : text;
};

test("reports a redacted registrant", () => {
  const r = parseRdap(fixture("rdap-redacted.json"));
  assert.equal(r.registrant, "redacted");
  assert.equal(r.privacyService, "Domains By Proxy, LLC");
});

test("reads registrar and dates", () => {
  const r = parseRdap(fixture("rdap-named.json"));
  assert.equal(r.registrar, "GoDaddy.com, LLC");
  assert.equal(r.created, "2015-03-02");
  assert.match(r.expires, /^\d{4}-\d{2}-\d{2}/);
});

test("names the registrant and lists clues when the owner is public", () => {
  const r = parseRdap(fixture("rdap-named.json"));
  assert.equal(r.registrant, "Example Property Holdings LLC");
  assert.deepEqual(r.clues, ["Example Property Holdings LLC", "Jacksonville, FL, US"]);
});

test("returns a null registrant when the registry publishes none", () => {
  assert.equal(parseRdap(fixture("rdap-registry.json")).registrant, null);
});

test("follows the registry's link to the registrar's RDAP record", () => {
  assert.equal(relatedRdapUrl(fixture("rdap-registry.json")), "https://rdap.godaddy.com/v1/domain/SEASIDEAPTSFL.COM");
});

test("merges registry dates with the registrar's registrant", () => {
  const merged = mergeRdap(parseRdap(fixture("rdap-registry.json")), parseRdap(fixture("rdap-redacted.json")));
  assert.equal(merged.registrar, "GoDaddy.com, LLC");
  assert.equal(merged.expires, "2027-07-27");
  assert.equal(merged.registrant, "redacted");
});

test("spots Cloudflare name servers", () => assert.equal(guessDnsProvider(["ada.ns.cloudflare.com"]), "Cloudflare"));
test("spots GoDaddy name servers", () => assert.equal(guessDnsProvider(["NS17.DOMAINCONTROL.COM"]), "GoDaddy"));
test("returns null for unknown name servers", () => assert.equal(guessDnsProvider(["ns1.example.net"]), null));

test("detects RentCafe from page code", () => assert.equal(detectPlatform(fixture("rentcafe.html"), {}).name, "RentCafe/Yardi"));
test("detects Entrata from page code", () => assert.equal(detectPlatform(fixture("entrata.html"), {}).name, "Entrata"));
test("detects G5 from page code", () => assert.equal(detectPlatform(fixture("g5.html"), {}).name, "G5"));
test("detects Rent Manager websites from page code", () => assert.equal(detectPlatform(fixture("rentmanager.html"), {}).name, "Rent Manager"));

test("an Apply link to Rent Manager does not make a WordPress site a Rent Manager site", () => {
  const p = detectPlatform(fixture("wordpress.html"), {});
  assert.equal(p.name, "WordPress");
  assert.ok(p.evidence.length > 0);
});

test("detects Wix from a response header", () =>
  assert.equal(detectPlatform("<html></html>", { "x-wix-request-id": "abc" }).name, "Wix"));

test("returns Unknown with no evidence rather than guessing", () =>
  assert.deepEqual(detectPlatform("<html></html>", {}), { name: "Unknown", evidence: [] }));

test("normalizes a URL to its registrable host", () => {
  assert.equal(normalizeDomain("https://www.SeasideAptsFL.com/floor-plans"), "seasideaptsfl.com");
  assert.equal(normalizeDomain("stonemontvillage.com"), "stonemontvillage.com");
});

test("detects a Next.js site hosted on Vercel", () => {
  const p = detectPlatform('<html><head><script src="/_next/static/chunks/main.js"></script></head></html>', { server: "Vercel", "x-vercel-id": "iad1::abc" });
  assert.equal(p.name, "Next.js on Vercel");
});
