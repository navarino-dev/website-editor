import { test } from "node:test";
import assert from "node:assert/strict";
import { projectPayload, summarizeDeployment, buildLogText, findTeam, deploymentForCommit, TEAM_SLUG, previewsPublicPayload } from "./vercel.mjs";

test("links the Vercel project to the GitHub repo", () => {
  const p = projectPayload("sample-commons-website");
  assert.deepEqual(p, { name: "sample-commons-website", framework: "nextjs", gitRepository: { type: "github", repo: "navarino-dev/sample-commons-website" } });
});

test("reports a deployment that is still building", () => {
  assert.deepEqual(summarizeDeployment({ uid: "d1", url: "x.vercel.app", readyState: "BUILDING" }), { id: "d1", url: "https://x.vercel.app", state: "BUILDING" });
  assert.equal(summarizeDeployment({ id: "d2", url: "y.vercel.app", state: "READY" }).state, "READY");
});

test("keeps the last 200 lines of the build log", () => {
  const events = Array.from({ length: 250 }, (_, i) => ({ type: "stdout", payload: { text: `line ${i}` } }));
  const text = buildLogText(events);
  assert.equal(text.split("\n").length, 200);
  assert.ok(text.endsWith("line 249"));
});

test("reads plain-text events too", () => assert.equal(buildLogText([{ text: "a" }, { payload: { text: "b" } }]), "a\nb"));

test("finds the Navarino team by slug", () => {
  assert.equal(TEAM_SLUG, "navarino-props-projects");
  assert.equal(findTeam({ teams: [{ id: "t1", slug: "other" }, { id: "t2", slug: "navarino-props-projects" }] }).id, "t2");
  assert.equal(findTeam({ teams: [] }), null);
});

test("picks the deployment built from a commit", () => {
  const list = { deployments: [
    { uid: "a", url: "a.vercel.app", state: "READY", meta: { githubCommitSha: "111" } },
    { uid: "b", url: "b.vercel.app", state: "ERROR", meta: { githubCommitSha: "222" } },
  ] };
  assert.deepEqual(deploymentForCommit(list, "222"), { id: "b", url: "https://b.vercel.app", state: "ERROR" });
  assert.equal(deploymentForCommit(list, "999"), null);
});

test("turns off Vercel Authentication so QA and Chris can open previews", () =>
  assert.deepEqual(previewsPublicPayload(), { ssoProtection: null }));
