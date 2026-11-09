#!/usr/bin/env node
/**
 * Crawl a preview site and report broken links and images.
 *
 *   node crawl.mjs <previewUrl>
 *
 * Follows same-origin pages (up to 60), checks every <a href> and <img src> it finds,
 * on and off site. Prints { pages, checked, broken: [{ url, status, foundOn }] }.
 */
import { pathToFileURL } from "node:url";

const MAX_PAGES = 60;
const USER_AGENT = "Mozilla/5.0 (compatible; WebsiteCreatorFactory/1.0; +crawl)";
const FILE_EXTENSION = /\.(webp|avif|png|jpe?g|gif|svg|ico|pdf|css|js|mjs|json|xml|txt|woff2?|mp4|webm)$/i;

const ENTITIES = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };

function decodeEntities(value) {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === "#") {
      const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
      return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
    }
    return ENTITIES[code.toLowerCase()] ?? whole;
  });
}

export function extractLinks(html, baseUrl) {
  const found = [];
  const pattern = /<(a|img)\b[^>]*?\s(href|src)\s*=\s*["']([^"']*)["']/gi;
  for (const m of String(html).matchAll(pattern)) {
    const raw = decodeEntities(m[3]).trim();
    if (!raw || raw.startsWith("#") || /^(mailto|tel|javascript|sms|data):/i.test(raw)) continue;
    let url;
    try {
      url = new URL(raw, baseUrl);
    } catch {
      continue;
    }
    if (!/^https?:$/.test(url.protocol)) continue;
    url.hash = "";
    found.push(url.href);
  }
  return [...new Set(found)];
}

/** A preview that didn't load, or bounced to a login page, must fail loudly, never read as "0 broken". */
export function startPageProblem(status, startUrl, finalUrl) {
  if (!(status >= 200 && status < 300)) return "start_page_unreachable";
  if (new URL(finalUrl).origin !== new URL(startUrl).origin) return "redirected_off_site";
  return null;
}

export function isPage(url, origin) {
  const u = new URL(url);
  return u.origin === origin && !FILE_EXTENSION.test(u.pathname) && !u.pathname.startsWith("/_next/");
}

/** HEAD is cheap but unreliable: some servers (e.g. Rent Manager's apply portal) answer 404 to HEAD and 200 to GET. */
export function retryWithGet(headStatus) {
  return headStatus === 0 || headStatus >= 400;
}

async function status(url) {
  const request = (method) =>
    fetch(url, { method, redirect: "follow", headers: { "user-agent": USER_AGENT } })
      .then((res) => res.status)
      .catch(() => 0);
  const head = await request("HEAD");
  return retryWithGet(head) ? request("GET") : head;
}

async function main([start]) {
  if (!start) {
    console.log(JSON.stringify({ error: "usage", detail: "node crawl.mjs <previewUrl>" }));
    process.exit(1);
  }
  const origin = new URL(start).origin;
  const first = await fetch(start, { redirect: "follow", headers: { "user-agent": USER_AGENT } }).catch(() => null);
  const problem = startPageProblem(first?.status ?? 0, start, first?.url || start);
  if (problem) {
    console.log(JSON.stringify({ error: problem, detail: `Start page answered ${first?.status ?? "nothing"} at ${first?.url ?? start}. Is the preview protected or still building?` }));
    process.exit(1);
  }
  const queue = [new URL(start).href];
  const seenPages = new Set(queue);
  const foundOn = new Map();
  let pages = 0;

  while (queue.length && pages < MAX_PAGES) {
    const page = queue.shift();
    const res = await fetch(page, { redirect: "follow", headers: { "user-agent": USER_AGENT } }).catch(() => null);
    pages += 1;
    if (!res || !res.ok || !String(res.headers.get("content-type")).includes("text/html")) continue;
    for (const link of extractLinks(await res.text(), page)) {
      if (!foundOn.has(link)) foundOn.set(link, page);
      if (isPage(link, origin) && !seenPages.has(link)) {
        seenPages.add(link);
        queue.push(link);
      }
    }
  }

  const broken = [];
  for (const [url, page] of foundOn) {
    const code = await status(url);
    if (code === 0 || code >= 400) broken.push({ url, status: code, foundOn: page });
  }
  console.log(JSON.stringify({ pages, checked: foundOn.size, broken }, null, 2));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2)).catch((err) => {
    console.log(JSON.stringify({ error: "crawl_failed", detail: String(err?.message ?? err) }));
    process.exit(1);
  });
}
