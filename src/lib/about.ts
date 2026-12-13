// Links in the footer: the repo, the maintainer's site and the release this build is.

export const REPO_URL = "https://github.com/MohamedSahbi/copilot-value-hub";
export const SITE_URL = "https://mohamedsahbi.com";
export const VERSION = __APP_VERSION__;
/**
 * The repo is private during the beta: testers can't open its pages, so links into it (source, releases, pull
 * requests, issues) are left out rather than lead to a 404. Set to true when the repo goes public.
 */
export const REPO_PUBLIC = false;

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

/**
 * The beta's feedback form (recommended option: a form Mohamed owns, private to him, no account needed). Only an https
 * address is used; empty means no feedback link shows. The app only links to it and never sends anything itself.
 */
export const FEEDBACK_FORM_URL = "";

/** Where "Send feedback" goes: the issue form once the repo is public, the beta form before. Undefined: no link. */
export function feedbackLink(version: string, publicRepo = REPO_PUBLIC, form = FEEDBACK_FORM_URL): string | undefined {
  if (publicRepo) return feedbackUrl(version);
  return /^https:\/\/[^\s"'<>]+$/.test(form) ? form : undefined;
}

/**
 * The old version, kept for comparison during the beta (plan.md B5c): a folder next to this build on the public
 * site, set by pages.yml. Only a plain relative folder is accepted, never an outside address; unset means no link.
 */
export function oldVersionUrl(raw: string | undefined = import.meta.env.VITE_OLD_VERSION): string | undefined {
  const v = raw?.trim();
  return v && /^[a-z0-9-]+\/$/.test(v) ? `./${v}` : undefined;
}
