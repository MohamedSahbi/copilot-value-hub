# Gather my files for "Where am I with AI?"

"Where am I with AI?" is the hub's own page for one developer. It reads up to three of their files: their **profile file** (their results and goal, made on that page), their **AI Fluency file** (made by a command from the Copilot session logs on their computer) and the **usage export** (GitHub's Copilot usage file, which only an org admin can download). The script `scripts/gather-my-files.mjs` in this skill's folder puts them all in one folder, `~/copilot-value-hub-data/me/`, so the page loads them with one button, "Load my files".

## Rules

- Run `scripts/gather-my-files.mjs` for the work. Don't read, open or summarise the files yourself: they are the user's own, and the page reads them.
- Never look in a folder without asking first, and only in the folder the user names.
- Don't print what is inside the files (answers, names, handles, numbers). Talk about file kinds and counts only, as the script does.
- Everything goes in `~/copilot-value-hub-data/me/`. Don't put files anywhere else, and don't move or delete the originals.

## Steps

1. **Ask where the profile files are, and the user's GitHub handle,** in one message: "Your profile file is the one you downloaded on 'Where am I with AI?' (named like `profile-<you>-<date>.json`). May I look in your Downloads folder for it? I only read the top of that folder, and only copy your profile files and a usage export, if you have one. What's your GitHub handle? Profile files with another handle (a colleague's) stay where they are." Use the folder they name, if it's another one. If they say no, or have never made one, skip `--look-in`. Without a handle, leave out `--handle`: the page still opens only your own.
2. **Run the script.** The user approves the command.
   - With a folder: `node <this-skill-folder>/scripts/gather-my-files.mjs --look-in ~/Downloads --handle <their-handle>`
   - Without: `node <this-skill-folder>/scripts/gather-my-files.mjs`
   - Only copying, no AI Fluency run (for example when it ran a minute ago): add `--no-fluency`.
   It runs `npx -y @rajbos/ai-engineering-fluency fluency --json` (npx fetches the tool's latest version, as the hub's own instructions do) and writes `fluency-<computer>.json`. Each computer has its own file, and a rerun replaces it.
3. **Report in two or three lines** what the script printed: which files are now in the folder, and anything it could not do.
   - If it says the AI Fluency command needs a newer Node.js, ask the user to install Node.js 22.14 or later, then run again.
   - If it says there is no usage export yet: "Only an org admin can download the usage export. Ask yours for a file with only your rows (your lead can cut one from the team's file in the hub, with Split metrics), and save it in `~/copilot-value-hub-data/me/`." Don't try to get it another way.
   - If it left team packs where they are, say that they belong in Files and data, not on this page.
4. **Say where to load them:** open Copilot Value Hub (https://mohamedsahbi.com/copilot-value-hub/#/me), choose "Load my files" and pick the folder `copilot-value-hub-data/me` in your home folder. The page sorts the files by what is inside them. Nothing leaves the browser tab.
5. **More than one computer?** Run this on each one, then copy each `fluency-<computer>.json` into the same `me` folder. The page combines them.

## When something fails

- `node` or `npx` not found: ask the user to install Node.js 22.14 or later.
- "The AI Fluency command gave no stages": the command found no Copilot session logs on this computer. Is GitHub Copilot used here (VS Code, Copilot CLI, Visual Studio or JetBrains)?
- Without `--handle`, a colleague's profile file in Downloads (leads often have some) is copied too. The page still opens only your own: it checks the handle, or asks.
