---
name: delivery-data
description: 'Two jobs for Copilot Value Hub. (1) Make or update the delivery file: merged PRs, PR size and time to first review per team and week, from Azure DevOps (Azure Repos) or GitHub, with no names. Use when the user says "make my delivery file" or "update my delivery file", or asks for their team''s PR stats, review times or PR sizes for Copilot Value Hub. (2) Gather my files for "Where am I with AI?" (/me): run the AI Fluency command and collect my profile files and usage export into one folder. Use when the user says "gather my files", "get my files for /me", "get my AI Fluency file" or "update my AI Fluency file" for Copilot Value Hub.'
---

# Copilot Value Hub kit

This skill has two jobs. **For "gather my files" (the files for "Where am I with AI?"), read `my-files.md` in this skill's folder and follow it instead of the steps below.** Everything else on this page is about the delivery file.

## Make the delivery file

The delivery file is a CSV with one row per team and week (or per repo and week, if the user asks): merged PRs, lines changed per PR, hours to first review and reviews per reviewer. It fills "Time to first review, with PR size" on the Copilot Value Hub team board. The script beside this file does all the counting on this computer, with the user's own sign-in. Only counts go into the file: no names, titles or code.

### Rules

- Run `make-delivery-file.mjs` (in this skill's folder) for the counting. Never count PRs yourself or through MCP servers: the script gives the same numbers every time and keeps names out of the conversation.
- Never look through the user's folders without asking first, and only the folder they name.
- Never ask for, paste or store a token. Sign-in is `az login` (Azure DevOps) or `gh auth login` (GitHub), done by the user.
- Don't print PR titles, people's names or emails in the chat. Talk about teams, weeks and counts only.
- Everything lives in one folder, `~/copilot-value-hub-data/`: the settings (`delivery-settings.json`), the delivery file (`delivery.csv`) and the script's git history copies (`.git-history/`). Keep the answers in the settings file, so the next run needs one sentence. Don't put files anywhere else.

### Steps

1. **Find the settings** in `~/copilot-value-hub-data/delivery-settings.json` (create the folder if it's missing). If the file is there, read it, say which repos and teams it covers in one line, and go to step 3.
2. **First run: ask the setup questions,** one message, and write the settings file from the answers.
   - Start with: "Do you keep your clones in one folder, for example ~/Repositories?" If yes, ask for permission in plain words first: "May I look in <folder> for git clones and read only their remote addresses? No code, history or files are read." Run it only after a clear yes, and only on the folder they named; if they say no, ask the questions below instead. Then run `node <this-skill-folder>/make-delivery-file.mjs --find-repos <folder>`. It reads only the clones' remote URLs and prints a draft settings file: every Azure DevOps and GitHub repo found, with its organisation, project, domain and clone. Show it grouped by organisation and project, ask which team owns each group (or repo), and which to leave out (forks, personal repos). Then ask only what the draft can't know, below, for repos that aren't cloned.
   - If the user gives only an Azure DevOps organisation, run `node <this-skill-folder>/make-delivery-file.mjs --find-projects <org>` (after the sign-in check, step 3). It prints a draft with every project of that organisation, all repos of each. Ask which team owns each project and which projects to leave out.
   - Where the code is, and how many places: one or more Azure DevOps organisations (each with one or more projects), one or more GitHub organisations or accounts, or a mix of both. Ask this first, then go through each place in turn. Every repo entry names its own source, organisation and project, so any mix fits in one settings file and one delivery file.
   - Azure DevOps: the organisation (the part after `dev.azure.com/`), the project and the repos. To list repos, offer `az repos list --organization https://dev.azure.com/<org> --project <project> --query "[].name" -o tsv` (needs `az extension add --name azure-devops`).
   - GitHub: the repos as `owner/name`. To list them, offer `gh repo list <owner> --limit 200 --json name -q ".[].name"`. If the company's GitHub has its own domain (`<name>.ghe.com`), add `"host": "<name>.ghe.com"` to each of its repos. If `gh auth status` lists more than one account, ask which one can open these repos and put it in `"account": "<login>"` on each GitHub repo. The script then reads with that account and leaves the active one as it is; don't run `gh auth switch`.
   - Several repos can belong to one team: list each. When one team owns a whole Azure DevOps project or GitHub organisation, use `"repo": "*"` (Azure DevOps) or `"repo": "<owner>/*"` (GitHub) instead, with `"exclude": ["repo-a"]` for repos to skip, and optionally `"clones"` (below). Disabled and archived repos are left out.
   - Which team owns each repo. Use the team's name exactly as people wrote it in their hub profiles, for example `Customer Portal`; that is how the board matches the rows.
   - Nothing to clone: Azure DevOps doesn't report lines changed, so the script keeps a small history-only copy of each repo in `~/copilot-value-hub-data/.git-history/` and counts with git (the first run per repo takes a little longer). If the user already has a clone, `"clone"` (one repo) or `"clones"` (a folder of clones) can point at it instead.

   - Whether they want each repo's numbers too. One row per team and week is the default; with `"byRepo": true` the file has one row per repo and week, and the hub still shows team totals. For a single run, `--by-repo` does the same.

   ```json
   {
     "schema": "cvh.delivery-settings/1",
     "output": "delivery.csv",
     "repos": [
       { "source": "azure-devops", "organization": "contoso", "project": "Web", "repo": "portal", "team": "Customer Portal" },
       { "source": "azure-devops", "organization": "contoso", "project": "Mobile", "repo": "*", "team": "Customer Portal" },
       { "source": "azure-devops", "organization": "contoso-labs", "project": "Tools", "repo": "*", "exclude": ["sandbox"], "team": "Fleet Insights" },
       { "source": "github", "repo": "contoso/fleet-api", "team": "Fleet Insights" },
       { "source": "github", "repo": "contoso-oss/*", "account": "work-login", "team": "Fleet Insights" }
     ]
   }
   ```
3. **Check the sign-in** with `az account show` or `gh auth status`. If it fails, ask the user to run `az login` or `gh auth login`, and wait.
4. **Run the script.** The user approves the command; you don't need to explain it line by line.
   - Default, the last 8 full weeks: `node <this-skill-folder>/make-delivery-file.mjs` (it reads `~/copilot-value-hub-data/delivery-settings.json` and writes `~/copilot-value-hub-data/delivery.csv`)
   - A period the user names ("last month", "since 1 October"): add `--from YYYY-MM-DD --to YYYY-MM-DD`. Weeks always run Monday to Sunday.
   - The script keeps the weeks already in the file and replaces the ones it counts again.
5. **Check the CSV** before you hand it over: the header starts with `team_key,repo_key,week_start,prs_merged`; there is one row per team and week (or per repo and week with `byRepo`); no cell holds a person's name or email; `prs_merged` is 0 or more. Report in two or three lines: teams, weeks, merged PRs, and anything the script said was missing (PRs with no size, PRs with no review).
6. **Say where to load it:** open Copilot Value Hub (https://mohamedsahbi.com/copilot-value-hub/), go to Files and data, choose "Load files" and pick the CSV. The team board's "Time to first review, with PR size" fills from it. The file stays in that browser tab.

### When something fails

- `az` or `gh` not found: ask the user to install the Azure CLI or the GitHub CLI.
- "no access" (401 or 403): the signed-in account can't read that repo; ask the user to sign in with an account that can.
- "not found" (404): check the organisation, project and repo names in the settings file.
- To check what a source returns, run the script with `--check`: it prints field names only, never values, which are safe to share.
