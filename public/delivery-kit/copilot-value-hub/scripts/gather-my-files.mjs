#!/usr/bin/env node
// Copilot Value Hub: gathers your own files for "Where am I with AI?" (/me) into one folder,
// ~/copilot-value-hub-data/me/, so the page can load them all at once with "Load my files".
// Runs on your computer. Nothing is sent anywhere, and nothing is printed but file kinds and counts.
// Needs Node 18 or later; the AI Fluency command needs Node 22.14 or later. No packages to install.
//
//   node gather-my-files.mjs                          runs the AI Fluency command, writes me/fluency-<computer>.json
//   node gather-my-files.mjs --look-in ~/Downloads    also copies your profile files (and a usage export) found there
//   node gather-my-files.mjs --no-fluency --look-in ~/Downloads   only copies files
//   node gather-my-files.mjs --look-in ~/Downloads --handle dev-ana   copies only profile files with your GitHub handle
//
// --look-in reads only the top of the folder named (no subfolders), and only .json and .ndjson files. It copies:
//   - profile files (the hub's "cvh.profile" files): the newest and the older ones, which hold your older results.
//     With --handle, a profile file with another handle (a colleague's, sent to a lead) is left where it is;
//   - a GitHub Copilot usage export (NDJSON), if one is there. Getting one needs an org admin.
// Team packs are left where they are: they hold other people's answers and belong in Files and data.

import { execFileSync } from "node:child_process";
import { closeSync, copyFileSync, existsSync, mkdirSync, openSync, readdirSync, readFileSync, readSync, statSync, writeFileSync } from "node:fs";
import { homedir, hostname } from "node:os";
import { basename, resolve } from "node:path";
import { pathToFileURL } from "node:url";

/** The kit's one folder, and the subfolder for your /me files. */
export const DATA_FOLDER = resolve(homedir(), "copilot-value-hub-data");
export const MY_FOLDER = resolve(DATA_FOLDER, "me");
export const FLUENCY_PACKAGE = "@rajbos/ai-engineering-fluency";
const MAX_JSON_MB = 20;
const MAX_USAGE_MB = 500; // the same limits as the hub

/** What a file is, from what is inside it (never from its name): profile, teampack, fluency, usage or null. */
export function kindOf(text) {
  const t = text.replace(/^\uFEFF/, "").trimStart();
  if (t.startsWith("{")) {
    let json;
    try { json = JSON.parse(t); } catch { json = undefined; }
    if (json && typeof json === "object" && !Array.isArray(json)) {
      const schema = typeof json.schema === "string" ? json.schema : "";
      if (/^cvh\.profile\/\d/.test(schema)) return "profile";
      if (/^cvh\.teampack\/\d/.test(schema)) return "teampack";
      if (Array.isArray(json.categories) && json.categories.some((c) => c && typeof c.category === "string" && typeof c.stage === "number")) return "fluency";
      if (isUsageLine(json)) return "usage";
      return null;
    }
    // Not one JSON document: maybe NDJSON, one object per line.
    const first = t.split(/\r?\n/, 1)[0];
    try { return isUsageLine(JSON.parse(first)) ? "usage" : null; } catch { return null; }
  }
  return null;
}

function isUsageLine(o) {
  if (!o || typeof o !== "object" || Array.isArray(o)) return false;
  const login = o.user_login ?? o.login ?? (typeof o.user === "string" ? o.user : o.user?.login);
  return typeof login === "string" && login.length > 0 && typeof o.day === "string";
}

