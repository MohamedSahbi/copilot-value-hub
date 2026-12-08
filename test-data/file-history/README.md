# Files loaded in this tab, and the shorter board guide

**What it checks:** Files & data lists every file loaded in this tab, newest first, with what it added or why it was not loaded; a slice loaded from Split metrics shows there too. The list lives in memory only (ADR-0022): a reload empties it. Also the shorter "Before you read this board" guide, one situation per screen. All files are synthetic: invented handle, name and team (ADR-0025).

| File | What it is |
| --- | --- |
| `profile-finch-dev-sample.json` | A profile file for Fin Example, Team Finch, handle `finch-dev-sample` |
| `usage-team-finch-one-broken-line.ndjson` | Two days of usage for `finch-dev-sample`, with one line that is not JSON |
| `broken-profile.json` | A JSON file cut off halfway, so it cannot be read |
| `team-pack-newer-version.json` | A team pack from a newer version of the app (`cvh.teampack/9`), turned away before it is read |

## 1. The list of loaded files

1. Run `npm run dev` and open the app (a private window, or "Forget me on this device" first).
2. On the landing page, drop or choose all four files at once.
3. Files & data opens. Under the buttons, **Files loaded in this tab (4)** lists, newest first:
   - `team-pack-newer-version.json`: **Not loaded**, "This team pack was made by a newer version…"
   - `broken-profile.json`: **Not loaded**, "could not be read"
   - `usage-team-finch-one-broken-line.ndjson`: **Partly loaded**, "usage for 1 user; 1 line skipped: 1 not JSON"
   - `profile-finch-dev-sample.json`: **Loaded**, "1 profile"
   Each row shows the size and the time.
4. Load `profile-finch-dev-sample.json` again: a fourth row appears on top. Loading more than 5 files shows **Show all N**.
5. Delete Fin's profile in the Profiles table: the file stays in the list. Click **Clear this list**: the list goes, nothing else changes.
6. Reload the page: the list is gone (nothing is kept in the browser).

## 2. Split metrics

1. Load `profile-finch-dev-sample.json`, then open **Split metrics**.
2. Choose `usage-team-finch-one-broken-line.ndjson`, click **Use handles from responses**, then **Load slice into this board**.
3. Back on Files & data, the top row is the NDJSON file, marked **Split metrics**, "a slice: usage for 1 user".

## 3. The shorter board guide (try it on a phone, or a narrow window)

1. Open the app in a private window and click **Try the demo**. "Before you read this board" opens.
2. It shows **1 of 3** and one short situation with three answers. Pick one: the recommended answer gets a tick and one line explains why. Nothing needs scrolling on a 375 × 667 screen.
3. **Next** moves to 2 of 3, then 3 of 3; the last one ends with **Open the board**. **Skip for now** closes it at any point.
