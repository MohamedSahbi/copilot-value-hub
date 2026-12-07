# ADR-0009: Self-hosted storage: Azure Blob share links in v1, Entra sign-in in v2

- **Status:** Accepted
- **Date:** 2026-12-07
- **Tags:** storage, security, self-hosted
- **Decision log:** items 16, 17, 24

## Context
Self-hosted Circles need somewhere to keep files. Identity-based access is the right end state but needs tenant admin work before anyone can try it.

## Decision
- **v1:** Azure Blob Storage with share links (SAS) scoped to one container: an upload-only link for members, a read and list link for the lead, both under a stored access policy so they can be revoked. The SAS sits in the URL fragment.
- **v2:** Entra ID sign-in in the browser with Azure role assignments.
- The storage and auth layer is an interface, so other stores (S3, SharePoint) and auth modes can be added.
- Storage layout (one storage account or several, Circles per department): to be decided later.

## Consequences
- v1 needs no app registration.
- A share link is a bearer link; leaks allow junk uploads, not reads.

## Alternatives considered
- Storage connection string in the browser: rejected (full account key).
- Entra in v1: deferred to keep v1 simple.
