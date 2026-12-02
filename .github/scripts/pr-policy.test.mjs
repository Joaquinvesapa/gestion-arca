import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { evaluatePullRequest, findClosingIssueNumbers } from "./pr-policy.mjs";

const REPO = "Joaquinvesapa/gestion-arca";

const issues = {
  7: { state: "open", isPullRequest: false },
  8: { state: "closed", isPullRequest: false },
  9: { state: "open", isPullRequest: true },
};

/** @param {number} number */
async function getIssue(number) {
  return issues[number] ?? null;
}

/** @param {Partial<Parameters<typeof evaluatePullRequest>[0]>} overrides */
function pr(overrides = {}) {
  return evaluatePullRequest({
    body: "Closes #7",
    baseRef: "development",
    headRef: "feat/x",
    headRepo: REPO,
    repo: REPO,
    getIssue,
    ...overrides,
  });
}

describe("findClosingIssueNumbers", () => {
  it("accepts every GitHub closing keyword, case-insensitive", () => {
    const body =
      "close #1, closes #2, closed #3\nfix #4 FIXES #5 fixed #6\nresolve #7 Resolves: #8 resolved #9";
    assert.deepEqual(findClosingIssueNumbers(body), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });

  it("ignores plain mentions and deduplicates", () => {
    assert.deepEqual(findClosingIssueNumbers("See #3. Related to #4. Closes #5, fixes #5"), [5]);
  });

  it("ignores references to other repositories and keywords inside words", () => {
    assert.deepEqual(findClosingIssueNumbers("Closes other/repo#5 and prefixes #6"), []);
  });

  it("handles an empty or missing body", () => {
    assert.deepEqual(findClosingIssueNumbers(""), []);
    assert.deepEqual(findClosingIssueNumbers(null), []);
  });
});

describe("evaluatePullRequest", () => {
  it("passes a PR into development that closes an open issue", async () => {
    assert.deepEqual(await pr(), { ok: true, errors: [] });
  });

  it("fails when the body references no issue", async () => {
    assert.deepEqual(await pr({ body: "Sin issue. Ver #7" }), {
      ok: false,
      errors: ["El PR tiene que cerrar un issue: agregá `Closes #<número>` en la descripción."],
    });
  });

  it("fails when the referenced issue does not exist, is closed, or is a PR", async () => {
    assert.deepEqual(await pr({ body: "Closes #404\nCloses #8\nCloses #9" }), {
      ok: false,
      errors: [
        "#404 no existe en este repositorio.",
        "#8 está cerrado: referenciá un issue abierto.",
        "#9 es un pull request, no un issue.",
      ],
    });
  });

  it("passes when at least one referenced issue is valid", async () => {
    assert.deepEqual(await pr({ body: "Closes #404\nCloses #7" }), { ok: true, errors: [] });
  });

  it("passes a release PR from development into main that closes an issue", async () => {
    assert.deepEqual(await pr({ baseRef: "main", headRef: "development" }), {
      ok: true,
      errors: [],
    });
  });

  it("fails a PR into main from any branch other than development", async () => {
    assert.deepEqual(await pr({ baseRef: "main", headRef: "feat/x" }), {
      ok: false,
      errors: ["A main solo se mergea desde development (recibido: feat/x)."],
    });
  });

  it("fails a PR into main from a fork's development branch", async () => {
    assert.deepEqual(await pr({ baseRef: "main", headRef: "development", headRepo: "fork/x" }), {
      ok: false,
      errors: ["A main solo se mergea desde development (recibido: fork/x:development)."],
    });
  });

  it("reports both the branch and the issue errors together", async () => {
    const result = await pr({ baseRef: "main", headRef: "feat/x", body: "" });
    assert.equal(result.ok, false);
    assert.equal(result.errors.length, 2);
  });
});
