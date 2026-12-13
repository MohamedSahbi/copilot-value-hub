#!/usr/bin/env node
// Copilot Value Hub: makes the delivery file (team-week rows, no names) from Azure DevOps (Azure Repos) or GitHub.
// Runs on your computer with your own sign-in (`az login`, `gh auth login`). It reads merged pull requests, counts
// them per team and week, with production deployments, and writes only those counts. Names, titles and code never leave this script.
// Needs Node 18 or later, and git for Azure DevOps PR sizes (it fetches what it needs itself). No packages to install.
//
// Everything lives in one folder, ~/copilot-value-hub-data/: the settings, the delivery file and the git history copies.
//
//   node make-delivery-file.mjs                      last 8 full weeks, settings in ~/copilot-value-hub-data/
//   node make-delivery-file.mjs --from 2026-11-01 --to 2026-11-30
//   node make-delivery-file.mjs --weeks 4 --settings ~/elsewhere/delivery-settings.json   another folder
//   node make-delivery-file.mjs --by-repo            one row per repo and week, not per team
//   node make-delivery-file.mjs --find-repos ~/Repositories   first setup: prints a draft settings file from the clones there
//   node make-delivery-file.mjs --find-projects contoso   first setup: prints a draft with every project of an Azure DevOps organisation
//   node make-delivery-file.mjs --check              lists the field names of one PR per repo (no values), to check the source
//
// Settings (delivery-settings.json, next to the CSV):
// { "schema": "cvh.delivery-settings/1", "output": "delivery.csv", "repos": [
//   { "source": "azure-devops", "organization": "contoso", "project": "Web", "repo": "portal", "team": "Customer Portal", "clone": "~/src/portal" },
//   { "source": "github", "repo": "contoso/fleet-api", "team": "Fleet Insights" } ] }
// "clone" is optional: a local clone of an Azure Repos repo, used to count lines changed per PR. Without one, the
// script keeps a small history-only copy in the folder's .git-history/ and fetches just what it needs.
// "host" is optional, for GitHub Enterprise with its own domain, for example "acme.ghe.com".
// "account" is optional: the GitHub login to read with, when `gh` is signed in to several accounts. The active one is left as it is.
// All repos at once: "repo": "*" (an Azure DevOps project) or "repo": "contoso/*" (a GitHub organisation), with one team.
// Then "exclude" lists repo names to skip, and "clones" a folder holding local clones named like the repos.
// "production" is optional: environment names that count as production (GitHub environments, Azure Pipelines
// environments); default ["production", "prod"]. Their deployments fill deploys, change_failure_rate and lead time.
// One row per team and week by default. "byRepo": true (or --by-repo) writes one row per repo and week instead;
// the hub still shows team totals from them.

import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const SETTINGS_SCHEMA = "cvh.delivery-settings/1";
/** The one folder the kit uses: settings, the delivery file and the git history copies. */
export const DATA_FOLDER = resolve(homedir(), "copilot-value-hub-data");
const DEFAULT_SETTINGS = resolve(DATA_FOLDER, "delivery-settings.json");
export const COLUMNS = [
  "team_key", "repo_key", "week_start", "prs_merged", "pr_size_median", "pr_size_p90", "review_hours_median", "review_hours_p90",
  "lead_time_hours_median", "deploys", "change_failure_rate", "rework_rate", "incidents", "vuln_fix_days_median",
  "share_new_work", "reviews_per_reviewer", "prs_unreviewed",
];
const DAY = 86_400_000;
// The Azure DevOps resource for `az account get-access-token` (Microsoft Entra ID).
const AZURE_DEVOPS_RESOURCE = "499b84ac-1321-427f-aa17-267ca6975798";

// ---------- Counting (no network): tested in the hub's repo ----------

/** The Monday (UTC) of the week a time falls in, YYYY-MM-DD. */
export function mondayOf(time) {
  const t = Date.parse(time);
  const d = new Date(t - (((new Date(t).getUTCDay() + 6) % 7) * DAY));
  return d.toISOString().slice(0, 10);
}

export function median(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

/** p90 by nearest rank: the value 9 in 10 PRs stay at or under. */
export function p90(xs) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.ceil(0.9 * s.length) - 1)];
}

const round1 = (x) => (x === null ? null : Math.round(x * 10) / 10);

/** Every Monday from the week of `from` to the week of `to`. */
export function weeksBetween(from, to) {
  const out = [];
  for (let t = Date.parse(`${mondayOf(`${from}T00:00:00Z`)}T00:00:00Z`); t <= Date.parse(`${to}T00:00:00Z`); t += 7 * DAY) out.push(new Date(t).toISOString().slice(0, 10));
  return out;
}

/** How a repo is named in the file: organisation/project/repo for Azure DevOps, owner/repo for GitHub. */
export const repoKey = (r) => (r.source === "azure-devops" ? `${r.organization}/${r.project}/${r.repo}` : r.repo);

/**
 * Team-repo-week rows from merged PRs (decision 194). `units` are { team, repo } (a plain team name means all its repos
 * in one row). A PR is { team, repo, mergedAt, readyAt, firstReviewAt, size, reviewers }: `size` is lines
 * added plus deleted (null when unknown), `reviewers` the ids of people other than the author who reviewed it (kept in
 * memory only, counted, never written). Every week in the range gets a row per team, with 0 merged PRs when none.
 *
 * `deploys` (optional) is { repos, list }: `repos` the { team, repo } that deploy to production, `list` their
 * production deployments { team, repo, at, ok } (finished at `at`; ok false when it failed). It fills `deploys`,
 * `change_failure_rate` and `lead_time_hours_median` (a PR's first commit, `firstCommitAt`, to the first good
 * production deployment of its repo at or after the merge). Units with no repo in `repos` keep the three empty.
 * @param {{ repos: { team: string, repo: string }[], list: { team: string, repo: string, at: string, ok: boolean }[] } | null} [deploys]
 */
