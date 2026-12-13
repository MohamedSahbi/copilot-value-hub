---
name: copilot-value-hub
description: 'Makes the delivery file and gathers your own files for Copilot Value Hub, with scripts that run on this computer. The delivery file counts merged PRs, PR size, time to first review, merged PRs without review and production deployments (failures, lead time) per team and week, from Azure DevOps (Azure Repos) or GitHub, with no names. Gathering runs the AI Fluency command and collects your profile files and usage export into one folder for "Where am I with AI?" (/me). Use when the user says "make my delivery file", "update my delivery file", "gather my files", "get my files for /me" or "update my AI Fluency file", or asks for their team''s PR stats, review times or PR sizes for Copilot Value Hub.'
---

# Copilot Value Hub kit

This skill has two jobs. Read only the file for the job the user asks for, in this skill's folder, and follow it:

| The user asks for | Read |
| --- | --- |
| The delivery file: "make my delivery file", "update my delivery file", their team's PR stats, review times or PR sizes | `references/delivery-file.md` |
| Their files for "Where am I with AI?" (`/me`): "gather my files", "get my files for /me", "get or update my AI Fluency file" | `references/my-files.md` |

## Rules for both jobs

- Each job has its own script in `scripts/` (`make-delivery-file.mjs`, `gather-my-files.mjs`); run it, don't read it. Let the script do the work; don't count, read or summarise the data yourself.
- Never look in a folder without asking first, and only in the folder the user names.
- Never ask for, paste or store a token.
- Don't print names, emails, PR titles or what is inside the user's files in the chat. Talk about teams, weeks, file kinds and counts only.
- Everything lives in one folder, `~/copilot-value-hub-data/`. Don't put files anywhere else.
