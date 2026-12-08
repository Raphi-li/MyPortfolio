// Section anchors under the hash router. The home page is ONE route (`/:section?`), so `/`, `/projects`, `/me`,
// `/awards`, `/experience`, `/hobbies` and `/contact` all show the same mounted page and only differ in where it is
// scrolled to. This hook, used once by pages/Home.tsx, turns the router location into a scroll position:
//   · a link was followed (also to the path that is already open): scroll to that section, focus its heading
//   · the page was opened at a section path (old links, "Back to Projects" on a case study): land there at once and
//     stay there while the sections above still change their height (images, fonts)
//   · back / forward: return to where the visitor was in that history entry
import { useLayoutEffect, useRef } from "react";
import { useLocation, useMatches, useNavigate, useNavigationType } from "react-router";
import type { SectionId } from "../onepager/Section";
import { HOME_ROUTE_ID, prefersReducedMotion, sectionOfPath } from "./sections";

/** Scroll position of the home page per history entry (`location.key`). Lives as long as the document. */
const positions = new Map<string, number>();

/** After landing on a section the page keeps it in place for this long while the layout settles. */
const SETTLE_MS = 2500;

const INSTANT: ScrollBehavior = "instant";

function sectionElement(id: SectionId): HTMLElement | null {
  return document.querySelector<HTMLElement>(`section[data-section="${id}"]`) ?? document.getElementById(id);
}

function scrollToSection(id: SectionId, behavior: ScrollBehavior) {
  const el = id === "top" ? null : sectionElement(id);
  // scrollIntoView respects the section's scroll-margin-top (set by components/onepager/Section.tsx).
  if (el) el.scrollIntoView({ behavior, block: "start" });
  else window.scrollTo({ top: 0, behavior });
}

/** Moves keyboard and screen-reader focus to the heading of the section (or the section) without scrolling. */
function focusSection(id: SectionId) {
  if (id === "top") return;
  const target = document.getElementById(`${id}-heading`) ?? sectionElement(id);
  if (!target) return;
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
}

/**
 * Applies a scroll position now and again whenever <main> changes its height, until the visitor scrolls, clicks or
 * types, or the settle time is over. Returns the function that ends it.
 */
function holdScroll(apply: () => void): () => void {
  const main = document.getElementById("main-content");
  const observer = main && "ResizeObserver" in window ? new ResizeObserver(() => apply()) : null;
  const inputs = ["wheel", "touchstart", "pointerdown", "keydown"] as const;
  let timer = 0;
  let done = false;
  const stop = () => {
    if (done) return;
    done = true;
    observer?.disconnect();
    window.clearTimeout(timer);
    inputs.forEach((type) => window.removeEventListener(type, stop));
  };
  apply();
  if (main) observer?.observe(main);
  inputs.forEach((type) => window.addEventListener(type, stop, { passive: true }));
  timer = window.setTimeout(stop, SETTLE_MS);
  return stop;
}

export function useSectionRouting() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const navigate = useNavigate();
  const matches = useMatches();
  // While this page fades out towards another one, the router already reports the other page's location.
  const isHome = matches[matches.length - 1]?.id === HOME_ROUTE_ID;
  const section = isHome ? sectionOfPath(location.pathname) : undefined;

  const live = useRef(false);
  live.current = isHome;
  const entryKey = useRef<string | null>(null);
  const mounted = useRef(false);

  // Remember where the visitor is, per history entry. (The browser's own scroll restoring is switched off in
  // Layout.tsx: it would move the old page while it fades out.)
  useLayoutEffect(() => {
    const remember = () => {
      if (live.current && entryKey.current) positions.set(entryKey.current, window.scrollY);
    };
    window.addEventListener("scroll", remember, { passive: true });
    return () => window.removeEventListener("scroll", remember);
  }, []);

  useLayoutEffect(() => {
    if (section === undefined) return;
    if (section === null) {
      navigate("/", { replace: true }); // one unknown segment, e.g. an old or mistyped link
      return;
    }
    const first = !mounted.current;
    mounted.current = true;
    entryKey.current = location.key;

    const saved = positions.get(location.key);
    if (navigationType === "POP" && saved !== undefined) {
      // Back / forward: where the visitor was.
      return holdScroll(() => {
        if (Math.abs(window.scrollY - saved) > 1) window.scrollTo({ top: saved, behavior: INSTANT });
      });
    }
    if (first || navigationType === "POP") {
      // The page has just been opened at this path (or a history entry without a remembered position).
      if (section === "top") {
        window.scrollTo({ top: 0, behavior: INSTANT });
        return;
      }
      const release = holdScroll(() => scrollToSection(section, INSTANT));
      if (first) focusSection(section);
      return release;
    }
    // A link on the page itself: menu pill, logo, hero buttons.
    scrollToSection(section, prefersReducedMotion() ? INSTANT : "smooth");
    focusSection(section);
    // `location.key` changes on every navigation, also when a link to the open path is followed again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.key, isHome]);
}
