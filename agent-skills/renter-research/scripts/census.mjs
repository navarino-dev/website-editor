#!/usr/bin/env node
/**
 * Census renter data for a property's area: the property's census tract, its
 * ZIP Code Tabulation Area, and its county (for context).
 *
 *   CENSUS_API_KEY=... node census.mjs --address "6650 103rd Street, Jacksonville, FL 32210"
 *
 * Prints JSON:
 *   { geography: { state, county, tract, zcta }, vintage, release,
 *     tables: { <tableId>: { tract, zcta, county, source } } }
 * where each level is { name, values: { <variable>: number|null } } (E = estimate, M = margin of error).
 * Errors: { "error": "no_match" } (exit 2) when the address can't be geocoded;
 *         { "error": "missing_census_key" | "census_key_rejected" | "lookup_failed", "detail" } (exit 1).
 */
import { pathToFileURL } from "node:url";

export const ACS_VINTAGE = 2024;
export const ACS_RELEASE = "American Community Survey 5-year estimates, 2020–2024";
// tenure, age of householder by tenure, income by tenure, median gross rent, household size by tenure,
// travel time to work, means of transportation, limited-English households, household income distribution
export const ACS_TABLES = ["B25003", "B25007", "B25119", "B25064", "B25010", "B08303", "B08301", "C16002", "B19001"];

export function geocoderUrl(address) {
  const params = new URLSearchParams({
    address,
    benchmark: "Public_AR_Current",
    vintage: "Current_Current",
    layers: "all",
    format: "json",
  });
  return `https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress?${params}`;
}

export function parseGeocoder(json) {
  const match = json?.result?.addressMatches?.[0];
  const tract = match?.geographies?.["Census Tracts"]?.[0];
  if (!tract) return null;
  const zcta = match.geographies["2020 Census ZIP Code Tabulation Areas"]?.[0];
  return { state: tract.STATE, county: tract.COUNTY, tract: tract.TRACT, zcta: zcta?.ZCTA5 ?? null };
}

export function acsUrl(vintage, variables, geo, key) {
  let url = `https://api.census.gov/data/${vintage}/acs/acs5?get=NAME,${variables.join(",")}`;
  if (geo.level === "tract") url += `&for=tract:${geo.tract}&in=state:${geo.state}+county:${geo.county}`;
  else if (geo.level === "zcta") url += `&for=zip+code+tabulation+area:${geo.zcta}`;
  else if (geo.level === "county") url += `&for=county:${geo.county}&in=state:${geo.state}`;
  else throw new Error(`unknown geography level: ${geo.level}`);
  if (key) url += `&key=${encodeURIComponent(key)}`;
  return url;
}

const VARIABLE = /^[A-Z]\d{5}[A-Z]?_\d{3}[EM]$/;

/** Census uses large negative sentinels (e.g. -666666666) for "not available". */
function toNumber(value) {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) && n > -100000000 ? n : null;
}

export function parseAcs(rows) {
  const [header, data] = rows;
  const values = {};
  header.forEach((column, i) => {
    if (VARIABLE.test(column)) values[column] = toNumber(data[i]);
  });
  return { name: data[header.indexOf("NAME")] ?? null, values };
}

async function fetchAcs(url) {
  const res = await fetch(url, { redirect: "manual" });
  if (res.status >= 300 && res.status < 400) {
    const err = new Error("The Census API redirected to its missing/invalid key page.");
    err.code = "census_key_rejected";
    throw err;
  }
  if (!res.ok) throw new Error(`${url.replace(/key=[^&]+/, "key=***")} → HTTP ${res.status}`);
  return parseAcs(await res.json());
}

async function main(argv) {
  const i = argv.indexOf("--address");
  const address = i >= 0 ? argv[i + 1] : null;
  if (!address) {
    console.log(JSON.stringify({ error: "usage", detail: 'node census.mjs --address "<one-line address>"' }));
    process.exit(1);
  }
  const key = process.env.CENSUS_API_KEY;
  if (!key) {
    console.log(JSON.stringify({ error: "missing_census_key", detail: "Set CENSUS_API_KEY (free: https://api.census.gov/data/key_signup.html)" }));
    process.exit(1);
  }

  const geoRes = await fetch(geocoderUrl(address));
  const geography = geoRes.ok ? parseGeocoder(await geoRes.json()) : null;
  if (!geography) {
    console.log(JSON.stringify({ error: "no_match", detail: `The Census geocoder could not place: ${address}. Fall back to the ZIP code.` }));
    process.exit(2);
  }

  const levels = [
    { level: "tract", ...geography },
    ...(geography.zcta ? [{ level: "zcta", zcta: geography.zcta }] : []),
    { level: "county", state: geography.state, county: geography.county },
  ];
  const tables = {};
  for (const table of ACS_TABLES) {
    tables[table] = { source: `U.S. Census Bureau, ${ACS_RELEASE}, table ${table}` };
    for (const geo of levels) {
      tables[table][geo.level] = await fetchAcs(acsUrl(ACS_VINTAGE, [`group(${table})`], geo, key));
    }
  }
  console.log(JSON.stringify({ geography, vintage: ACS_VINTAGE, release: ACS_RELEASE, tables }, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2)).catch((err) => {
    console.log(JSON.stringify({ error: err?.code ?? "lookup_failed", detail: String(err?.message ?? err) }));
    process.exit(1);
  });
}
