import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Click handler for an in-page link. The app uses hash routing, so a plain `href="#id"` would be read
 * as a route and show "Page not found". This scrolls to the element and moves focus to it instead.
 */
export function jumpTo(id: string) {
  return (e: { preventDefault: () => void }) => {
    const el = document.getElementById(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
    el.focus({ preventScroll: true });
  };
}
