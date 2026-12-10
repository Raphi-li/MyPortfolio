// The h1 of a chapter-block device page whose title has two parts ("AI Commentator – SCRJ Lakers", handoff §5
// "Title"). Such a title breaks after the dash – the dash stays on line 1 – and its size is measured, not fixed:
//
// - Desktop: the h1 may be wider than the 520 px text column but keeps ≥ 64 px to the device box. The size steps
//   80 → 72 → 64 → 56 → 52 → 48 → 44 → 40 px until the longest line fits (Lakers: 72 px at 1440 × 900, never under
//   64 px from 1024 px; Beratungsassistenz – SGKB beside the wider laptop: 52 px at 1440, .work/sgkb/handoff.md §5).
//   If none fits, 40 px and the lines wrap in the column.
// - Phone: the h1 stands full width under the first stage (M1) and steps 40 → 36 → 32 → 28 px to the text width. A
//   word still too wide (at 320 px with the text spacing of WCAG 1.4.12) is hyphenated ("Beratungs-assistenz").
//
// The measuring runs in a layout effect (before paint) and again when the h1 or its chapter changes size (a wider
// window, the text-spacing override of WCAG 1.4.12) and when the fonts have loaded; it only sets the h1's font size
// and the lines' width on the element, no React state. The h1 has no transitions: under reduced motion the site
// gives every element a 0.01 ms transition (theme.css), and a font size in transition still reads as the old size
// while it is measured. A one-part title ("Retter-Pakete") does not use this component: it keeps the page's fixed
// 84 px h1 (Migros unchanged).
import { Fragment, useLayoutEffect, useRef } from "react";
import { DEVICE_ATTR } from "../device/layout";
import { strong } from "./shared";

/** Space the desktop h1 keeps to the device box (px). */
const DEVICE_CLEARANCE_PX = 64;
/** Font sizes tried, largest first (px). */
const DESKTOP_SIZES = [80, 72, 64, 56, 52, 48, 44, 40];
const PHONE_SIZES = [40, 36, 32, 28];

/**
 * How far the desktop intro's text block may reach past its 520 px column towards the device (px). The text block
 * fades at the window edge with a CSS mask, and a mask cuts off what overflows its box; DeviceChapter widens the box
 * by this much (`headOverflowPx`). The fitted h1 never reaches further: it stops 64 px before the device box, which
 * stands in the other column.
 */
export const TITLE_OVERFLOW_PX = 200;

