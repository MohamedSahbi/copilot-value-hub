---
name: delivery-data
description: 'Two jobs for Copilot Value Hub. (1) Make or update the delivery file: merged PRs, PR size and time to first review per team and week, from Azure DevOps (Azure Repos) or GitHub, with no names. Use when the user says "make my delivery file" or "update my delivery file", or asks for their team''s PR stats, review times or PR sizes for Copilot Value Hub. (2) Gather my files for "Where am I with AI?" (/me): run the AI Fluency command and collect my profile files and usage export into one folder. Use when the user says "gather my files", "get my files for /me", "get my AI Fluency file" or "update my AI Fluency file" for Copilot Value Hub.'
---

# Copilot Value Hub kit

This skill has two jobs. Read only the file for the job the user asks for, in this skill's folder, and follow it:

| The user asks for | Read |
| --- | --- |
| The delivery file: "make my delivery file", "update my delivery file", their team's PR stats, review times or PR sizes | `delivery-file.md` |
| Their files for "Where am I with AI?" (`/me`): "gather my files", "get my files for /me", "get or update my AI Fluency file" | `my-files.md` |

## Rules for both jobs

- Each job has its own script beside this file (`make-delivery-file.mjs`, `gather-my-files.mjs`). Let the script do the work; don't count, read or summarise the data yourself.
- Never look in a folder without asking first, and only in the folder the user names.
- Never ask for, paste or store a token.
- Don't print names, emails, PR titles or what is inside the user's files in the chat. Talk about teams, weeks, file kinds and counts only.
- Everything lives in one folder, `~/copilot-value-hub-data/`. Don't put files anywhere else.
