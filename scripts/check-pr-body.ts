// CI entry point: reads the PR body from the PR_BODY environment variable (never from the command line).
import { checkPrBody } from "./pr-body.ts";

const result = checkPrBody(process.env.PR_BODY);
if (result.ok) {
  console.log(result.how === "steps" ? 'Found the "How to test" steps.' : 'Found a "No test data:" line.');
} else {
  console.log(`::error title=How to test::${result.reason}`);
  process.exit(1);
}
