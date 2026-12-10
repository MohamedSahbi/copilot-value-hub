---
name: delivery-data
description: 'Make or update the delivery file for Copilot Value Hub: merged PRs, PR size and time to first review per team and week, from Azure DevOps (Azure Repos) or GitHub, with no names. Use when the user says "make my delivery file", "update my delivery file", or asks for delivery data for the team board.'
---

# Make the delivery file

The delivery file is a CSV with one row per team and week: merged PRs, lines changed per PR, hours to first review and reviews per reviewer. It fills "Time to first review, with PR size" on the Copilot Value Hub team board. The script beside this file does all the counting on this computer, with the user's own sign-in. Only counts go into the file: no names, titles or code.

## Rules

- Run `make-delivery-file.mjs` (in this skill's folder) for the counting. Never count PRs yourself or through MCP servers: the script gives the same numbers every time and keeps names out of the conversation.
- Never ask for, paste or store a token. Sign-in is `az login` (Azure DevOps) or `gh auth login` (GitHub), done by the user.
- Don't print PR titles, people's names or emails in the chat. Talk about teams, weeks and counts only.
- Keep the answers in `delivery-settings.json` next to the CSV, so the next run needs one sentence.

## Steps

1. **Find the settings.** Ask where the delivery file lives if you don't know; suggest `~/delivery-data/`. If `delivery-settings.json` is there, read it, say which repos and teams it covers in one line, and go to step 3.
2. **First run: ask the setup questions,** one message, and write the settings file from the answers:
   - Where the code is: Azure DevOps (Azure Repos) or GitHub. Both can be mixed, repo by repo.
   - Azure DevOps: the organisation (the part after `dev.azure.com/`), the project and the repos. To list repos, offer `az repos list --organization https://dev.azure.com/<org> --project <project> --query "[].name" -o tsv` (needs `az extension add --name azure-devops`).
   - GitHub: the repos as `owner/name`. To list them, offer `gh repo list <owner> --limit 200 --json name -q ".[].name"`. If the company's GitHub has its own domain (`<name>.ghe.com`), add `"host": "<name>.ghe.com"` to each of its repos. If `gh auth status` lists more than one account, ask which one can open these repos and put it in `"account": "<login>"` on each GitHub repo. The script then reads with that account and leaves the active one as it is; don't run `gh auth switch`.
   - Several repos can belong to one team: list each. When one team owns a whole Azure DevOps project or GitHub organisation, use `"repo": "*"` (Azure DevOps) or `"repo": "<owner>/*"` (GitHub) instead, with `"exclude": ["repo-a"]` for repos to skip and, for Azure DevOps PR sizes, `"clones": "~/src"`, a folder holding local clones named like the repos. Disabled and archived repos are left out.
   - Which team owns each repo. Use the team's name exactly as people wrote it in their hub profiles, for example `Customer Portal`; that is how the board matches the rows.
   - Azure DevOps only, optional: the path of a local clone of each repo. Without it PR sizes stay empty, because Azure DevOps does not report lines changed. The script runs `git fetch` in that clone and changes nothing else.

   ```json
   {
     "schema": "cvh.delivery-settings/1",
     "output": "delivery.csv",
     "repos": [
       { "source": "azure-devops", "organization": "contoso", "project": "Web", "repo": "portal", "team": "Customer Portal", "clone": "~/src/portal" },
       { "source": "github", "repo": "contoso/fleet-api", "team": "Fleet Insights" }
     ]
   }
   ```
3. **Check the sign-in** with `az account show` or `gh auth status`. If it fails, ask the user to run `az login` or `gh auth login`, and wait.
4. **Run the script.** The user approves the command; you don't need to explain it line by line.
   - Default, the last 8 full weeks: `node <this-skill-folder>/make-delivery-file.mjs --settings ~/delivery-data/delivery-settings.json`
   - A period the user names ("last month", "since 1 October"): add `--from YYYY-MM-DD --to YYYY-MM-DD`. Weeks always run Monday to Sunday.
   - The script keeps the weeks already in the file and replaces the ones it counts again.
5. **Check the CSV** before you hand it over: the header starts with `team_key,week_start,prs_merged`; there is one row per team and week; no cell holds a person's name or email; `prs_merged` is 0 or more. Report in two or three lines: teams, weeks, merged PRs, and anything the script said was missing (PRs with no size, PRs with no review). For Azure DevOps, repeat its note: votes are found by a property Microsoft's reference doesn't list yet, so on a first run compare two or three PRs' first review by hand.
6. **Say where to load it:** open Copilot Value Hub (https://mohamedsahbi.com/copilot-value-hub/), go to Files and data, choose "Load files" and pick the CSV. The team board's "Time to first review, with PR size" fills from it. The file stays in that browser tab.

## When something fails

- `az` or `gh` not found: ask the user to install the Azure CLI or the GitHub CLI.
- "no access" (401 or 403): the signed-in account can't read that repo; ask the user to sign in with an account that can.
- "not found" (404): check the organisation, project and repo names in the settings file.
- To check what a source returns, run the script with `--check`: it prints field names only, never values, which are safe to share.
