import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseGeocoder, acsUrl, parseAcs, geocoderUrl, ACS_VINTAGE, ACS_TABLES } from "./census.mjs";

const fixture = (name) => JSON.parse(readFileSync(fileURLToPath(new URL(`./fixtures/${name}`, import.meta.url)), "utf8"));

test("reads state, county, tract and ZCTA from a geocoder match", () => {
  assert.deepEqual(parseGeocoder(fixture("geocoder-match.json")), { state: "12", county: "031", tract: "013525", zcta: "32210" });
});

test("returns no_match when the geocoder finds nothing", () => {
  assert.equal(parseGeocoder(fixture("geocoder-nomatch.json")), null);
});

test("builds a tract-level ACS URL", () => {
  assert.equal(
    acsUrl(2024, ["B25003_001E"], { level: "tract", state: "12", county: "031", tract: "014000" }),
    "https://api.census.gov/data/2024/acs/acs5?get=NAME,B25003_001E&for=tract:014000&in=state:12+county:031",
  );
});

test("builds ZCTA and county ACS URLs", () => {
  assert.equal(
    acsUrl(2024, ["group(B25003)"], { level: "zcta", zcta: "32210" }),
    "https://api.census.gov/data/2024/acs/acs5?get=NAME,group(B25003)&for=zip+code+tabulation+area:32210",
  );
  assert.equal(
    acsUrl(2024, ["group(B25003)"], { level: "county", state: "12", county: "031" }),
    "https://api.census.gov/data/2024/acs/acs5?get=NAME,group(B25003)&for=county:031&in=state:12",
  );
});

test("adds the API key when one is given", () => {
  assert.match(acsUrl(2024, ["B25003_001E"], { level: "county", state: "12", county: "031" }, "k123"), /&key=k123$/);
});

test("keeps estimates and margins of error, drops annotations", () => {
  const row = parseAcs([
    ["NAME", "B25003_001E", "B25003_001M", "B25003_001EA", "state", "county", "tract"],
    ["Census Tract 135.25", "1834", "112", null, "12", "031", "013525"],
  ]);
  assert.deepEqual(row, { name: "Census Tract 135.25", values: { B25003_001E: 1834, B25003_001M: 112 } });
});

test("parses the tract fixture", () => {
  assert.equal(parseAcs(fixture("acs-b25003-tract.json")).values.B25003_003E, 1132);
});

test("encodes the address for the geocoder", () => {
  assert.match(geocoderUrl("6650 103rd Street, Jacksonville, FL 32210"), /address=6650\+103rd\+Street%2C\+Jacksonville%2C\+FL\+32210/);
});

test("uses the 2020-2024 ACS 5-year release and the renter tables", () => {
  assert.equal(ACS_VINTAGE, 2024);
  assert.deepEqual(ACS_TABLES, ["B25003", "B25007", "B25119", "B25064", "B25010", "B08303", "B08301", "C16002", "B19001"]);
});
