#!/usr/bin/env node
/**
 * Domain & hosting check for a property's current website. Read-only: public
 * RDAP records, DNS-over-HTTPS, and one GET of the home page.
 *
 *   node domain-check.mjs <url-or-domain>
 *
 * Prints JSON:
 *   { domain, registrar, created, expires, registrant, privacyService, clues[],
 *     nameservers[], dnsProvider, platform: { name, evidence[] } }
 * On failure prints { "error": "<code>", "detail": "..." } and exits 1.
 */
import { pathToFileURL } from "node:url";

const PRIVACY = /(redacted|private|privacy|proxy|withheld|whoisguard|not disclosed|data protected|statutory masking)/i;
const USER_AGENT = "Mozilla/5.0 (compatible; WebsiteCreatorFactory/1.0; +domain-check)";

export function normalizeDomain(input) {
  let value = String(input).trim();
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(value)) value = `https://${value}`;
  return new URL(value).hostname.toLowerCase().replace(/^www\./, "");
}

function vcardValue(entity, field) {
  const props = entity?.vcardArray?.[1] ?? [];
  const prop = props.find((p) => p[0] === field);
  return prop ? prop[3] : null;
}

function eventDate(json, action) {
  const event = (json.events ?? []).find((e) => e.eventAction === action);
  return event?.eventDate ? event.eventDate.slice(0, 10) : null;
}

function entityWithRole(json, role) {
  return (json.entities ?? []).find((e) => (e.roles ?? []).includes(role)) ?? null;
}

export function parseRdap(json) {
  const registrarEntity = entityWithRole(json, "registrar");
  const registrantEntity = entityWithRole(json, "registrant");
  const result = {
    registrar: vcardValue(registrarEntity, "fn") || null,
    created: eventDate(json, "registration"),
    expires: eventDate(json, "expiration"),
    registrant: null,
    privacyService: null,
    clues: [],
    nameservers: (json.nameservers ?? []).map((n) => String(n.ldhName ?? "").toLowerCase()).filter(Boolean),
  };
  if (!registrantEntity) return result;

  const fn = vcardValue(registrantEntity, "fn") || "";
  const org = vcardValue(registrantEntity, "org") || "";
  const remarks = (registrantEntity.remarks ?? []).map((r) => `${r.title ?? ""} ${(r.description ?? []).join(" ")}`).join(" ");
  if (PRIVACY.test(fn) || PRIVACY.test(org) || PRIVACY.test(remarks) || (!fn && !org)) {
    result.registrant = "redacted";
    result.privacyService = org || (PRIVACY.test(fn) ? null : fn) || null;
    return result;
  }

  result.registrant = org || fn;
  const adr = vcardValue(registrantEntity, "adr");
  const place = Array.isArray(adr) ? [adr[3], adr[4], adr[6]].filter(Boolean).join(", ") : "";
  result.clues = [...new Set([org || fn, place].filter(Boolean))];
  return result;
}

/** The registry record (e.g. Verisign) links to the registrar's fuller record. */
export function relatedRdapUrl(json) {
  const link = (json.links ?? []).find(
    (l) => l.rel === "related" && (String(l.type ?? "").includes("rdap") || String(l.href ?? "").includes("rdap")),
  );
  return link?.href ?? null;
}

export function mergeRdap(registry, registrar) {
  const fromRegistrar = registrar?.registrant != null;
  return {
    registrar: registry.registrar ?? registrar?.registrar ?? null,
    created: registry.created ?? registrar?.created ?? null,
    expires: registry.expires ?? registrar?.expires ?? null,
    registrant: fromRegistrar ? registrar.registrant : registry.registrant,
    privacyService: fromRegistrar ? registrar.privacyService : registry.privacyService,
    clues: fromRegistrar ? registrar.clues : registry.clues,
    nameservers: registry.nameservers.length ? registry.nameservers : registrar?.nameservers ?? [],
  };
}

const DNS_PROVIDERS = [
  [/cloudflare\.com$/, "Cloudflare"],
  [/domaincontrol\.com$/, "GoDaddy"],
  [/awsdns/, "AWS Route 53"],
  [/(googledomains\.com|ns-cloud-[a-z0-9]+\.googledomains\.com|google\.com)$/, "Google"],
  [/registrar-servers\.com$/, "Namecheap"],
  [/squarespacedns\.com$|squarespace/, "Squarespace"],
  [/wixdns\.net$/, "Wix"],
];

export function guessDnsProvider(nameservers) {
  for (const ns of nameservers ?? []) {
    const host = String(ns).toLowerCase().replace(/\.$/, "");
    for (const [pattern, name] of DNS_PROVIDERS) if (pattern.test(host)) return name;
  }
  return null;
}

