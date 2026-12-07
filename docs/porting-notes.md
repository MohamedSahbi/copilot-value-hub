# Porting notes (from the Copilot Cowork demo)

Done in the first commit:
- Removed Cowork SDK, host messaging, App Builder rules, dev-server plugins and the large generated ESLint config.
- Removed unused UI components and packages (about 45 runtime packages down to 11).
- Replaced `xlsx` with `src/lib/csv.ts` (CSV only; Excel files must be saved as CSV). Exports escape formula cells.
- Board data now lives in memory only (ADR-0022). Handle, "guide seen" and tip status still use localStorage under `cvh:` keys.
- Hash routing; relative build base; Content Security Policy in `index.html`.
- Sample data uses fictional departments and people.

Done in step 1 (Dec 2026): Vitest unit tests for CSV, file parsing and scoring; Playwright + axe-core smoke test of every tab, in CI. It found and fixed two unlabelled text answers, a focusable chart inside `aria-hidden`, and a missing favicon.

Still to do (each against its ADR):
- Rename "room/solo" wording to Circle (ADR-0008); visibility choice on the upload page (ADR-0010).
- Tip status into the profile file instead of localStorage, plus "forget me on this device" (ADR-0022).
- zod validation for every file (ADR-0027); several Fluency exports per person (ADR-0005); context notes (ADR-0018).
- Handle normalisation and the unmatched list (ADR-0021); group floors (ADR-0011).
- Experience lens and value chain charts (ADR-0003); ROI ranges (ADR-0004); metric definitions doc (ADR-0029).
- Release-please (ADR-0030), GoatCounter on the public build (ADR-0024).
- Code-split the 970 kB bundle.
