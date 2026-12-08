// In-page anchors opened from the address (PR #20 review). The app uses hash routes, so `#sec-…` or `#work`
// opened in a new tab would be read as a route and show "Page not found". main.tsx takes the anchor out of the
// address before the router starts; the page that holds it scrolls there once it is drawn.

const ANCHOR = /^#((?:sec|kpi|ref)-[A-Za-z0-9-]{1,60}|work)$/;

/** The route that holds an anchor: self-assessment sections live in today's views, KPIs on Reference. */
export function routeOf(id: string): string {
  if (id.startsWith("sec-")) return "#/explore";
  if (id.startsWith("kpi-") || id.startsWith("ref-")) return "#/reference";
  return "#/";
}

/** The in-page anchor in an address hash, or undefined for a route (`#/…`) or anything else. */
export function anchorOf(hash: string): string | undefined {
  return ANCHOR.exec(hash)?.[1];
}

let pending: string | undefined;

/** Reads an anchor from the address and swaps it for the route that holds it. Call once, before the router starts. */
export function takeAnchorFromAddress(loc: Pick<Location, "hash" | "pathname" | "search"> = window.location, hist: Pick<History, "replaceState"> = window.history): string | undefined {
  pending = anchorOf(loc.hash);
  if (pending) hist.replaceState(null, "", `${loc.pathname}${loc.search}${routeOf(pending)}`);
  return pending;
}

/** The anchor still waiting to be shown, without using it up. */
export function pendingAnchor(): string | undefined {
  return pending;
}

/** Scrolls to the waiting anchor when `matches` it, once. */
export function showPendingAnchor(matches: (id: string) => boolean): void {
  const id = pending;
  if (!id || !matches(id)) return;
  const el = document.getElementById(id);
  if (!el) return;
  pending = undefined;
  el.scrollIntoView({ block: "start" });
  el.focus({ preventScroll: true });
}