export function teamWeekRows(prs, units, from, to, deploys = null) {
  const rows = [];
  const all = units.map((u) => (typeof u === "string" ? { team: u, repo: null } : u));
  const seen = new Set();
  const list = all.filter((u) => { const k = `${u.team}|${u.repo}`; if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => a.team.localeCompare(b.team) || String(a.repo ?? "").localeCompare(String(b.repo ?? "")));
  for (const { team, repo } of list) {
    for (const week of weeksBetween(from, to)) {
      const mine = prs.filter((p) => p.team === team && (repo === null || p.repo === repo) && mondayOf(p.mergedAt) === week);
      const sizes = mine.flatMap((p) => (typeof p.size === "number" ? [p.size] : []));
      const waits = mine.flatMap((p) => (reviewedBeforeMerge(p) ? [Math.max(0, (Date.parse(p.firstReviewAt) - Date.parse(p.readyAt)) / 3_600_000)] : []));
      const reviews = mine.reduce((n, p) => n + new Set(p.reviewers).size, 0);
      const reviewers = new Set(mine.flatMap((p) => p.reviewers)).size;
      const row = Object.fromEntries(COLUMNS.map((c) => [c, null]));
      Object.assign(row, {
        team_key: team, repo_key: repo, week_start: week, prs_merged: mine.length,
        pr_size_median: median(sizes), pr_size_p90: p90(sizes),
        review_hours_median: round1(median(waits)), review_hours_p90: round1(p90(waits)),
        reviews_per_reviewer: reviewers ? round1(reviews / reviewers) : null,
        prs_unreviewed: mine.filter((p) => !reviewedBeforeMerge(p)).length,
      });
      if (deploys) Object.assign(row, deployNumbers(deploys, team, repo, week, mine));
      rows.push(row);
    }
  }
  return rows;
}

/** `deploys`, `change_failure_rate` and `lead_time_hours_median` for one team (or repo) and week; all null with no production. */
function deployNumbers({ repos, list }, team, repo, week, mine) {
  const prod = new Set(repos.filter((x) => x.team === team && (repo === null || x.repo === repo)).map((x) => x.repo));
  if (!prod.size) return {};
  const done = list.filter((d) => d.team === team && prod.has(d.repo) && mondayOf(d.at) === week);
  const failed = done.filter((d) => !d.ok).length;
  const good = list.filter((d) => d.ok).sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
  const leads = mine.flatMap((p) => {
    if (!prod.has(p.repo) || !p.firstCommitAt) return [];
    const out = good.find((d) => d.repo === p.repo && Date.parse(d.at) >= Date.parse(p.mergedAt));
    return out ? [Math.max(0, (Date.parse(out.at) - Date.parse(p.firstCommitAt)) / 3_600_000)] : [];
  });
  return {
    deploys: done.length,
    change_failure_rate: done.length ? Math.round((failed / done.length) * 100) / 100 : null,
    lead_time_hours_median: round1(median(leads)),
  };
}

/** How a GitHub deployment ended, from its statuses: ok at its first success, failed at its first failure or error, else null (still running). */
export function githubOutcome(statuses) {
  const by = (state) => statuses.filter((s) => s.state === state).map((s) => s.created_at).sort()[0];
  const ok = by("success");
  if (ok) return { at: ok, ok: true };
  const bad = [by("failure"), by("error")].filter(Boolean).sort()[0];
  return bad ? { at: bad, ok: false } : null;
}

/** How an Azure Pipelines environment deployment ended: succeeded (with or without issues) or failed; null for canceled, skipped or running. */
export function azureOutcome(record) {
  const result = String(record.result ?? "").toLowerCase();
  if (!record.finishTime) return null;
  if (result === "succeeded" || result === "succeededwithissues" || result === "0" || result === "1") return { at: record.finishTime, ok: true };
  if (result === "failed" || result === "2") return { at: record.finishTime, ok: false };
  return null;
}

/**
 * True for an environment named like production: one of `names`, or ending in "-<name>" or "_<name>" (per-service
 * environments such as "billing-api-prod", seen on a real Azure DevOps project on 13 Dec). Case doesn't matter.
 */
export function isProduction(env, names) {
  const n = String(env).trim().toLowerCase();
  return [...names].some((p) => n === p || n.endsWith(`-${p}`) || n.endsWith(`_${p}`));
}

/** The environment names that count as production: the settings' "production" list, or production and prod. Case doesn't matter. */
export const productionNames = (settings) => new Set((settings?.production ?? ["production", "prod"]).map((n) => String(n).trim().toLowerCase()));

/** True when someone other than the author reviewed the PR before it merged: a review after the merge didn't gate it. */
export const reviewedBeforeMerge = (p) => !!p.firstReviewAt && Date.parse(p.firstReviewAt) <= Date.parse(p.mergedAt);

/** One CSV cell. A cell a spreadsheet would run as a formula gets a leading quote, as the hub writes them. */
export function csvCell(v) {
  let s = v === null || v === undefined ? "" : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(rows) {
  return [COLUMNS.join(","), ...rows.map((r) => COLUMNS.map((c) => csvCell(r[c])).join(","))].join("\r\n") + "\r\n";
}

/** Reads a CSV this script wrote (simple: no line breaks inside cells), so a rerun keeps the weeks it doesn't count again. */
export function readCsv(text) {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/).filter((l) => l.trim());
  if (!lines.length) return [];
  const cells = (l) => {
    const out = []; let cur = ""; let q = false;
    for (let i = 0; i < l.length; i++) {
      const ch = l[i];
      if (q) { if (ch === '"' && l[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true; else if (ch === ",") { out.push(cur); cur = ""; } else cur += ch;
    }
    out.push(cur);
    return out.map((c) => (/^'[=+\-@\t\r]/.test(c) ? c.slice(1) : c));
  };
  const head = cells(lines[0]);
  return lines.slice(1).map((l) => { const c = cells(l); return Object.fromEntries(head.map((h, i) => [h, c[i] === "" || c[i] === undefined ? null : c[i]])); });
}

/** Newer rows replace the same team and week; other weeks already in the file stay. Sorted by team, then week. */
export function mergeRows(old, add) {
  // A new run replaces every old row of the same team and week, so a file never holds team totals and repo rows
  // for the same week (switching "byRepo" on or off can't count a PR twice).
  const teamWeek = (r) => `${String(r.team_key).trim().toLowerCase()}|${r.week_start}`;
  const fresh = new Set(add.map(teamWeek));
  return [...old.filter((r) => !fresh.has(teamWeek(r))), ...add].sort((a, b) => String(a.team_key).localeCompare(String(b.team_key)) || String(a.repo_key ?? "").localeCompare(String(b.repo_key ?? "")) || String(a.week_start).localeCompare(String(b.week_start)));
}

/** The default period: the last `weeks` full weeks, Monday to Sunday, before today. */
export function lastFullWeeks(weeks, today = new Date()) {
  const thisMonday = mondayOf(today.toISOString());
  const to = new Date(Date.parse(`${thisMonday}T00:00:00Z`) - DAY).toISOString().slice(0, 10);
  const from = new Date(Date.parse(`${thisMonday}T00:00:00Z`) - weeks * 7 * DAY).toISOString().slice(0, 10);
  return { from, to };
}

// ---------- First setup: find clones (remote URLs only) ----------

/**
 * Where a clone's remote points, from its URL alone: Azure DevOps (dev.azure.com, ssh.dev.azure.com,
 * <org>.visualstudio.com) or GitHub (github.com, <name>.ghe.com). Null for anything else.
 */
export function parseRemote(url) {
  const u = String(url ?? "").trim().replace(/\/+$/, "").replace(/\.git$/, "");
  const dec = (x) => { try { return decodeURIComponent(x); } catch { return x; } };
  let m = u.match(/^https?:\/\/(?:[^@/]+@)?dev\.azure\.com\/([^/]+)\/([^/]+)\/_git\/([^/]+)$/i)
    ?? u.match(/^(?:ssh:\/\/)?(?:[^@/]+@)?ssh\.dev\.azure\.com[:/]v3\/([^/]+)\/([^/]+)\/([^/]+)$/i)
    ?? u.match(/^(?:ssh:\/\/)?(?:[^@/]+@)?vs-ssh\.visualstudio\.com[:/]v3\/([^/]+)\/([^/]+)\/([^/]+)$/i);
  if (m) return { source: "azure-devops", organization: dec(m[1]), project: dec(m[2]), repo: dec(m[3]) };
  m = u.match(/^https?:\/\/(?:[^@/]+@)?([^./]+)\.visualstudio\.com\/(?:DefaultCollection\/)?([^/]+)\/_git\/([^/]+)$/i);
  if (m) return { source: "azure-devops", organization: dec(m[1]), project: dec(m[2]), repo: dec(m[3]) };
  m = u.match(/^(?:https?:\/\/(?:[^@/]+@)?|(?:ssh:\/\/)?git@)(github\.com|[^/:@]+\.ghe\.com)[:/]([^/]+)\/([^/]+)$/i);
  if (m) return { source: "github", repo: `${m[2]}/${m[3]}`, ...(m[1].toLowerCase() === "github.com" ? {} : { host: m[1].toLowerCase() }) };
  return null;
}

/** Git clones under `folder`, up to `depth` folders down: [{ path, url }]. Reads each clone's remote URL, nothing else. */
export function findClones(folder, depth = 3) {
  const found = [];
  const walk = (dir, left) => {
    if (existsSync(resolve(dir, ".git"))) {
      try { found.push({ path: dir, url: run("git", ["-C", dir, "remote", "get-url", "origin"]) }); } catch { /* no origin */ }
      return;
    }
    if (left === 0) return;
    let entries = [];
    try { entries = readdirSync(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) if (e.isDirectory() && !e.name.startsWith(".") && e.name !== "node_modules") walk(resolve(dir, e.name), left - 1);
  };
  walk(folder, depth);
  return found;
}

/** A draft settings file from found clones: every repo once, with its clone, and "team" left for the user to fill. */
export function draftSettings(clones) {
  const repos = new Map();
  const skipped = [];
  for (const c of clones) {
    const r = parseRemote(c.url);
    if (!r) { skipped.push(c.path); continue; }
    const key = JSON.stringify([r.source, r.host, r.organization, r.project, r.repo].map((x) => String(x ?? "").toLowerCase()));
    if (!repos.has(key)) repos.set(key, { ...r, team: "", ...(r.source === "azure-devops" ? { clone: c.path } : {}) });
  }
  const sorted = [...repos.values()].sort((a, b) => [a.source, a.host ?? "", a.organization ?? "", a.project ?? "", a.repo].join("/").localeCompare([b.source, b.host ?? "", b.organization ?? "", b.project ?? "", b.repo].join("/")));
  return { settings: { schema: SETTINGS_SCHEMA, output: "delivery.csv", repos: sorted }, skipped };
}

/** A draft settings file from an Azure DevOps organisation's projects: all repos of each project, "team" left to fill. */
export function projectDraft(organization, projects) {
  const names = [...new Set(projects.filter((p) => !p.state || p.state === "wellFormed").map((p) => p.name))].sort((a, b) => a.localeCompare(b));
  return { schema: SETTINGS_SCHEMA, output: "delivery.csv", repos: names.map((project) => ({ source: "azure-devops", organization, project, repo: "*", team: "" })) };
}

/** Checks the settings file and says plainly what is wrong. */
export function checkSettings(s) {
  const problems = [];
  if (!s || typeof s !== "object") return ["the settings file is not a JSON object"];
  if (s.schema !== SETTINGS_SCHEMA) problems.push(`"schema" should be "${SETTINGS_SCHEMA}"`);
  if (!Array.isArray(s.repos) || !s.repos.length) problems.push('"repos" needs at least one repo');
  if (s.byRepo !== undefined && typeof s.byRepo !== "boolean") problems.push('"byRepo" should be true or false');
  if (s.production !== undefined && !(Array.isArray(s.production) && s.production.length && s.production.every((n) => typeof n === "string" && n.trim()))) problems.push('"production" should be a list of environment names, for example ["production"]');
  for (const [i, r] of (Array.isArray(s.repos) ? s.repos : []).entries()) {
    const at = `repo ${i + 1}`;
    if (!r || typeof r !== "object") { problems.push(`${at} is not an object`); continue; }
    if (!r.team || typeof r.team !== "string") problems.push(`${at} needs "team": the team's name as in people's profiles`);
    if (r.source === "azure-devops") {
      for (const k of ["organization", "project", "repo"]) if (!r[k]) problems.push(`${at} needs "${k}"`);
    } else if (r.source === "github") {
      if (!/^[^/\s]+\/[^/\s]+$/.test(r.repo ?? "")) problems.push(`${at} needs "repo" as owner/name, or owner/* for all of them`);
    } else problems.push(`${at} needs "source": "azure-devops" or "github"`);
  }
  return problems;
}

// ---------- Reading the sources (network, your own sign-in) ----------

function run(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32" && cmd !== "git", ...opts }).trim();
}

const expand = (p) => (p && p.startsWith("~") ? resolve(homedir(), p.slice(2)) : p);

async function getJson(url, token, what, page = null) {
  for (let attempt = 0; attempt < 4; attempt++) {
    let res;
    try {
      res = await fetch(url, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json", "User-Agent": "copilot-value-hub-delivery-kit" } });
    } catch (e) {
      // Node says only "fetch failed"; the cause names the network error (DNS, TLS, reset, timeout).
      if (attempt < 3) { await new Promise((r) => setTimeout(r, 2000 * (attempt + 1))); continue; }
      const cause = e.cause?.code ?? e.cause?.message ?? e.message;
      throw new Error(`${what}: could not reach ${new URL(url).host} (${cause}). Check your network or VPN, then run this again.`);
    }
    if (res.status === 429 || res.status >= 500) { await new Promise((r) => setTimeout(r, 2000 * (attempt + 1))); continue; }
    if (res.status === 401 || res.status === 403) throw new Error(`${what}: no access (${res.status}). Sign in again, or ask for read access to this repo.`);
    if (res.status === 404) throw new Error(what.startsWith("GitHub")
      ? `${what}: not found (404). GitHub answers 404 when the signed-in account can't see a private repo. Run \`gh auth status\` and put the account that opens this repo in the browser in "account" for this repo in the settings (no need to switch). For GitHub Enterprise with its own domain (…ghe.com), add "host" to the repo in the settings.`
      : `${what}: not found (404). Check the organisation, project and repo names.`);
    if (!res.ok) throw new Error(`${what}: the server answered ${res.status}.`);
    if (page) page.next = res.headers.get("x-ms-continuationtoken");
    return res.json();
  }
  throw new Error(`${what}: the server is busy; try again later.`);
}

// Azure DevOps (Azure Repos), REST API 7.1.
function azureToken() {
  try {
    return run("az", ["account", "get-access-token", "--resource", AZURE_DEVOPS_RESOURCE, "--query", "accessToken", "-o", "tsv"]);
  } catch {
    throw new Error("Azure CLI sign-in needed: run `az login` (install the Azure CLI first if `az` is not found), then run this again.");
  }
}

/** Lines added plus deleted between the PR's target and its merge, counted by git in your local clone. Null without one. */
function gitSize(repo, base, merge) {
  if (!repo || !base || !merge) return null;
  const git = (args) => run("git", ["-C", repo.dir, ...args], repo.env ? { env: { ...process.env, ...repo.env } } : {});
  const has = (sha) => { try { git(["cat-file", "-e", `${sha}^{commit}`]); return true; } catch { return false; } };
  try {
    for (const sha of [base, merge]) if (!has(sha)) git(["fetch", "--quiet", "origin", sha]);
    const stat = git(["diff", "--shortstat", base, merge]);
    const n = (re) => Number(stat.match(re)?.[1] ?? 0);
    return n(/(\d+) insertions?\(\+\)/) + n(/(\d+) deletions?\(-\)/);
  } catch {
    return null;
  }
}

/**
 * Where git counts lines for an Azure DevOps repo: the user's own clone when the settings name one, else a small copy
 * the script keeps in the data folder's .git-history/ (history only; file contents are fetched just for the PRs it counts).
 * It signs in with the same Azure CLI token, passed to git in its environment, never on the command line or on disk.
 */
function gitFor(r, token, home) {
  if (r.clone) return { dir: expand(r.clone) };
  const env = { GIT_CONFIG_COUNT: "1", GIT_CONFIG_KEY_0: "http.extraHeader", GIT_CONFIG_VALUE_0: `Authorization: Bearer ${token}`, GIT_TERMINAL_PROMPT: "0" };
  const dir = resolve(home, ".git-history", r.organization, r.project, `${r.repo}.git`);
  const url = `https://dev.azure.com/${encodeURIComponent(r.organization)}/${encodeURIComponent(r.project)}/_git/${encodeURIComponent(r.repo)}`;
  try {
    if (!existsSync(dir)) {
      process.stderr.write(`  Getting ${r.repo}'s history to count lines changed (once; later runs only fetch what's new)...\n`);
      mkdirSync(dirname(dir), { recursive: true });
      run("git", ["clone", "--quiet", "--bare", "--filter=blob:none", url, dir], { env: { ...process.env, ...env } });
    } else {
      run("git", ["-C", dir, "fetch", "--quiet", "origin", "+refs/heads/*:refs/heads/*"], { env: { ...process.env, ...env } });
    }
    return { dir, env };
  } catch {
    process.stderr.write(`  Could not get ${r.repo}'s history with git: PR sizes stay empty. Is git installed? You can also name a local clone with "clone".\n`);
    return null;
  }
}

/** Is this thread comment a review by someone other than the author: a written comment, or a vote? */
function adoReview(thread, comment, authorId) {
  if (comment.isDeleted || !comment.author || comment.author.id === authorId) return false;
  if (comment.commentType === "text") return true;
  // Votes appear as system comments in a thread whose properties say "VoteUpdate" (not in Microsoft's reference;
  // seen on a real project on 10 Dec). `--check` lists the thread types a project uses.
  const type = thread.properties?.CodeReviewThreadType;
  return comment.commentType === "system" && (type?.$value ?? type) === "VoteUpdate";
}

async function azurePrs(r, from, to, token, check, home, withCommits = false) {
  const base = `https://dev.azure.com/${encodeURIComponent(r.organization)}/${encodeURIComponent(r.project)}/_apis/git/repositories/${encodeURIComponent(r.repo)}`;
  const what = `Azure DevOps ${r.organization}/${r.project}/${r.repo}`;
  const list = [];
  for (let skip = 0; ; skip += 100) {
    const q = new URLSearchParams({
      "searchCriteria.status": "completed", "searchCriteria.queryTimeRangeType": "closed",
      "searchCriteria.minTime": `${from}T00:00:00Z`, "searchCriteria.maxTime": `${to}T23:59:59Z`,
      $top: "100", $skip: String(skip), "api-version": "7.1",
    });
    const page = await getJson(`${base}/pullrequests?${q}`, token, what);
    list.push(...(page.value ?? []));
    if ((page.value ?? []).length < 100) break;
  }
  const out = [];
  // Only when there are PRs to size: no history download for a repo with nothing merged.
  let repoGit;
  const sizeOf = (pr) => gitSize((repoGit ??= gitFor(r, token, home) ?? false) || null, pr.lastMergeTargetCommit?.commitId, pr.lastMergeCommit?.commitId);
  // --check: the field names of the first PR, and which thread types and comment types up to 20 PRs use.
  // Those are fixed labels such as "VoteUpdate" or "text", never names or text.
  const seen = { fields: null, threadTypes: new Set(), commentTypes: new Set(), sized: 0, checked: 0 };
  for (const pr of list) {
    if (!pr.closedDate || pr.closedDate.slice(0, 10) < from || pr.closedDate.slice(0, 10) > to) continue;
    const threads = (await getJson(`${base}/pullRequests/${pr.pullRequestId}/threads?api-version=7.1`, token, what)).value ?? [];
    if (check) {
      seen.fields ??= fieldNames({ pullRequest: pr, thread: threads[0] });
      for (const t of threads) {
        const type = t.properties?.CodeReviewThreadType;
        if (type) seen.threadTypes.add(String(type.$value ?? type));
        for (const c of t.comments ?? []) if (c.commentType) seen.commentTypes.add(String(c.commentType));
      }
      if (sizeOf(pr) !== null) seen.sized += 1;
      if (++seen.checked >= 20) break;
      continue;
    }
    const authorId = pr.createdBy?.id;
    let first = null;
    const reviewers = new Set();
    for (const t of threads) for (const c of t.comments ?? []) {
      if (!adoReview(t, c, authorId)) continue;
      reviewers.add(c.author.id);
      if (c.publishedDate && (!first || c.publishedDate < first)) first = c.publishedDate;
    }
    const firstCommitAt = withCommits
      ? ((await getJson(`${base}/pullRequests/${pr.pullRequestId}/commits?api-version=7.1&$top=250`, token, what)).value ?? []).map((c) => c.author?.date).filter(Boolean).sort()[0] ?? null
      : null;
    out.push({ team: r.team, repo: repoKey(r), mergedAt: pr.closedDate, readyAt: pr.creationDate, firstReviewAt: first, reviewers: [...reviewers],
      size: sizeOf(pr), firstCommitAt });
  }
  if (check && seen.fields) return [{ fields: [...seen.fields,
    `(${r.repo}, ${seen.checked} PRs) thread types: ${[...seen.threadTypes].sort().join(", ") || "none"}`,
    `(${r.repo}, ${seen.checked} PRs) comment types: ${[...seen.commentTypes].sort().join(", ") || "none"}`,
    `(${r.repo}, ${seen.checked} PRs) with a size from git: ${seen.sized}`] }];
  return out;
}

// GitHub, REST API.
/** Every page of a GitHub list, 100 at a time. */
async function allPages(url, token, what) {
  const out = [];
  for (let page = 1; ; page++) {
    const list = await getJson(`${url}?per_page=100&page=${page}`, token, what);
    out.push(...list);
    if (list.length < 100) return out;
  }
}

/** The token of the GitHub account to use: the one named in "account", else the active one. Never switches accounts. */
function githubToken(host, account) {
  try {
    return run("gh", ["auth", "token", ...(host ? ["--hostname", host] : []), ...(account ? ["--user", account] : [])]);
  } catch {
    throw new Error(account
      ? `GitHub CLI has no sign-in for the account "${account}"${host ? ` on ${host}` : ""}: run \`gh auth login\` with that account (it keeps your other accounts), then run this again.`
      : "GitHub CLI sign-in needed: run `gh auth login` (install the GitHub CLI first if `gh` is not found), then run this again.");
  }
}

async function githubPrs(r, from, to, token, check, withCommits = false) {
  // GitHub Enterprise Cloud with data residency (for example "acme.ghe.com") has its own API host.
  const api = r.host ? `https://api.${r.host}/repos/${r.repo}` : `https://api.github.com/repos/${r.repo}`;
  const what = `GitHub ${r.repo}`;
  const out = [];
  // Closed PRs, most recently updated first: a PR merged in the period was updated in it or later.
  for (let page = 1; ; page++) {
    const list = await getJson(`${api}/pulls?state=closed&sort=updated&direction=desc&per_page=100&page=${page}`, token, what);
    for (const pr of list) {
      const merged = pr.merged_at?.slice(0, 10);
      if (!merged || merged < from || merged > to) continue;
      const full = await getJson(`${api}/pulls/${pr.number}`, token, what);
      const reviews = await allPages(`${api}/pulls/${pr.number}/reviews`, token, what);
      const events = await allPages(`${api}/issues/${pr.number}/timeline`, token, what);
      if (check) return [{ fields: fieldNames({ pullRequest: full, review: reviews[0], event: events[0] }) }];
      const author = pr.user?.login;
      const human = reviews.filter((v) => v.submitted_at && v.user && v.user.type !== "Bot" && v.user.login !== author);
      const ready = events.filter((e) => e.event === "ready_for_review" && e.created_at).map((e) => e.created_at).sort().at(-1);
      const firstCommitAt = withCommits
        ? (await getJson(`${api}/pulls/${pr.number}/commits?per_page=100`, token, what)).map((c) => c.commit?.author?.date).filter(Boolean).sort()[0] ?? null
        : null;
      out.push({ team: r.team, repo: repoKey(r), mergedAt: pr.merged_at, readyAt: ready ?? pr.created_at,
        firstReviewAt: human.map((v) => v.submitted_at).sort()[0] ?? null, reviewers: [...new Set(human.map((v) => v.user.login))],
        size: typeof full.additions === "number" && typeof full.deletions === "number" ? full.additions + full.deletions : null, firstCommitAt });
    }
    if (list.length < 100 || (list.at(-1)?.updated_at ?? "").slice(0, 10) < from) break;
  }
  return out;
}

// Production deployments (decision 229). Null when the repo has no production environment: its three columns stay empty.

/** No environment matched: say which ones exist (names only), so the user can put theirs in "production". */
function noProduction(found, where) {
  process.stderr.write(found.length
    ? `  ${where}: ${found.join(", ")}. If one of them is production, add it to "production" in the settings.\n`
    : `  No ${where}: deployments that don't go through them (for example Terraform Enterprise or a release tool) can't be counted.\n`);
  return null;
}

/** A source that has no environments at all (404) has no production; any other failure is said, and is not taken for "none". */
function cantRead(e) {
  if (/\(404\)/.test(e.message)) return null;
  process.stderr.write(`  Could not read production deployments: ${e.message} Deployments and lead time stay empty.\n`);
  return false;
}

/** A GitHub repo's production deployments finished since `from`: { team, repo, at, ok }. Null with no production environment. */
async function githubDeployments(r, from, token, names) {
  const api = r.host ? `https://api.${r.host}/repos/${r.repo}` : `https://api.github.com/repos/${r.repo}`;
  const what = `GitHub ${r.repo} deployments`;
  let envs;
  try { envs = (await getJson(`${api}/environments?per_page=100`, token, what)).environments ?? []; } catch (e) { return cantRead(e); }
  const prod = envs.map((e) => e.name).filter((n) => isProduction(n, names));
  if (!prod.length) return noProduction(envs.map((e) => e.name), "GitHub environments");
  const out = [];
  for (const env of prod) {
    for (let page = 1; ; page++) {
      const list = await getJson(`${api}/deployments?environment=${encodeURIComponent(env)}&per_page=100&page=${page}`, token, what);
      for (const d of list) {
        if ((d.created_at ?? "").slice(0, 10) < from) continue;
        const end = githubOutcome(await getJson(`${api}/deployments/${d.id}/statuses?per_page=100`, token, what));
        if (end) out.push({ team: r.team, repo: repoKey(r), ...end });
      }
      if (list.length < 100 || (list.at(-1)?.created_at ?? "").slice(0, 10) < from) break;
    }
  }
  return out;
}

/**
 * An Azure DevOps project's production deployments finished since `from`, from its pipeline environments, each with the
 * repo its run built: { repo name, at, ok }. Read once per project and shared by its repos. Null with no production environment.
 */
async function azureProjectDeployments(r, from, token, names) {
  const root = `https://dev.azure.com/${encodeURIComponent(r.organization)}/${encodeURIComponent(r.project)}/_apis`;
  const what = `Azure DevOps ${r.organization}/${r.project} environments`;
  let envs;
  try { envs = (await getJson(`${root}/distributedtask/environments?api-version=7.1&$top=1000`, token, what)).value ?? []; } catch (e) { return cantRead(e); }
  const prod = envs.filter((e) => isProduction(e.name, names));
  if (!prod.length) return noProduction(envs.map((e) => e.name), `pipeline environments in ${r.project}`);
  const builds = new Map();
  const out = [];
  for (const env of prod) {
    let next = "";
    for (;;) {
      const page = {};
      const url = `${root}/distributedtask/environments/${env.id}/environmentdeploymentrecords?api-version=7.1&top=100${next ? `&continuationToken=${encodeURIComponent(next)}` : ""}`;
      const records = (await getJson(url, token, what, page)).value ?? [];
      for (const rec of records) {
        const end = azureOutcome(rec);
        if (!end || end.at.slice(0, 10) < from || !rec.owner?.id) continue;
        if (!builds.has(rec.owner.id)) {
          const run = await getJson(`${root}/build/builds/${rec.owner.id}?api-version=7.1`, token, what).catch(() => null);
          builds.set(rec.owner.id, run?.repository?.type === "TfsGit" ? run.repository.name : null);
        }
        const repo = builds.get(rec.owner.id);
        if (repo) out.push({ repo, ...end });
      }
      const oldest = records.map((x) => x.finishTime ?? x.startTime ?? "").filter(Boolean).sort()[0] ?? "";
      if (!page.next || !records.length || oldest.slice(0, 10) < from) break;
      next = page.next;
    }
  }
  return out;
}

/** Every repo name in an Azure DevOps project (disabled ones left out) or a GitHub organisation (archived ones left out). */
async function listProjects(organization, token) {
  const all = [];
  for (let skip = 0; ; skip += 500) {
    const url = `https://dev.azure.com/${encodeURIComponent(organization)}/_apis/projects?api-version=7.1&$top=500&$skip=${skip}`;
    const page = (await getJson(url, token, `Azure DevOps ${organization}`)).value ?? [];
    all.push(...page);
    if (page.length < 500) return all;
  }
}

async function listRepos(r, token) {
  if (r.source === "azure-devops") {
    const url = `https://dev.azure.com/${encodeURIComponent(r.organization)}/${encodeURIComponent(r.project)}/_apis/git/repositories?api-version=7.1`;
    const list = (await getJson(url, token, `Azure DevOps ${r.organization}/${r.project}`)).value ?? [];
    return list.filter((x) => !x.isDisabled).map((x) => x.name).sort();
  }
  const owner = r.repo.slice(0, -2);
  const base = r.host ? `https://api.${r.host}` : "https://api.github.com";
  const list = await allPages(`${base}/orgs/${encodeURIComponent(owner)}/repos`, token, `GitHub ${owner}`);
  return list.filter((x) => !x.archived).map((x) => x.name).sort();
}

/** The field names of an object, nested with dots, without any value: safe to share when checking a source. */
export function fieldNames(obj, prefix = "") {
  if (!obj || typeof obj !== "object") return [];
  return Object.entries(obj).flatMap(([k, v]) => {
    const name = prefix ? `${prefix}.${k}` : k;
    if (Array.isArray(v)) return [name, ...fieldNames(v[0], `${name}[]`)];
    return v && typeof v === "object" ? [name, ...fieldNames(v, name)] : [name];
  });
}

// ---------- The command ----------

function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--check" || a === "--by-repo") out[a.slice(2)] = true;
    else if (a.startsWith("--")) out[a.slice(2)] = argv[++i];
  }
  return out;
}

async function main() {
  const a = args(process.argv.slice(2));
  if (a["find-projects"]) {
    // First setup: every project of one Azure DevOps organisation, as a draft to fill in. Names only, nothing written.
    const org = String(a["find-projects"]).replace(/^https?:\/\/dev\.azure\.com\//i, "").replace(/\/.*$/, "");
    const settings = projectDraft(org, await listProjects(org, azureToken()));
    process.stdout.write(`${JSON.stringify(settings, null, 2)}\n`);
    process.stderr.write(`${settings.repos.length} projects found in ${org}. Fill in "team" for each, drop the ones to leave out (or list single repos instead of "*"), and save it as ${DEFAULT_SETTINGS}.\n`);
    return;
  }
  if (a["find-repos"]) {
    // First setup: a draft to fill in ("team"), printed only. Nothing is written and nothing is read from the network.
    const folder = resolve(expand(a["find-repos"]));
    const { settings, skipped } = draftSettings(findClones(folder));
    process.stdout.write(`${JSON.stringify(settings, null, 2)}\n`);
    process.stderr.write(`${settings.repos.length} repos found in ${folder}. Fill in "team" for each, drop the ones to leave out, and save it as ${DEFAULT_SETTINGS}.\n`);
    if (skipped.length) process.stderr.write(`${skipped.length} clones skipped: their remote is neither Azure DevOps nor GitHub.\n`);
    return;
  }
  const settingsPath = resolve(expand(a.settings ?? DEFAULT_SETTINGS));
  if (!existsSync(settingsPath)) throw new Error(`No settings file at ${settingsPath}. Ask your agent to "make my delivery file", or write one as shown at the top of this script.`);
  const home = dirname(settingsPath);
  const settings = JSON.parse(readFileSync(settingsPath, "utf8"));
  const problems = checkSettings(settings);
  if (problems.length) throw new Error(`The settings file needs a fix: ${problems.join("; ")}.`);
  const isDay = (d) => /^\d{4}-\d{2}-\d{2}$/.test(d ?? "") && !Number.isNaN(Date.parse(`${d}T00:00:00Z`));
  const period = a.from || a.to ? { from: a.from, to: a.to } : lastFullWeeks(Number(a.weeks ?? 8));
  if (!isDay(period.from) || !isDay(period.to) || period.from > period.to) throw new Error("Give --from and --to as YYYY-MM-DD, with --from first.");
  // Whole weeks only, so a week is never half counted: from its Monday to its Sunday.
  period.from = mondayOf(`${period.from}T00:00:00Z`);
  period.to = new Date(Date.parse(`${mondayOf(`${period.to}T00:00:00Z`)}T00:00:00Z`) + 6 * DAY).toISOString().slice(0, 10);

  const tokens = {};
  const tokenFor = (r) => {
    if (r.source === "azure-devops") return (tokens.azure ??= azureToken());
    const key = `github:${r.host ?? ""}:${r.account ?? ""}`;
    return (tokens[key] ??= githubToken(r.host, r.account));
  };
  const repos = [];
  for (const r of settings.repos) {
    const all = r.source === "github" ? r.repo.endsWith("/*") : r.repo === "*";
    if (!all) { repos.push(r); continue; }
    const names = (await listRepos(r, tokenFor(r))).filter((n) => !(r.exclude ?? []).includes(n));
    process.stderr.write(`${r.source === "github" ? r.repo : `${r.project}/*`}: ${names.length} repos for ${r.team}.\n`);
    for (const n of names) {
      const clone = r.clones ? resolve(expand(r.clones), n) : undefined;
      repos.push({ ...r, repo: r.source === "github" ? `${r.repo.slice(0, -2)}/${n}` : n, clone: clone && existsSync(clone) ? clone : undefined });
    }
  }
  const prs = [];
  const names = productionNames(settings);
  const deploys = { repos: [], list: [] };
  const projects = new Map();
  for (const r of repos) {
    const name = r.source === "github" ? r.repo : `${r.project}/${r.repo}`;
    process.stderr.write(`Reading ${name} (${r.team}), ${period.from} to ${period.to}...\n`);
    const before = prs.length;
    let done = null;
    if (r.source === "azure-devops") {
      const key = `${r.organization}/${r.project}`.toLowerCase();
      if (!projects.has(key)) projects.set(key, await azureProjectDeployments(r, period.from, tokenFor(r), names));
      const all = projects.get(key);
      done = all && all.filter((d) => d.repo.toLowerCase() === r.repo.toLowerCase()).map((d) => ({ ...d, team: r.team, repo: repoKey(r) }));
      // The project deploys to production, but no run of this repo did since the start: not counted as production.
      if (done && !done.length) { process.stderr.write(`  No production deployments of this repo since ${period.from}: deployments and lead time stay empty.\n`); done = false; }
    } else {
      done = await githubDeployments(r, period.from, tokenFor(r), names);
    }
    if (done) {
      deploys.repos.push({ team: r.team, repo: repoKey(r) });
      deploys.list.push(...done);
      process.stderr.write(`  ${done.length} production deployments, ${done.filter((d) => !d.ok).length} failed.\n`);
    } else if (done === null) process.stderr.write(`  No production environment (${[...names].join(", ")}, or a name ending in -${[...names][0]}): deployments and lead time stay empty.\n`);
    if (r.source === "azure-devops") {
      prs.push(...(await azurePrs(r, period.from, period.to, tokenFor(r), a.check, home, !!done)));
    } else {
      prs.push(...(await githubPrs(r, period.from, period.to, tokenFor(r), a.check, !!done)));
    }
    if (!a.check && prs.length > before) process.stderr.write(`  ${prs.length - before} merged PRs.\n`);
    if (prs.length === before) process.stderr.write(`  No merged PRs in ${name} from ${period.from} to ${period.to}.${a.check ? " Try a longer period, for example --weeks 26." : ""}\n`);
  }
  if (a.check) {
    // Field names and fixed labels only, never names or text: safe to share when checking a source.
    process.stdout.write("Check only: no file is written. Run again without --check to write the delivery file.\n");
    // The full field list once; then, per repo, only the summary lines (thread types, comment types, sizes).
    prs.forEach((p, i) => process.stdout.write(`${(i === 0 ? p.fields : p.fields.filter((f) => f.startsWith("("))).join("\n")}\n---\n`));
    return;
  }
  const byRepo = Boolean(a["by-repo"] || settings.byRepo);
  const rows = teamWeekRows(prs, repos.map((r) => (byRepo ? { team: r.team, repo: repoKey(r) } : r.team)), period.from, period.to, deploys);
  const out = resolve(dirname(settingsPath), expand(settings.output ?? "delivery.csv"));
  const old = existsSync(out) ? readCsv(readFileSync(out, "utf8")) : [];
  writeFileSync(out, toCsv(mergeRows(old, rows)));
  const noSize = prs.filter((p) => p.size === null).length;
  const noReview = prs.filter((p) => !reviewedBeforeMerge(p)).length;
  process.stdout.write([
    `Wrote ${out}`,
    `${rows.length} rows: ${new Set(rows.map((r) => r.team_key)).size} teams, ${byRepo ? `${new Set(rows.map((r) => r.repo_key)).size} repos, ` : ""}${new Set(rows.map((r) => r.week_start)).size} weeks, ${prs.length} merged PRs.`,
    noSize ? `${noSize} PRs have no size (no local clone, or git could not find their commits).` : "",
    noReview ? `${noReview} PRs merged without a review by someone other than their author: they are in prs_unreviewed, not in review times.` : "",
    "Load it on the hub's team board, in Files and data. It holds counts only, no names.",
  ].filter(Boolean).join("\n") + "\n");
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((e) => { process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`); process.exit(1); });
}
