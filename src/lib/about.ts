// Links in the footer: the repo, the maintainer's site and the release this build is.

export const REPO_URL = "https://github.com/MohamedSahbi/copilot-value-hub";
export const SITE_URL = "https://mohamedsahbi.com";
export const VERSION = __APP_VERSION__;

/** The GitHub release page of a version (tags are `v` + the version, made by release-please). */
export function releaseUrl(version: string): string {
  return /^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(version) ? `${REPO_URL}/releases/tag/v${version}` : `${REPO_URL}/releases`;
}

/** The pull request a change came from. */
export function pullUrl(n: number): string {
  return `${REPO_URL}/pull/${Math.trunc(n)}`;
}

/**
 * Opens the feedback issue form (`.github/ISSUE_TEMPLATE/feedback.yml`) with the running version filled in.
 * Only the version goes in the address, never anything from the page.
 */
export function feedbackUrl(version: string): string {
  const q = new URLSearchParams({ template: "feedback.yml", labels: "feedback", version });
  return `${REPO_URL}/issues/new?${q.toString()}`;
}
