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

## Run locally

```bash
npm install
npm run dev
```

`npm run build` writes plain static files to `dist/`, which run on any static host.

Tests: `npm test` runs the unit tests (Vitest). `npm run test:e2e` builds the site and checks every tab in a browser, including accessibility with axe-core (run `npx playwright install chromium` once first).

## For contributors and AI agents

- Decisions: read [`docs/adr/README.md`](docs/adr/README.md) first, then only the ADRs you need.
- Skills for agents live in [`.github/skills/`](.github/skills/): `decision-check`, `system-design`.
- Working notes: [`docs/planning/`](docs/planning/).

## Licence

[MIT](LICENSE)
