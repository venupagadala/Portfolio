import { useEffect } from "react";

// Pixels from the top of the viewport within which a section heading counts as
// "at the top". A section scrolled into place has its heading about 195px down
// (bar clearance, section padding, kicker line).
export const HEADING_AT_TOP = 240;

const reducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

// The heading that names a section or role card: what focus lands on.
const headingOf = (target: HTMLElement) => target.querySelector<HTMLElement>("h1, h2, h3");

const hashId = () => {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    // A malformed hash such as "#%" names no section.
    return "";
  }
};

const isLoading = () => document.querySelector('[aria-busy="true"]') !== null;

let stopWaiting: (() => void) | undefined;

// Lazy sections mount after the first paint: wait until the target exists, or
// until nothing is loading any more (an unknown hash).
function whenPresent(id: string, then: (target: HTMLElement) => void) {
  stopWaiting?.();
  const check = () => {
    const target = document.getElementById(id);
    if (target) then(target);
    return target !== null || !isLoading();
  };
  if (check()) return;
  const observer = new MutationObserver(() => check() && stopWaiting?.());
  stopWaiting = () => observer.disconnect();
  observer.observe(document.body, { childList: true, subtree: true, attributes: true });
}

/** Move to a section: scroll it under the bar, then put focus on its heading. */
export function showSection(id: string, smooth: boolean) {
  whenPresent(id, (target) => {
    const heading = headingOf(target);
    if (heading) heading.tabIndex = -1;
    target.scrollIntoView({ behavior: smooth && !reducedMotion() ? "smooth" : "auto", block: "start" });
    heading?.focus({ preventScroll: true });
  });
}

/** Navigate to a section: add the hash to history (once), then show it. */
export function goToSection(id: string) {
  if (hashId() !== id) window.history.pushState(null, "", `#${id}`);
  showSection(id, true);
}

/** Click handler for a link whose href is `#id`; leaves modified clicks to the browser. */
export const sectionLinkClick = (id: string, before?: () => void) => (e: React.MouseEvent) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  before?.();
  goToSection(id);
};

/** Skip link: focus the main area. No hash and no history entry. */
export function skipToMain(e: React.MouseEvent) {
  e.preventDefault();
  const main = document.getElementById("main-content");
  main?.scrollIntoView({ behavior: "auto", block: "start" });
  main?.focus({ preventScroll: true });
}

/** Show the section named by the address bar on load, and again on Back and Forward. */
export function useHashNavigation() {
  useEffect(() => {
    const showHash = () => {
      const id = hashId();
      // Back to the bare address leaves the entry a pending wait belongs to.
      if (id) showSection(id, false);
      else stopWaiting?.();
    };
    // After popstate the browser runs its own fragment step, which drops focus
    // from a target it cannot focus; wait a frame so ours is the last word.
    const onPopState = () => requestAnimationFrame(showHash);
    showHash();
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("popstate", onPopState);
      stopWaiting?.();
    };
  }, []);
}
