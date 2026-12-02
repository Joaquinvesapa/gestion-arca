// Pull request policy, run by .github/workflows/pr-policy.yml.
// Rules (see CONTRIBUTING.md):
//   1. The PR description closes at least one open issue of this repository.
//   2. PRs into main come only from development of this repository, and the
//      closed issue carries the `release` label.
// No dependencies on purpose: the workflow runs it with the runner's Node.

import { pathToFileURL } from "node:url";

const RELEASE_BASE = "main";
const RELEASE_HEAD = "development";
const RELEASE_LABEL = "release";
// Keyword and number on the same line, as GitHub requires to link the issue.
const CLOSING_REFERENCE = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?[ \t]+#(\d+)\b/gi;
// Markdown that GitHub does not scan for references (unterminated runs to the end).
const NOT_LINKED = [
  /<!--[\s\S]*?(?:-->|$)/g,
  /^(```|~~~)[\s\S]*?(?:^\1|$(?![\s\S]))/gm,
  /`[^`\n]*`/g,
];

/**
 * Issue numbers referenced with a GitHub closing keyword ("Closes #12"),
 * ignoring HTML comments and code.
 * @param {string | null | undefined} body
 * @returns {number[]}
 */
export function findClosingIssueNumbers(body) {
  const text = NOT_LINKED.reduce((acc, pattern) => acc.replace(pattern, " "), body ?? "");
  const numbers = new Set();
  for (const match of text.matchAll(CLOSING_REFERENCE)) {
    numbers.add(Number(match[1]));
  }
  return [...numbers];
}

/**
 * @typedef {{ state: string, isPullRequest: boolean, labels: string[] }} Issue
 * @typedef {{
 *   body: string | null | undefined,
 *   baseRef: string,
 *   headRef: string,
 *   headRepo: string,
 *   repo: string,
 *   getIssue: (number: number) => Promise<Issue | null>,
 * }} PullRequest
 */

/**
 * @param {PullRequest} pr
 * @returns {Promise<{ ok: boolean, errors: string[] }>}
 */
export async function evaluatePullRequest(pr) {
  const errors = [];

  const isRelease = pr.baseRef === RELEASE_BASE;
  if (isRelease) {
    const sameRepo = pr.headRepo === pr.repo;
    if (!sameRepo || pr.headRef !== RELEASE_HEAD) {
      const head = sameRepo ? pr.headRef : `${pr.headRepo}:${pr.headRef}`;
      errors.push(`A ${RELEASE_BASE} solo se mergea desde ${RELEASE_HEAD} (recibido: ${head}).`);
    }
  }

  const numbers = findClosingIssueNumbers(pr.body);
  if (numbers.length === 0) {
    errors.push("El PR tiene que cerrar un issue: agregá `Closes #<número>` en la descripción.");
  } else {
    const issues = await Promise.all(numbers.map((number) => pr.getIssue(number)));
    const issueErrors = numbers.flatMap((number, index) => {
      const issue = issues[index];
      if (issue === null) return [`#${number} no existe en este repositorio.`];
      if (issue.isPullRequest) return [`#${number} es un pull request, no un issue.`];
      if (issue.state !== "open") return [`#${number} está cerrado: referenciá un issue abierto.`];
      if (isRelease && !issue.labels.includes(RELEASE_LABEL))
        return [
          `#${number} no es un issue de release: a ${RELEASE_BASE} solo entra con un issue con el label \`${RELEASE_LABEL}\`.`,
        ];
      return [];
    });
    if (issueErrors.length === numbers.length) errors.push(...issueErrors);
  }

  return { ok: errors.length === 0, errors };
}

/**
 * @param {string} repo
 * @param {string} token
 * @returns {(number: number) => Promise<Issue | null>}
 */
function githubIssueFetcher(repo, token) {
  return async (number) => {
    const response = await fetch(`https://api.github.com/repos/${repo}/issues/${number}`, {
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${token}`,
        "x-github-api-version": "2022-11-28",
      },
    });
    if (response.status === 404 || response.status === 410) return null;
    if (!response.ok) throw new Error(`GitHub API ${response.status} al leer #${number}`);
    const issue = await response.json();
    return {
      state: issue.state,
      isPullRequest: issue.pull_request !== undefined,
      labels: issue.labels.map((/** @type {{ name: string }} */ label) => label.name),
    };
  };
}

/** @param {string} name */
function requireEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name}`);
  return value;
}

async function main() {
  const repo = requireEnv("GITHUB_REPOSITORY");
  const result = await evaluatePullRequest({
    body: process.env.PR_BODY,
    baseRef: requireEnv("BASE_REF"),
    headRef: requireEnv("HEAD_REF"),
    headRepo: requireEnv("HEAD_REPO"),
    repo,
    getIssue: githubIssueFetcher(repo, requireEnv("GITHUB_TOKEN")),
  });
  for (const error of result.errors) console.log(`::error title=pr-policy::${error}`);
  if (result.ok) console.log("pr-policy: OK");
  process.exitCode = result.ok ? 0 : 1;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  await main();
}
