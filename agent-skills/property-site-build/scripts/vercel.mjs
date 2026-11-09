#!/usr/bin/env node
/**
 * Vercel helpers for the Builder and QA. Uses VERCEL_TOKEN; the team is found by slug.
 *
 *   node vercel.mjs create-project <repo>
 *   node vercel.mjs deployment-for-commit <project> <sha>
 *   node vercel.mjs build-log <deploymentId>
 *
 * Prints JSON, or { "error": "<code>", "detail": "..." } (exit 1).
 * Never falls back to building locally: a failed build is diagnosed from its log here.
 */
import { pathToFileURL } from "node:url";

export const TEAM_SLUG = "navarino-props-projects";
const API = "https://api.vercel.com";

export function projectPayload(repo) {
  return { name: repo, framework: "nextjs", gitRepository: { type: "github", repo: `navarino-dev/${repo}` } };
}

/** Previews must open without a Vercel login, for QA's checks and for Chris. */
export function previewsPublicPayload() {
  return { ssoProtection: null };
}

export function summarizeDeployment(d) {
  return { id: d.uid ?? d.id, url: `https://${d.url}`, state: d.readyState ?? d.state };
}

export function buildLogText(events) {
  const lines = (events ?? [])
    .map((e) => e?.payload?.text ?? e?.text)
    .filter((t) => typeof t === "string")
    .flatMap((t) => t.split("\n"));
  return lines.slice(-200).join("\n");
}

export function findTeam(json) {
  return (json?.teams ?? []).find((t) => t.slug === TEAM_SLUG) ?? null;
}

export function deploymentForCommit(json, sha) {
  const match = (json?.deployments ?? []).find((d) => d?.meta?.githubCommitSha === sha);
  return match ? summarizeDeployment(match) : null;
}

async function api(path, init = {}) {
  const token = process.env.VERCEL_TOKEN;
  if (!token) throw Object.assign(new Error("VERCEL_TOKEN is not set"), { code: "missing_vercel_token" });
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...(init.headers ?? {}) },
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status}: ${body?.error?.message ?? ""}`), { code: "vercel_error" });
  return body;
}

async function teamId() {
  const team = findTeam(await api("/v2/teams"));
  if (!team) throw Object.assign(new Error(`The token can't see the ${TEAM_SLUG} team`), { code: "team_not_found" });
  return team.id;
}

async function main([command, a, b]) {
  let result;
  if (command === "create-project" && a) {
    const id = await teamId();
    const project = await api(`/v11/projects?teamId=${id}`, { method: "POST", body: JSON.stringify(projectPayload(a)) });
    let previewProtection = "off";
    try {
      await api(`/v9/projects/${project.id}?teamId=${id}`, { method: "PATCH", body: JSON.stringify(previewsPublicPayload()) });
    } catch (err) {
      previewProtection = `unchanged: ${err.message}. Turn off Vercel Authentication for this project, or QA can't check previews.`;
    }
    result = { projectId: project.id, name: project.name, link: project.link ?? null, previewProtection };
  } else if (command === "deployment-for-commit" && a && b) {
    const id = await teamId();
    const list = await api(`/v6/deployments?teamId=${id}&projectId=${encodeURIComponent(a)}&limit=50`);
    result = deploymentForCommit(list, b) ?? { state: "NOT_FOUND", detail: "No deployment for that commit yet; wait a minute and ask again." };
  } else if (command === "build-log" && a) {
    const id = await teamId();
    const events = await api(`/v3/deployments/${encodeURIComponent(a)}/events?teamId=${id}&builds=1&limit=-1`);
    result = { deploymentId: a, log: buildLogText(Array.isArray(events) ? events : events?.events) };
  } else {
    result = { error: "usage", detail: "create-project <repo> | deployment-for-commit <project> <sha> | build-log <deploymentId>" };
  }
  console.log(JSON.stringify(result, null, 2));
  if (result.error) process.exit(1);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main(process.argv.slice(2)).catch((err) => {
    console.log(JSON.stringify({ error: err?.code ?? "vercel_error", detail: String(err?.message ?? err) }));
    process.exit(1);
  });
}
