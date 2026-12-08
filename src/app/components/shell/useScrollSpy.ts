// What the fixed shell needs to know about the scroll position: which section of the one-pager is being read
// (for the menu pill) and whether the page is scrolled at all (for the fade under the logo).
import { useEffect, useState } from "react";
import type { SectionId } from "../onepager/Section";
import { SECTION_IDS } from "./sections";

/** A section counts as "being read" once its upper edge has passed this share of the window height. */
const PROBE = 0.5;

function readActiveSection(): SectionId | null {
  const sections = document.querySelectorAll<HTMLElement>("main section[data-section]");
  if (sections.length === 0) return null;
  const line = window.innerHeight * PROBE;
  let active: SectionId | null = null;
  let last: HTMLElement | null = null;
  for (const el of sections) {
    const id = el.dataset.section as SectionId;
    if (!SECTION_IDS.includes(id)) continue;
    last = el;
    if (el.getBoundingClientRect().top <= line) active = id;
  }
  // Page end: the last section stays the answer even if it is too short to reach the probe line.
  const doc = document.documentElement;
  const atEnd = window.scrollY > 0 && window.scrollY + window.innerHeight >= doc.scrollHeight - 2;
  if (atEnd && last && last.getBoundingClientRect().top < window.innerHeight) {
    active = last.dataset.section as SectionId;
  }
  return active;
}

/**
 * The section of the one-pager under the reading line, `null` while `enabled` is false or no section is mounted.
 * Reads `section[data-section]` inside <main> on scroll, on resize and when <main> changes its height.
 */
export function useActiveSection(enabled: boolean): SectionId | null {
  const [active, setActive] = useState<SectionId | null>(null);

  useEffect(() => {
    if (!enabled) {
      setActive(null);
      return;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      setActive(readActiveSection());
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    const main = document.getElementById("main-content");
    const observer = main && "ResizeObserver" in window ? new ResizeObserver(schedule) : null;
    if (main) observer?.observe(main);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [enabled]);

  return active;
}

/** True once the page is scrolled away from its top. */
export function useScrolled(threshold = 8): boolean {
  const [scrolled, setScrolled] = useState(() => window.scrollY > threshold);

  useEffect(() => {
    const update = () => setScrolled(window.scrollY > threshold);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, [threshold]);

  return scrolled;
}