/** A title split after its dash ("AI Commentator –", "SCRJ Lakers"); one entry when it has no " – ". */
export function titleLines(title: string): string[] {
  // No lookbehind in these patterns: older Safari cannot parse it.
  return title
    .replace(/(\s[–—])\s+/g, "$1\n")
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

/**
 * The longest word of a title in the phone head column decides whether the title can stand there: the words a line
 * can break between – at spaces and after hyphens ("Retter-" / "Pakete").
 */
export function titleWords(title: string): string[] {
  return title.replace(/-/g, "-\n").split(/\s+/).filter(Boolean);
}

/**
 * Measure the lines at each size (each line at its own width, `max-content`, for the measuring only) and keep the
 * first size at which the longest line fits; if none fits, the smallest. Afterwards the lines wrap again where the
 * room or the spacing changes later: on phones they are as wide as the h1 (and never wider, `max-w-full`); on
 * desktop as wide as the room before the device, which may be wider than the h1's 520 px column.
 */
function fit(h1: HTMLElement, sizes: number[], available: number, desktop: boolean) {
  const lines = Array.from(h1.querySelectorAll<HTMLElement>("[data-title-line]"));
  lines.forEach((line) => {
    line.style.width = "max-content";
    line.style.maxWidth = "none";
  });
  let chosen = sizes[sizes.length - 1];
  let fits = false;
  for (const size of sizes) {
    h1.style.fontSize = `${size}px`;
    const widest = Math.max(...lines.map((line) => line.getBoundingClientRect().width));
    if (widest <= available) {
      chosen = size;
      fits = true;
      break;
    }
  }
  h1.style.fontSize = `${chosen}px`;
  lines.forEach((line) => {
    // Desktop, when a size fits: the line may reach past the column into the room; otherwise it wraps in the h1.
    line.style.width = desktop && fits ? `${Math.floor(available)}px` : "";
    line.style.maxWidth = "";
  });
}

/** Room for the desktop h1: from its left edge to 64 px before the device box of its chapter. */
function desktopRoom(h1: HTMLElement) {
  const spot = h1.closest(`[${DEVICE_ATTR.chapter}]`)?.querySelector<HTMLElement>(`[${DEVICE_ATTR.spot}]`);
  const own = h1.getBoundingClientRect();
  if (!spot) return own.width;
  const box = spot.getBoundingClientRect();
  // Device on the right (the intro): the h1 may grow towards it. On the left it keeps to its own column.
  return box.left > own.left ? Math.max(own.width, box.left - DEVICE_CLEARANCE_PX - own.left) : own.width;
}

export function FitTitle({ title, desktop, className = "" }: { title: string; desktop: boolean; className?: string }) {
  const ref = useRef<HTMLHeadingElement>(null);
  const lines = titleLines(title);
  const key = lines.join("\n");

  useLayoutEffect(() => {
    const h1 = ref.current;
    if (!h1) return;
    const run = () => fit(h1, desktop ? DESKTOP_SIZES : PHONE_SIZES, desktop ? desktopRoom(h1) : h1.clientWidth, desktop);
    run();
    let cancelled = false;
    // A font that loads later changes the widths.
    const onFonts = () => !cancelled && run();
    document.fonts?.ready.then(onFonts);
    document.fonts?.addEventListener?.("loadingdone", onFonts);
    // Not inside the observer's callback: the fitting changes the h1's (and the section's) height, which the observer
    // could only report in a further loop. In the next frame instead; a run that finds the same size changes nothing,
    // so the observer stays quiet.
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(run);
    });
    // The h1: its width on phones, its height when the spacing changes or a line wraps. The chapter section: its
    // width changes with the window, and the device box (the desktop room) with it.
    observer.observe(h1);
    const section = h1.closest("section");
    if (section) observer.observe(section);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      document.fonts?.removeEventListener?.("loadingdone", onFonts);
      observer.disconnect();
    };
  }, [key, desktop]);

  return (
    <h1
      ref={ref}
      className={`font-semibold tracking-tight leading-none transition-none ${strong} ${className}`}
      style={{ fontSize: desktop ? DESKTOP_SIZES[0] : PHONE_SIZES[0] }}
    >
      {lines.map((line, i) => (
        // The space between the lines keeps the words apart in the accessible name; it collapses between blocks.
        <Fragment key={i}>
          {i > 0 && " "}
          <span
            data-title-line=""
            className={`block break-words transition-none ${desktop ? "" : "max-w-full hyphens-auto [hyphenate-limit-chars:10_4_4]"}`}
          >
            {line}
          </span>
        </Fragment>
      ))}
    </h1>
  );
}

/**
 * Phone: tells whether every word of the title fits the stage's head column (158 px beside the phone) at the head's
 * title size (`sizeClass`, the classes of the h1 there). An invisible, unread probe inside the head column (which
 * must be `relative`); measured before paint, again on resize and once the web font has loaded. "Retter-Pakete" fits
 * ("Retter-" / "Pakete"), "Commentator" does not – that title then stands full width under the stage (M1).
 */
export function HeadTitleProbe({
  title,
  sizeClass,
  onFit,
}: {
  title: string;
  sizeClass: string;
  onFit: (fits: boolean) => void;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const words = titleWords(title);
  const key = words.join("\n");

  useLayoutEffect(() => {
    const probe = ref.current;
    const column = probe?.parentElement;
    if (!probe || !column) return;
    const run = () => {
      const widest = Math.max(...Array.from(probe.children).map((word) => word.getBoundingClientRect().width));
      onFit(widest <= column.clientWidth + 0.5);
    };
    run();
    let cancelled = false;
    document.fonts?.ready.then(() => !cancelled && run());
    const observer = new ResizeObserver(run);
    observer.observe(column);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [key, onFit]);

  return (
    <span
      ref={ref}
      aria-hidden="true"
      className={`pointer-events-none invisible absolute left-0 top-0 h-0 overflow-hidden font-semibold tracking-tight leading-none ${sizeClass}`}
    >
      {words.map((word, i) => (
        <span key={i} className="block w-max">
          {word}
        </span>
      ))}
    </span>
  );
}
