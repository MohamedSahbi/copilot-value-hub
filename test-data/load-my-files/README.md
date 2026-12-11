# Load my files on "Where am I with AI?" (`/me`)

**What it checks:** the kit gathers your own files into `~/copilot-value-hub-data/me/` (decision 198), and **Load my files** on `/me` takes that folder in one pick and sorts the files by what is inside them (decision 199). All data is synthetic: invented handles and team (ADR-0025).

| Folder or file | What it is |
| --- | --- |
| `copilot-value-hub-data/` | Stands in for the kit's folder in your home folder |
| `copilot-value-hub-data/me/` | Rowan's files: two profile files (results of 2 Oct and 30 Nov), two AI Fluency files, a usage export; plus someone else's profile file and a team pack, which the page must leave out |
| `copilot-value-hub-data/delivery.csv`, `.git-history/` | The team's delivery file and the git history copies: never read on `/me` |
| `Downloads/` | Stands in for your Downloads folder, for the script |

## 1. Load the whole folder on `/me`

Run `npm run dev` and open the app in a private window.

1. Open `#/me`. **Your files** names the three files, each "Not loaded". With nothing loaded, the kit's skill comes first as steps: **Download the kit**, the unzip line, what to ask your agent and that the usage export needs an org admin; then **Load my files** with "Pick the folder `copilot-value-hub-data/me`".
2. Choose **Load my files** and pick `test-data/load-my-files/copilot-value-hub-data/me` (or its parent folder). Your browser asks to "upload" the files: they stay in the tab.
3. **Is this you?** names Rowan Example: choose **Yes, it's mine**.
4. You see "Loaded your profile file (with 1 older result), 2 AI Fluency files and 1 usage export." and "Not used on this page: 1 profile file of someone else, 1 team pack (load it in Files & data)" (with the parent folder, also `delivery.csv`).
5. **Your result** is from 30 Nov, **Change since last time** compares it with 2 Oct, **Your phase** reads **3 Delegate**, and **Your AI Fluency file** shows the stages. **Your files** stays where it was: every row reads "Loaded", the AI Fluency row lists both files with **Remove** and **Add another**, and the kit's steps fold away under **No folder yet? Fill it with your AI agent**.
6. Go to **Profile & tips** and back with **Me** in the menu: everything is still there.

With your handle saved on this device, step 3 is skipped: Rowan's files are picked by handle. To try it, in a new private window answer the six questions, then under **Keep your result** type a team and the handle `rowan-kite` and choose **Make my profile file**. Open `#/me` in a second tab of that window and load the folder.

## 2. The kit's script

From the repo root (no AI Fluency run here, it needs your own VS Code logs):

```sh
node public/delivery-kit/copilot-value-hub/scripts/gather-my-files.mjs --no-fluency --look-in test-data/load-my-files/Downloads --to /tmp/me-test
```

It prints "3 profile files, 1 usage export" and "1 team pack left where it is", and `/tmp/me-test` holds those four files, not the team pack or `settings-export.json`. Run it again: "(4 already in the folder)". Add `--handle rowan-kite` (new `--to` folder): 2 profile files copied, "1 profile file with another handle left where it is". Without `--no-fluency`, it runs the AI Fluency command and writes `fluency-<computer>.json`.

## 3. The skill

Download the kit from `/me` (or the team board), unzip it into your skills folder, and ask your agent "gather my files for Copilot Value Hub". It asks before it looks in Downloads, runs the script, reports in a few lines and says where to load the folder.