/** A safe file name for this computer's AI Fluency file: one per computer, so a rerun replaces it and never counts twice. */
export function fluencyFileName(host = hostname()) {
  const slug = host.toLowerCase().replace(/\.local$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return `fluency-${slug || "this-computer"}.json`;
}

/** The files to copy from one folder: profile files and usage exports, newest first. Reads only the top of the folder. */
export function findMyFiles(folder, handle = "") {
  const found = { copy: [], teampacks: 0, others: 0, other: 0 };
  const key = (h) => String(h).trim().replace(/^@/, "").toLowerCase();
  for (const name of readdirSync(folder)) {
    if (!/\.(json|ndjson|jsonl)$/i.test(name) || name.startsWith(".")) continue;
    const path = resolve(folder, name);
    let st;
    try { st = statSync(path); } catch { continue; }
    if (!st.isFile()) continue;
    if (st.size > MAX_USAGE_MB * 1024 * 1024) { found.other++; continue; }
    // Our files and AI Fluency files are small and read whole; for a large file, the first line tells a usage export.
    const big = st.size > MAX_JSON_MB * 1024 * 1024;
    const text = big ? readHead(path) : readFileSync(path, "utf8");
    const kind = kindOf(text);
    if (big && kind !== "usage") { found.other++; continue; }
    if (kind === "profile" && handle) {
      const theirs = JSON.parse(text.replace(/^\uFEFF/, "")).profile?.handle;
      if (typeof theirs === "string" && theirs.trim() && key(theirs) !== key(handle)) { found.others++; continue; }
    }
    if (kind === "profile" || kind === "usage") found.copy.push({ path, name, kind, time: st.mtimeMs });
    else if (kind === "teampack") found.teampacks++;
    else found.other++;
  }
  found.copy.sort((a, b) => b.time - a.time);
  return found;
}

/** The first 64 KB of a file, enough for the first line of a usage export. */
function readHead(path) {
  const fd = openSync(path, "r");
  try {
    const buf = Buffer.alloc(64 * 1024);
    return buf.subarray(0, readSync(fd, buf, 0, buf.length, 0)).toString("utf8");
  } finally { closeSync(fd); }
}

/** Copies the files into the folder; a copy that is already there and not older than the file is left as it is. Returns the names written. */
export function copyInto(files, folder) {
  mkdirSync(folder, { recursive: true });
  const written = [];
  for (const f of files) {
    const to = resolve(folder, basename(f.name));
    const from = statSync(f.path);
    if (existsSync(to)) {
      const there = statSync(to);
      if (there.size === from.size && there.mtimeMs >= from.mtimeMs) continue;
    }
    copyFileSync(f.path, to);
    written.push(basename(f.name));
  }
  return written;
}

function nodeOk(min = [22, 14]) {
  const [maj, minor] = process.versions.node.split(".").map(Number);
  return maj > min[0] || (maj === min[0] && minor >= min[1]);
}

/** Runs `npx -y @rajbos/ai-engineering-fluency fluency --json` and writes its output. Returns the file name, or a reason. */
function runFluency(folder) {
  if (!nodeOk()) return { error: `The AI Fluency command needs Node.js 22.14 or later; this is ${process.versions.node}.` };
  let out;
  try {
    out = execFileSync(process.platform === "win32" ? "npx.cmd" : "npx", ["-y", FLUENCY_PACKAGE, "fluency", "--json"], {
      encoding: "utf8", maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"], shell: process.platform === "win32",
    });
  } catch (e) {
    return { error: `The AI Fluency command failed${e && typeof e.status === "number" ? ` (exit ${e.status})` : ""}. Run it yourself to see why: npx -y ${FLUENCY_PACKAGE} fluency --json` };
  }
  if (kindOf(out) !== "fluency") return { error: "The AI Fluency command gave no stages. Is GitHub Copilot used on this computer (VS Code, Copilot CLI, Visual Studio or JetBrains)?" };
  mkdirSync(folder, { recursive: true });
  const name = fluencyFileName();
  writeFileSync(resolve(folder, name), out);
  return { name };
}

function expand(p) {
  return p.startsWith("~") ? resolve(homedir(), p.slice(p.startsWith("~/") || p.startsWith("~\\") ? 2 : 1)) : p;
}

function args(argv) {
  const a = { lookIn: [], fluency: true };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--look-in") a.lookIn.push(argv[++i]);
    else if (argv[i] === "--no-fluency") a.fluency = false;
    else if (argv[i] === "--to") a.to = argv[++i];
    else if (argv[i] === "--handle") a.handle = argv[++i];
    else throw new Error(`Unknown option ${argv[i]}. See the top of this script.`);
  }
  return a;
}

async function main() {
  const a = args(process.argv.slice(2));
  const folder = a.to ? resolve(expand(a.to)) : MY_FOLDER;
  mkdirSync(folder, { recursive: true });
  const lines = [];
  if (a.fluency) {
    process.stderr.write("Running the AI Fluency command (it reads the Copilot session logs on this computer; the first run can take a few minutes)...\n");
    const r = runFluency(folder);
    lines.push(r.name ? `AI Fluency file: ${r.name}` : r.error);
  }
  for (const look of a.lookIn) {
    const from = resolve(expand(look));
    if (!existsSync(from) || !statSync(from).isDirectory()) { lines.push(`${from} is not a folder.`); continue; }
    const found = findMyFiles(from, a.handle);
    const written = copyInto(found.copy, folder);
    const profiles = found.copy.filter((f) => f.kind === "profile").length;
    const usage = found.copy.filter((f) => f.kind === "usage").length;
    lines.push(`From ${from}: ${profiles} profile ${profiles === 1 ? "file" : "files"}, ${usage} usage ${usage === 1 ? "export" : "exports"}${written.length < found.copy.length ? ` (${found.copy.length - written.length} already in the folder)` : ""}.`);
    if (found.others) lines.push(`${found.others} profile ${found.others === 1 ? "file" : "files"} with another handle left where ${found.others === 1 ? "it is" : "they are"}.`);
    if (found.teampacks) lines.push(found.teampacks === 1
      ? "1 team pack left where it is: it holds other people's answers and goes in Files and data."
      : `${found.teampacks} team packs left where they are: they hold other people's answers and go in Files and data.`);
  }
  const all = readdirSync(folder).filter((n) => !n.startsWith(".") && /\.(ndjson|jsonl|json)$/i.test(n));
  if (!all.some((n) => statSync(resolve(folder, n)).isFile() && kindOf(readHead(resolve(folder, n))) === "usage")) {
    lines.push("No usage export yet. Only an org admin can download it: ask yours, or your lead, for a file with only your rows, and save it in this folder.");
  }
  lines.push(`Your files are in ${folder}. On the hub's "Where am I with AI?" page, choose "Load my files" and pick this folder.`);
  process.stdout.write(`${lines.join("\n")}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch((e) => { process.stderr.write(`${e instanceof Error ? e.message : String(e)}\n`); process.exit(1); });
}
