import { test } from "node:test";
import assert from "node:assert/strict";
import { templateGeneratePayload, validRepoName, TEMPLATE_REPO } from "./github.mjs";

test("refuses unsafe repo names", () => {
  assert.equal(validRepoName("Sample Commons!"), false);
  assert.equal(validRepoName("ab"), false);
  assert.equal(validRepoName("sample-commons-website"), true);
});

test("generates a private repo in navarino-dev", () =>
  assert.deepEqual(templateGeneratePayload("sample-commons-website"), {
    owner: "navarino-dev",
    name: "sample-commons-website",
    private: true,
    include_all_branches: false,
  }));

test("generates from the property site template", () => assert.equal(TEMPLATE_REPO, "navarino-dev/property-site-template"));
