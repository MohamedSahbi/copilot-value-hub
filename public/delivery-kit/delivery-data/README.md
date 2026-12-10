# Delivery data kit for Copilot Value Hub

This kit makes the **delivery file** for Copilot Value Hub's team board: per team and week, how many pull requests were merged, how big they were, and how long they waited for a first review. It holds counts only, no names. Your AI agent (GitHub Copilot in VS Code or the CLI, or Claude Code) asks a few questions, then a small script does the counting on your computer with your own sign-in.

## Install

Unzip the kit into your skills folder, so you get a `delivery-data` folder there:

- GitHub Copilot: `unzip ~/Downloads/delivery-data.zip -d ~/.copilot/skills/`
- Claude Code: `unzip ~/Downloads/delivery-data.zip -d ~/.claude/skills/`
- Windows (PowerShell): `Expand-Archive ~\Downloads\delivery-data.zip -DestinationPath ~\.copilot\skills\`

To update, download the kit again and unzip it over the old one. Your settings are kept: they live in another folder (below).

## What to ask your agent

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
- **Several GitHub accounts.** Say which account can open the repos; the script reads with it and leaves your active account as it is.

## Good to know

- **Everything stays in one folder:** `~/copilot-value-hub-data/` holds the settings (`delivery-settings.json`), the file (`delivery.csv`) and small history-only copies of Azure DevOps repos (`.git-history/`), which are used to count lines changed. Nothing is cloned anywhere else.
- **No tokens to paste.** It uses your `az login` or `gh auth login` sign-in.
- **No names leave your computer.** The file has teams, weeks and counts. PR titles, people and code are never written, and the agent is told not to show them in the chat.
- **Weeks run Monday to Sunday.** Running again replaces the weeks it counts and keeps older ones.
- **The first run is slower** for Azure DevOps, while it fetches history. Later runs only fetch what's new.
- **The board needs 20 merged PRs** in 4 weeks before it shows review times, so one quiet week doesn't mislead anyone. PR size shows from the first PR.

## FAQ

**"not found (404)" for a GitHub repo.** GitHub says 404 when the signed-in account can't see a private repo. Tell the agent which account opens it in the browser, or the company's GitHub domain if it ends in `.ghe.com`.

**"no access (401 or 403)".** Your account can't read that repo. Sign in again, or ask for read access.

**"PRs have no size".** Git couldn't find those PRs' commits. Run again; if it stays, tell the agent where a local clone of the repo is.

**"PRs had no review by someone other than their author".** Those PRs were merged without anyone else reviewing them. They count as merged, not in review times. That's how the team worked, not an error.

**A bot shows up as a reviewer.** GitHub bots are left out. Azure DevOps service accounts that comment like people aren't yet; tell us if that happens.

**Where do I load the file?** Open Copilot Value Hub (https://mohamedsahbi.com/copilot-value-hub/), go to Files and data, choose "Load files" and pick `~/copilot-value-hub-data/delivery.csv`. The file stays in that browser tab only.

**How do I remove everything?** Delete the `delivery-data` skill folder and `~/copilot-value-hub-data/`.
