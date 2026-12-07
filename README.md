# Copilot Value Hub

See what GitHub Copilot is worth to you, your team and your organisation, and where to invest next.

- **Developers** assess themselves and get tips to grow.
- **Teams** share their results in a **Circle** and see value together, without anyone being singled out.
- **Departments and companies** compare teams to see what pays off and what to change.

The board follows one chain: **Investment → Adoption → Depth → Output → Outcome**, with an **Experience** lens on how people feel. It works with the self-assessment alone, and gets richer with the GitHub Copilot usage metrics export and the AI Engineering Fluency export.

> Community-built and independent. This is **not** an official GitHub product.

## Privacy first

- A static website: everything happens in your browser.
- Nothing you load is uploaded or saved; it is gone when you close the tab. Save a team pack file to keep history.
- The maintainer never hosts anyone's data. Companies that want shared storage self-host it.
- The public site counts page views and a few named actions with [GoatCounter](https://www.goatcounter.com/) (no cookies, never names, handles, Circle or team names, file contents or numbers). Self-hosted builds count nothing.

## Try it

The public site runs the latest release: **https://mohamedsahbi.com/copilot-value-hub/** (GitHub Pages, deployed by `.github/workflows/pages.yml` from each release tag; the `github-pages` environment needs a `v*` tag rule).

## Self-host a release

Run the exact code of a release, not `main` (ADR-0030):

1. Pick a version on the [Releases](https://github.com/MohamedSahbi/copilot-value-hub/releases) page and download `copilot-value-hub-vX.Y.Z.zip` (or `.tar.gz`) and `SHA256SUMS`.
2. Check the download: `sha256sum -c SHA256SUMS --ignore-missing` (macOS: `shasum -a 256 -c SHA256SUMS --ignore-missing`).
3. Unzip it on any static host. Inside, `SHA256SUMS` lists every file, so you can check what you serve: `sha256sum -c SHA256SUMS`.
4. Stay on that version until you choose to move: read the changelog, then repeat with the new version. Pin the version in your own deploy script rather than downloading "latest".

Release builds have no usage statistics. To build from source instead, check out the tag (`git checkout vX.Y.Z`) and run `npm ci && npm run build`.

Versions follow [semantic versioning](https://semver.org/). Below 1.0, each release raises the patch number (0.1.1, 0.1.2 …); a minor step (0.2.0) marks a large change and may need a new file format. Read the release notes before you move.

## Run locally

```bash
npm install
npm run dev
```

`npm run build` writes plain static files to `dist/`, which run on any static host. Set `VITE_GOATCOUNTER_CODE` to a GoatCounter site code to turn usage statistics on (only the public site does; leave it empty when self-hosting).

Tests: `npm test` runs the unit tests (Vitest). `npm run test:e2e` builds the site and checks every tab in a browser, including accessibility with axe-core in light and dark, and checks the public build never sends an invite or a Circle name to GoatCounter (run `npx playwright install chromium` once first).

## For contributors and AI agents

- Decisions: read [`docs/adr/README.md`](docs/adr/README.md) first, then only the ADRs you need.
- Skills for agents live in [`.github/skills/`](.github/skills/): `decision-check`, `system-design`.
- Working notes: [`docs/planning/`](docs/planning/).
- Commits and PR titles follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:` …). PRs are squash-merged and [release-please](https://github.com/googleapis/release-please) builds the version and changelog from the titles.

## Licence

[MIT](LICENSE)
