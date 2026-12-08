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

/** Put focus on a section's or card's heading, without moving the page. */
export function focusHeading(target: HTMLElement) {
  const heading = headingOf(target);
  if (heading) heading.tabIndex = -1;
  heading?.focus({ preventScroll: true });
}

const isLoading = () => document.querySelector('[aria-busy="true"]') !== null;

let stopWaiting: (() => void) | undefined;
let stopFollowing: (() => void) | undefined;

// How long a smooth scroll may run before nothing is left to interrupt, for
// browsers that send no "scrollend".
const SMOOTH_SCROLL_LIMIT_MS = 3000;
const SCROLL_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " "];

const smoothScrollEnded = () =>
  new Promise<void>((resolve) => {
    window.addEventListener("scrollend", () => resolve(), { once: true });
    window.setTimeout(resolve, SMOOTH_SCROLL_LIMIT_MS);
  });

/**
 * Stay with a navigation until the page has settled. A smooth scroll ignores the
 * visitor's own scrolling and carries on to its target, so wheel, touch, keyboard
 * or scrollbar input stops it (and any wait for a late section) at once. Web fonts
 * arriving after the scroll push the section down, so once the scroll and the fonts
 * are done the target is brought back to the top, unless the visitor scrolled by hand.
 */
function followNavigation(target: HTMLElement, smooth: boolean) {
  stopFollowing?.();
  const interrupt = () => {
    stopWaiting?.();
    window.scrollTo(window.scrollX, window.scrollY);
    stopFollowing?.();
  };
  const onKeyDown = (e: KeyboardEvent) => SCROLL_KEYS.includes(e.key) && interrupt();
  // A press on the scrollbar is a mousedown on the page itself, not on an element in it.
  const onMouseDown = (e: MouseEvent) => e.target === document.documentElement && interrupt();
  window.addEventListener("wheel", interrupt, { passive: true });
  window.addEventListener("touchstart", interrupt, { passive: true });
  window.addEventListener("keydown", onKeyDown);
  window.addEventListener("mousedown", onMouseDown);
  stopFollowing = () => {
    window.removeEventListener("wheel", interrupt);
    window.removeEventListener("touchstart", interrupt);
    window.removeEventListener("keydown", onKeyDown);
    window.removeEventListener("mousedown", onMouseDown);
    stopFollowing = undefined;
  };
  const mine = stopFollowing;
  Promise.all([smooth ? smoothScrollEnded() : undefined, document.fonts?.ready]).then(() => {
    if (stopFollowing !== mine) return;
    target.scrollIntoView({ behavior: "auto", block: "start" });
    stopFollowing?.();
  });
}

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
    const animate = smooth && !reducedMotion();
    target.scrollIntoView({ behavior: animate ? "smooth" : "auto", block: "start" });
    followNavigation(target, animate);
    focusHeading(target);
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

// Back to the bare address: focus returns to where a fresh load starts it, so the
// next Tab reaches "Skip to content" instead of the control the visitor last used.
function startAtTopOfPage() {
  if (document.activeElement === document.body) return;
  document.body.tabIndex = -1;
  document.body.focus({ preventScroll: true });
  document.body.removeAttribute("tabindex");
}

/** Show the section named by the address bar on load, and again on Back and Forward. */
export function useHashNavigation() {
  useEffect(() => {
    const showHash = () => {
      const id = hashId();
      // Back to the bare address leaves the entry a pending wait belongs to.
      if (id) {
        showSection(id, false);
        return;
      }
      stopWaiting?.();
      stopFollowing?.();
      startAtTopOfPage();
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
