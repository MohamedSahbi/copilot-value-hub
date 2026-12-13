# Copilot Value Hub kit

This kit has two jobs for your AI agent (GitHub Copilot in VS Code or the CLI, or Claude Code). Each runs a small script on your computer; nothing is sent anywhere.

- **Your own files for "Where am I with AI?"**: it runs the AI Fluency command and gathers your profile files (and a usage export, if you have one) into one folder, so the page loads them with one button. See "Your files for Where am I with AI?" below.
- **The delivery file** for the team board: per team and week, how many pull requests were merged, how big they were, and how long they waited for a first review. It holds counts only, no names. The agent asks a few questions, then the script counts with your own sign-in.

## Install

Unzip the kit into your skills folder, so you get a `copilot-value-hub` folder there:

- GitHub Copilot: `unzip ~/Downloads/copilot-value-hub.zip -d ~/.copilot/skills/`
- Claude Code: `unzip ~/Downloads/copilot-value-hub.zip -d ~/.claude/skills/`
- Windows (PowerShell): `Expand-Archive ~\Downloads\copilot-value-hub.zip -DestinationPath ~\.copilot\skills\`

To update, download the kit again and unzip it over the old one. Had the kit when it was called `delivery-data`? Delete that folder from your skills folder. Your settings are kept: they live in another folder (below).

## Your files for "Where am I with AI?"

Ask your agent: **"Gather my files for Copilot Value Hub"** (or "update my AI Fluency file").

1. It asks before it looks in your Downloads folder for your profile file (`profile-<you>-<date>.json`, the one you downloaded on the page), and asks your GitHub handle, so a colleague's profile file stays where it is. It reads only the top of that folder.
2. It runs the AI Fluency command (`npx -y @rajbos/ai-engineering-fluency fluency --json`, needs Node.js 22.14 or later), which reads the Copilot session logs on your computer.
3. Everything lands in `~/copilot-value-hub-data/me/`. On "Where am I with AI?", choose **Load my files** and pick that folder. The page sorts the files by what is inside them.

The **usage export** (GitHub's Copilot usage file) needs an org admin: ask yours, or your lead, for a file with only your rows, and save it in the same folder. Using more than one computer? Run it on each and copy each `fluency-<computer>.json` into the folder.

## What to ask your agent for the delivery file

Any of these works; the agent finds the skill by what you mean, not by the exact words:

- "Make my delivery file"
- "Get my team's PR stats for Copilot Value Hub"
- "How long do our pull requests wait for review?"
- "Update my delivery file for last month"
- "Add the repos of project Web to my delivery file"

The first time, it asks where your code is (Azure DevOps, GitHub or both, one or more organisations and projects) and which team owns which repos. Next time, one sentence is enough.

## Tips

- **Start from what you already have.** If you keep your clones in one folder, the agent can look there (it asks first) and fill in most answers itself. Or give it just your Azure DevOps organisation and it lists every project.
- **Whole projects at once.** `"repo": "*"` takes all repos of an Azure DevOps project; `"repo": "owner/*"` all repos of a GitHub organisation. `"exclude"` skips some.
- **Per repo, if you want it.** Team totals are the default. Ask for "one row per repo" (or set `"byRepo": true`) to see each repo; the hub still adds them up per team.
- **Pick the period.** The default is the last 8 full weeks. Ask for "since 1 October" or "last month" for another one.
- **Deployments to production.** If your repos deploy through GitHub environments or Azure Pipelines environments named `production` or `prod`, or ending in `-prod` (such as `billing-api-prod`), the file also gets deployments, the share that failed and lead time (first commit to production). Other names: tell the agent, it sets `"production": ["live"]`. No production environment: those columns stay empty.
- **Several GitHub accounts.** Say which account can open the repos; the script reads with it and leaves your active account as it is.

## Good to know

- **Everything stays in one folder:** `~/copilot-value-hub-data/` holds the settings (`delivery-settings.json`), the file (`delivery.csv`), small history-only copies of Azure DevOps repos (`.git-history/`), which are used to count lines changed, and your own files for "Where am I with AI?" (`me/`). Nothing is cloned anywhere else.
- **No tokens to paste.** It uses your `az login` or `gh auth login` sign-in.
- **No names leave your computer.** The file has teams, weeks and counts. PR titles, people and code are never written, and the agent is told not to show them in the chat.
- **Weeks run Monday to Sunday.** Running again replaces the weeks it counts and keeps older ones.
- **The first run is slower** for Azure DevOps, while it fetches history. Later runs only fetch what's new.
- **The board needs 20 merged PRs** in 4 weeks before it shows review times, so one quiet week doesn't mislead anyone. PR size shows from the first PR.

## FAQ

**"not found (404)" for a GitHub repo.** GitHub says 404 when the signed-in account can't see a private repo. Tell the agent which account opens it in the browser, or the company's GitHub domain if it ends in `.ghe.com`.

**"no access (401 or 403)".** Your account can't read that repo. Sign in again, or ask for read access.

**"PRs have no size".** Git couldn't find those PRs' commits. Run again; if it stays, tell the agent where a local clone of the repo is.

**"PRs merged without a review by someone other than their author".** Those PRs were merged without anyone else reviewing them first. The file counts them in `prs_unreviewed`, and the board shows them as "Merged without review", not in review times. That's how the team worked, not an error.

**"No production environment".** The script found no GitHub environment or Azure Pipelines environment named `production` or `prod`, or ending in `-production` or `-prod`, for that repo. The line lists the environments it did find: tell the agent which one is production. Teams that deploy another way (a release tool, by hand) can fill `deploys`, `change_failure_rate` and `lead_time_hours_median` by hand.

**"Could not reach <host>".** The script couldn't connect to GitHub or Azure DevOps (no network, VPN or proxy, or the connection dropped). It tries 3 times first. The reason in brackets comes from your computer, for example `ENOTFOUND` (name not found) or `ECONNRESET` (connection dropped). Check your network, then run it again.

**"Could not read production deployments".** The source answered with an error (often a missing permission to read environments or deployments). The reason is in the line; the rest of the file is still made.

**Lead time looks long.** It runs from a PR's first commit to the first successful production deployment after the merge, so a repo that deploys once a sprint shows that wait. It assumes each deployment ships what was merged before it. PRs not deployed yet are left out, so the latest week can look faster until the next run fills it in.

**A bot shows up as a reviewer.** GitHub bots are left out. Azure DevOps service accounts that comment like people aren't yet; tell us if that happens.

**Where do I load the file?** Open Copilot Value Hub (https://mohamedsahbi.com/copilot-value-hub/), go to Files and data, choose "Load files" and pick `~/copilot-value-hub-data/delivery.csv`. The file stays in that browser tab only.

**How do I remove everything?** Delete the `copilot-value-hub` skill folder and `~/copilot-value-hub-data/`.
