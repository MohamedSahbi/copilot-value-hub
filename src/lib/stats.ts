// Usage statistics with GoatCounter, on the public site only (ADR-0024).
//
// - Off unless the build sets VITE_GOATCOUNTER_CODE (the public site's GitHub Pages build does; self-hosted builds don't).
// - Sends only a fixed page name per tab and named feature events. It never reads the address: the part after `#`
//   can carry an invite (`#/?circle=…`) that names a Circle or a team. No handles, file contents or numbers.
// - A plain request to GoatCounter's /count address, not their count.js script: no outside code runs next to
//   people's data (ADR-0028). No cookies, no referrer (index.html sets `no-referrer`, and the request does too).

import { cleanStatsCode } from "@/lib/stats-code";

/** Fixed page names, one per page or tab. Never built from the address. */
export const PAGES = {
  "first-visit": "/first-visit",
  me: "/board-me",
  team: "/board-team",
  value: "/board-value",
  project: "/board-project",
  reference: "/reference",
  start: "/start",
  board: "/team-board",
  invest: "/investment",
  fill: "/self-assessment",
  profile: "/profile-and-tips",
  split: "/split-metrics",
  settings: "/settings",
  data: "/files-and-data",
  "whats-new": "/whats-new",
  "not-found": "/not-found",
} as const;
export type PageId = keyof typeof PAGES;

/** The only events that can be sent. Add a name here to count something new; never add data to it. */
export const EVENTS = [
  "assessment-saved",
  "profile-file-downloaded",
  "profile-file-opened",
  "fluency-attached",
  "usage-export-loaded",
  "team-pack-downloaded",
  "team-pack-sent-on-downloaded",
  "csv-exported",
  "files-loaded",
  "invite-link-copied",
  "invite-opened",
  "metrics-slice-downloaded",
  "demo-opened",
  "project-saved",
  "feedback-opened",
  "quick-pass-answered",
  "result-sharpened",
  "phase-goal-set",
  "delivery-file-loaded",
  "my-files-loaded",
  "value-story-added",
  "value-page-printed",
  "more-questions-answered",
] as const;
export type EventName = (typeof EVENTS)[number];

/** The /count request for one page view or event. Only the fixed name and a cache buster go in it. */
export function countUrl(code: string, name: string, event: boolean, rnd = Math.random().toString(36).slice(2, 10)): string {
  const q = new URLSearchParams({ p: name, t: name, e: String(event), rnd });
  return `https://${code}.goatcounter.com/count?${q.toString()}`;
}

type Send = (url: string) => void;
const defaultSend: Send = (url) => {
  void fetch(url, { method: "GET", mode: "no-cors", credentials: "omit", referrerPolicy: "no-referrer", keepalive: true, cache: "no-store" })
    .catch(() => { /* statistics never get in the way */ });
};

let send: Send = defaultSend;
let code = cleanStatsCode(import.meta.env.VITE_GOATCOUNTER_CODE);
/** For tests: replace the sender and the site code. */
export function setStatsForTest(next: { send?: Send; code?: string | undefined }) {
  if (next.send) send = next.send;
  if ("code" in next) code = next.code;
}

/** True on the public site's build, where statistics are on. */
export function statsOn(): boolean {
  return !!code;
}

/** What is counted, said openly wherever statistics are on (ADR-0024). */
export const STATS_NOTE =
  "This public site counts page views and a few named actions (for example \"profile file downloaded\") with GoatCounter, without cookies. It never sends names, handles, Circle or team names, file contents or numbers. Self-hosted copies count nothing.";

let lastPage: string | undefined;
/** Count a page view for a tab. A second call for the same tab in a row is not counted again. */
export function countPage(id: PageId) {
  // A tab missing from PAGES sends nothing, never a made-up name.
  const name = Object.hasOwn(PAGES, id) ? PAGES[id] : undefined;
  if (!code || !name || name === lastPage) return;
  lastPage = name;
  send(countUrl(code, name, false));
}

/** Count a named feature event. Nothing else goes with it. */
export function track(event: EventName) {
  if (!code || !(EVENTS as readonly string[]).includes(event)) return;
  send(countUrl(code, event, true));
}
