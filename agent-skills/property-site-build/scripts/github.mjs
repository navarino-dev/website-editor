#!/usr/bin/env node
/**
 * Create a new property site repo from the template.
 *
 *   GITHUB_TOKEN=... node github.mjs create-from-template <repo-name>
 *
 * Prints { repo, url, cloneUrl } or { "error": "<code>", "detail": "..." } (exit 1).
 */
import { pathToFileURL } from "node:url";

export const OWNER = "navarino-dev";
export const TEMPLATE_REPO = `${OWNER}/property-site-template`;

export function validRepoName(name) {
  return /^[a-z0-9-]{3,60}$/.test(String(name ?? ""));
}

export function templateGeneratePayload(name) {
  return { owner: OWNER, name, private: true, include_all_branches: false };
}

async function createFromTemplate(name) {
  if (!validRepoName(name)) return { error: "invalid_name", detail: "Use 3–60 lowercase letters, digits or dashes, e.g. sample-commons-website" };
  const token = process.env.GITHUB_TOKEN;
  if (!token) return { error: "missing_github_token", detail: "GITHUB_TOKEN is not set" };
  const res = await fetch(`https://api.github.com/repos/${TEMPLATE_REPO}/generate`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28" },
    body: JSON.stringify(templateGeneratePayload(name)),
  });
  const body = await res.json().catch(() => ({}));
  if (res.status === 422) return { error: "repo_exists_or_invalid", detail: body.message ?? "GitHub refused the name" };
  if (res.status === 403 || res.status === 404) {
    return { error: "token_cannot_create_repos", detail: `GitHub said ${res.status}: ${body.message ?? ""}. The token needs Administration: write on ${OWNER}.` };
  }
  if (!res.ok) return { error: "github_error", detail: `HTTP ${res.status}: ${body.message ?? ""}` };
  return { repo: body.full_name, url: body.html_url, cloneUrl: body.clone_url };
}

async function main([command, name]) {
  const result =
    command === "create-from-template"
      ? await createFromTemplate(name)
      : { error: "usage", detail: "node github.mjs create-from-template <repo-name>" };
  console.log(JSON.stringify(result, null, 2));
  if (result.error) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2)).catch((err) => {
    console.log(JSON.stringify({ error: "github_error", detail: String(err?.message ?? err) }));
    process.exit(1);
  });
}
