# Open questions

## Architecture review gaps: answered in round 7 (see decision log 32 to 37)
- Q29 Trust model: files can be edited outside the tool; no server means no proof. Coaching, not audit; label sources; flag Fluency vs NDJSON inconsistencies.
- Q30 Works council / GDPR pack for companies that self-host (privacy one-pager, DPIA helper, what is collected).
- Q31 Join key: GitHub handle, normalised (case, EMU `_shortcode` suffix); lead can map mismatches.
- Q32 Browser persistence: only handle and preferences in localStorage; all data in memory, gone when the tab closes.
- Q33 Language: English first, strings ready for translation.

## Defaults Claude will record as ADRs unless Mohamed objects
- Every file has a schema version; parsers are tolerant and tested against recorded samples (GitHub adds NDJSON fields often).
- Large NDJSON files parsed as a stream in a web worker.
- Security: strict CSP, no third-party calls or telemetry, free text rendered as plain text, CSV exports escaped against formula injection.
- Only synthetic sample data in the repo.
- One metric definitions doc with every formula, shown in the app's calculation panels.
- Versioned releases with checksums for self-hosters.
- Tech stack from the demo: React, Vite, TypeScript, shadcn/ui, Recharts.
- Licence prices in a data file in the repo, with currency; no BI exports in v1.

## Later
- Rename to a tool-neutral name (for example "AI Value Hub") if other AI tools are added (decision 42)
- Self-hosted storage layout (one storage account or several), Circles per department
- Self-hosted automation for splitting usage data
- Pilot: dropped from this project; Mohamed handles it separately
