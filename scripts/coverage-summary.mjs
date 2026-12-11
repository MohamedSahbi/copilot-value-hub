// Prints the unit test coverage from `npm run test:coverage` as a Markdown table, for the CI job summary.
import { existsSync, readFileSync } from "node:fs";

const file = "coverage/coverage-summary.json";
if (existsSync(file)) {
  const total = JSON.parse(readFileSync(file, "utf8")).total;
  console.log("### Unit test coverage (src/**/*.ts)\n\n| | % |\n|---|---|");
  for (const k of ["statements", "branches", "functions", "lines"]) console.log(`| ${k} | ${total[k].pct} |`);
}
