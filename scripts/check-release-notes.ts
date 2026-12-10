// CI entry point: reads PR_TITLE and PR_BODY from the environment and the changed files, one per line, from the file named first.
import { readFileSync } from "node:fs";
import { checkReleaseNotes } from "./release-notes.ts";

const files = readFileSync(process.argv[2], "utf8").split("\n").map((f) => f.trim()).filter(Boolean);
const result = checkReleaseNotes(process.env.PR_TITLE ?? "", process.env.PR_BODY, files);
if (result.ok) {
  console.log(result.skipped ? "Not a feat or fix PR: nothing to check." : "Title length and Coming next are fine.");
} else {
  for (const r of result.reasons) console.log(`::error title=Release notes::${r}`);
  process.exit(1);
}