// Order matters: property-management platforms first, then general site builders.
const PLATFORMS = [
  { name: "RentCafe/Yardi", patterns: [/rentcafe\.com/i, /securecafe\.com/i, /yardi\.com/i] },
  { name: "Entrata", patterns: [/entrata\.com/i] },
  { name: "G5", patterns: [/g5search\.com/i, /g5-assets/i, /g5marketingcloud/i, /getg5\.com/i] },
  { name: "Rent Manager", patterns: [/websites\.rentmanager\.com/i, /rent manager websites/i] },
  { name: "AppFolio", patterns: [/appfolio\.com/i] },
  { name: "Wix", patterns: [/wixstatic\.com/i, /\bwix\.com/i], headers: ["x-wix-request-id"] },
  { name: "Squarespace", patterns: [/squarespace\.com/i, /sqspcdn\.com/i] },
  { name: "WordPress", patterns: [/\/wp-content\//i, /\/wp-includes\//i, /^wordpress/i] },
  { name: "Next.js on Vercel", patterns: [/^\/_next\/static\//i, /^vercel$/i], headers: ["x-vercel-id"] },
];

/** Asset URLs and generator tags only; plain <a> links (e.g. an Apply button) say nothing about the site's platform. */
function siteSignals(html, headers) {
  const signals = [];
  const assetTag = /<(script|link|img|iframe|source)\b[^>]*?\s(?:src|href)\s*=\s*["']([^"']+)["']/gi;
  for (const m of html.matchAll(assetTag)) signals.push({ text: m[2], label: `${m[1].toLowerCase()}: ${m[2]}` });
  const generator =
    /<meta[^>]*name=["']generator["'][^>]*content=["']([^"']+)["']/i.exec(html) ??
    /<meta[^>]*content=["']([^"']+)["'][^>]*name=["']generator["']/i.exec(html);
  if (generator) signals.push({ text: generator[1], label: `meta generator: ${generator[1]}` });
  for (const [key, value] of Object.entries(headers ?? {})) {
    const k = key.toLowerCase();
    if (["x-powered-by", "server", "x-generator"].includes(k)) signals.push({ text: String(value), label: `header ${k}: ${value}` });
  }
  return signals;
}

export function detectPlatform(html, headers) {
  const signals = siteSignals(String(html ?? ""), headers);
  const headerKeys = Object.keys(headers ?? {}).map((k) => k.toLowerCase());
  for (const platform of PLATFORMS) {
    const evidence = [];
    for (const header of platform.headers ?? []) if (headerKeys.includes(header)) evidence.push(`header ${header}`);
    for (const signal of signals) if (platform.patterns.some((p) => p.test(signal.text))) evidence.push(signal.label);
    if (evidence.length) return { name: platform.name, evidence: [...new Set(evidence)].slice(0, 5) };
  }
  return { name: "Unknown", evidence: [] };
}

async function getJson(url) {
  const res = await fetch(url, { headers: { accept: "application/rdap+json, application/json", "user-agent": USER_AGENT } });
  if (!res.ok) throw new Error(`${url} → HTTP ${res.status}`);
  return res.json();
}

async function lookupRdap(domain) {
  const registry = await getJson(`https://rdap.org/domain/${domain}`);
  const parsed = parseRdap(registry);
  const related = relatedRdapUrl(registry);
  if (!related) return parsed;
  try {
    return mergeRdap(parsed, parseRdap(await getJson(related)));
  } catch {
    return parsed;
  }
}

async function lookupNameservers(domain) {
  const json = await getJson(`https://dns.google/resolve?name=${encodeURIComponent(domain)}&type=NS`);
  return (json.Answer ?? []).filter((a) => a.type === 2).map((a) => String(a.data).replace(/\.$/, "").toLowerCase());
}

async function fetchHome(domain) {
  for (const host of [domain, `www.${domain}`]) {
    try {
      const res = await fetch(`https://${host}/`, { redirect: "follow", headers: { "user-agent": USER_AGENT } });
      if (res.ok) return { html: await res.text(), headers: Object.fromEntries(res.headers.entries()) };
    } catch {
      // try the next host
    }
  }
  return { html: "", headers: {} };
}

async function main(argv) {
  if (!argv[0]) {
    console.log(JSON.stringify({ error: "usage", detail: "node domain-check.mjs <url-or-domain>" }));
    process.exit(1);
  }
  const domain = normalizeDomain(argv[0]);
  const [rdap, dnsNs, home] = await Promise.all([
    lookupRdap(domain).catch((err) => ({ error: String(err.message ?? err) })),
    lookupNameservers(domain).catch(() => []),
    fetchHome(domain),
  ]);
  const nameservers = dnsNs.length ? dnsNs : rdap.nameservers ?? [];
  console.log(
    JSON.stringify(
      {
        domain,
        registrar: rdap.registrar ?? null,
        created: rdap.created ?? null,
        expires: rdap.expires ?? null,
        registrant: rdap.registrant ?? null,
        privacyService: rdap.privacyService ?? null,
        clues: rdap.clues ?? [],
        rdapError: rdap.error ?? null,
        nameservers,
        dnsProvider: guessDnsProvider(nameservers),
        platform: detectPlatform(home.html, home.headers),
      },
      null,
      2,
    ),
  );
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2)).catch((err) => {
    console.log(JSON.stringify({ error: "lookup_failed", detail: String(err?.message ?? err) }));
    process.exit(1);
  });
}
