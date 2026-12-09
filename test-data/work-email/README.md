# Work email next to the GitHub handle

**What it checks (step A0b, part 1):** a person can have a GitHub handle, a work email, or both (ADR-0045). The developer can type a work email on the Self-assessment, the lead can add one per person to the list of direct reports, and a profile matches the list on either. All files are synthetic: invented handles, `example.com` emails and one invented team, Plover (ADR-0025). Run `npm run dev` and open the app in a private window.

| File | What it is |
| --- | --- |
| `team-pack-plover-reports.json` | The lead's team pack: Circle "Shore Circle", lead `tern-lead-sample`, and 3 direct reports: `kestrel-dev-sample` with `kestrel.sample@example.com`, `gull.sample@example.com` (email only), and `rail-dev-sample` (handle only). One profile, the lead's own |
| `profile-kestrel-email-only.json` | Kestrel's profile with a work email and no GitHub handle |
| `profile-gull-handle-and-email.json` | Gull's profile with the handle `gull-dev-sample` and the email `gull.sample@example.com` |
| `profile-snipe-not-on-list.json` | A profile from someone not on the list: `snipe-dev-sample`, `snipe.sample@example.com` |

## 1. Matching on the handle or the email

1. Open `/#/explore`, **Files & data** › **Load files** › all four files.
2. The box above Profiles says **2 of 3 direct reports shared** and **Waiting for: rail-dev-sample**. Kestrel matched on the email (their profile has no handle); Gull matched on the email too (the list has no handle for them).
3. In the Profiles table, the column **GitHub handle and work email** shows each email under the handle. Kestrel's row shows "–" and the email under it.
4. Snipe's row has **Not in your Circle** and **Add to Circle**. Click it: the box now says **3 of 4**.
5. **Settings** › "You and your direct reports": the list shows one person per line, for example `kestrel-dev-sample kestrel.sample@example.com`, and `snipe-dev-sample snipe.sample@example.com` at the end.

## 2. Typing the list

1. In the same list, add a line `plover-new@example.com` and a line `<x>`, then click outside the box.
2. The hint says "Not GitHub handles or work emails, left out: <x>." The email-only person is kept.

## 3. The Self-assessment

1. Fresh page: **Self-assessment**. Under "About you" there is **Work email (optional)**.
2. Type `not-an-email`: the field turns red and says "That isn't an email address", and submit says the work email needs fixing.
3. Type `you.sample@example.com`, fill in role, department and team, submit. Your profile shows the email after your handle, and **Download profile file** writes `"email": "you.sample@example.com"`.
4. Refresh: the email field is empty again. This browser keeps your handle, never your email.

What is not in this step: no export file names people by email yet. Matching usage rows by email is in the code and its unit tests, ready for the next tool's reader.
