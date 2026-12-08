import { KeyboardEvent, PointerEvent, useEffect, useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowUpRight, ChevronDown, ChevronUp, Medal, Star } from "lucide-react";
import { useLanguage } from "../../../context/LanguageContext";
import { translations } from "../../../translations";
import type { SwitcherItem } from "../../AppSwitcher";
import { useWheelTimeTravel } from "./useWheelTimeTravel";

/**
 * Place of a window by its depth behind the front one: width in % of the front window (600 px), offset from the
 * front window's top (which starts 126 px below the stage top) and opacity. Figma EA: widths 536 / 484 / 442 / 404 px,
 * tops 90 / 52 / 24 / 0 px.
 */
const FRONT_TOP = 126;
const STACK = [
  { width: 100, y: 0, opacity: 1 },
  { width: (536 / 600) * 100, y: 90 - FRONT_TOP, opacity: 0.9 },
  { width: (484 / 600) * 100, y: 52 - FRONT_TOP, opacity: 0.75 },
  { width: (442 / 600) * 100, y: 24 - FRONT_TOP, opacity: 0.6 },
  { width: (404 / 600) * 100, y: 0 - FRONT_TOP, opacity: 0.45 },
];
const VISIBLE_BEHIND = STACK.length - 1;
/** Older than the last visible window: waits, invisible, at the back. */
const BEYOND = { width: (372 / 600) * 100, y: -FRONT_TOP, opacity: 0 };
/** Newer than the front window: has flown past the viewer. */
const PASSED = { width: 100, y: 56, opacity: 0 };

const textPrimary = "text-[#1d1d1f] dark:text-[#f5f5f7]";
const textSecondary = "text-[#5e5e63] dark:text-[#b8b8b8]";
// Dates of the ruler. Figma draws them in text/tertiary (#6e6e73); on the blue glow that is only about 4.1–4.4:1 in
// the light theme (measured in the browser), so they use text/secondary (light: 4.9:1 or more at every width).
const rulerLabel = textSecondary;

/**
 * Experience from `md` up (Figma EA): time ruler on the left, a stack of windows to its right – the station in
 * front, up to four older ones peeking out above it. Travel with the ruler, the arrows, a click on an older window,
 * the arrow / page keys while the stack has focus, or the wheel over the stack (see useWheelTimeTravel).
 */
export function TimeMachine({ items }: { items: SwitcherItem[] }) {
  const { lang } = useLanguage();
  const t = translations[lang];
  const de = lang === "de";
  const reduceMotion = useReducedMotion();
  const last = items.length - 1;
  const hintId = useId();

  // Index into the chronological list; starts at the newest station
  const [active, setActive] = useState(last);
  const older = () => setActive((a) => Math.max(0, a - 1));
  const newer = () => setActive((a) => Math.min(last, a + 1));

  const stackRef = useRef<HTMLDivElement>(null);
  useWheelTimeTravel(stackRef, { active, last, onStep: setActive });

  // If the keyboard focus was on the button of a window that just left the front, it moves to the stack itself
  useEffect(() => {
    const stack = stackRef.current;
    const focused = document.activeElement;
    if (stack && focused && focused !== stack && stack.contains(focused)) stack.focus({ preventScroll: true });
  }, [active]);

  // Arrow / page keys travel; at either end they are left to the page, like the wheel
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget) return;
    const back = e.key === "ArrowUp" || e.key === "PageUp";
    const forward = e.key === "ArrowDown" || e.key === "PageDown";
    if ((back && active > 0) || (forward && active < last)) {
      e.preventDefault();
      (back ? older : newer)();
    }
  };

  // Horizontal swipe on touch screens (vertical swipes keep scrolling the page)
  const swipeStart = useRef<number | null>(null);
  const onPointerDown = (e: PointerEvent) => {
    if (e.pointerType !== "mouse") swipeStart.current = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (swipeStart.current === null) return;
    const dx = e.clientX - swipeStart.current;
    swipeStart.current = null;
    if (Math.abs(dx) > 40) (dx < 0 ? older : newer)();
  };

  const transition = reduceMotion ? { duration: 0 } : { type: "spring" as const, stiffness: 120, damping: 20, mass: 0.9 };
  // aria-disabled instead of disabled: the button keeps the keyboard focus when the end is reached. Switched off, it
  // dims its fill and icon (the former 40 % opacity), not the whole element – the focus ring stays at full strength.
  const arrowButton = `flex h-11 w-11 items-center justify-center rounded-full bg-black/[0.12] dark:bg-white/[0.15] ${textPrimary} transition-colors hover:bg-black/[0.18] dark:hover:bg-white/25 aria-disabled:cursor-default aria-disabled:bg-black/[0.05] aria-disabled:text-[#1d1d1f]/40 aria-disabled:hover:bg-black/[0.05] dark:aria-disabled:bg-white/[0.06] dark:aria-disabled:text-[#f5f5f7]/40 dark:aria-disabled:hover:bg-white/[0.06]`;

  return (
    <div className="flex min-h-[546px] items-start">
      <div className="w-40 shrink-0">
        {/* Time ruler: oldest at the top, now at the bottom */}
        {/* A group, not a landmark: its buttons select a station, they do not navigate */}
        <div role="group" aria-label={de ? "Zeitleiste" : "Timeline"} className="mt-4 border-r border-black/[0.12] dark:border-white/15">
          <ol>
            {items.map((item, i) => {
              const isActive = i === active;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-current={isActive ? "step" : undefined}
                    className="group flex h-11 w-full items-center gap-3 text-left"
                  >
                    <span
                      aria-hidden="true"
                      className={`h-[2px] shrink-0 rounded-full transition-all duration-300 ${
                        isActive
                          ? "w-6 bg-[#1d1d1f] dark:bg-[#f5f5f7]"
                          : item.award
                            ? "w-3 bg-[#ff9f0a] group-hover:w-5"
                            : "w-3 bg-[#c7c7cc] dark:bg-[#48484a] group-hover:w-5"
                      }`}
                    />
                    <span
                      className={`whitespace-nowrap text-xs leading-tight transition-colors ${
                        isActive ? `${textPrimary} font-semibold` : `${rulerLabel} group-hover:text-[#1d1d1f] dark:group-hover:text-[#f5f5f7]`
                      }`}
                    >
                      {item.period}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="mt-7 flex gap-3">
          <button
            type="button"
            onClick={older}
            aria-disabled={active === 0}
            className={arrowButton}
            aria-label={de ? "Früher" : "Earlier"}
          >
            <ChevronUp size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={newer}
            aria-disabled={active === last}
            className={arrowButton}
            aria-label={de ? "Später" : "Later"}
          >
            <ChevronDown size={20} aria-hidden="true" />
          </button>
        </div>
        <p id={hintId} className={`mt-5 w-[150px] text-xs leading-[18px] ${textSecondary}`}>
          {de
            ? "Scrolle über die Fenster, nutze die Pfeile oder wähle ein Jahr."
            : "Scroll over the windows, use the arrows or pick a year."}
        </p>
      </div>

      {/* Window stack (a group, not a second landmark next to the section). The container query unit below (cqw) refers to this box = the width of the front window. */}
      <div
        ref={stackRef}
        role="group"
        aria-roledescription={de ? "Zeitleiste" : "timeline"}
        aria-label={t.experience.title}
        aria-describedby={hintId}
        tabIndex={0}
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        className="@container ml-5 min-w-0 max-w-[600px] flex-1 touch-pan-y rounded-[22px] pt-[126px]"
      >
        {/* Tells screen readers which station came to the front */}
        <p className="sr-only" role="status">
          {items[active].period}: {items[active].role}
        </p>

        {/* All windows share one grid cell, so they are all as high as the tallest one and the stack never jumps */}
        <div className="grid">
          {items.map((item, i) => {
            const depth = active - i; // > 0: older, behind · < 0: newer, already flown past
            const isFront = depth === 0;
            const hidden = depth < 0 || depth > VISIBLE_BEHIND;
            const place = depth < 0 ? PASSED : depth > VISIBLE_BEHIND ? BEYOND : STACK[depth];
            return (
              <motion.article
                key={item.id}
                aria-hidden={!isFront}
                onClick={() => depth > 0 && setActive(i)}
                initial={false}
                animate={{ width: `${place.width}%`, y: place.y, scale: depth < 0 ? 1.05 : 1, opacity: place.opacity }}
                transition={transition}
                style={{ zIndex: items.length - Math.abs(depth), pointerEvents: hidden ? "none" : "auto" }}
                className={`col-start-1 row-start-1 flex min-w-0 flex-col justify-self-center overflow-hidden rounded-[22px] border border-black/10 bg-white transition-shadow duration-300 dark:border-white/10 dark:bg-[#1c1c1e] ${
                  isFront ? "[box-shadow:var(--shadow-xl)]" : "cursor-pointer"
                }`}
              >
                {/* Window title bar */}
                <div className="relative flex h-11 shrink-0 items-center border-b border-black/5 bg-[#f5f5f7] px-4 dark:border-white/10 dark:bg-[#2c2c2e]">
                  <span className="flex gap-2" aria-hidden="true">
                    <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
                    <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
                    <span className="h-3 w-3 rounded-full bg-[#28c840]" />
                  </span>
                  <span className="pointer-events-none absolute inset-x-0 text-center text-xs font-medium text-[#6e6e73] dark:text-[#989898]">
                    {item.period}
                  </span>
                </div>

                {/* Body: always laid out at the width of the front window, so its height does not depend on the
                    window's place in the stack. Older windows only show their title bar; their text is faded out so
                    that it does not shine through the translucent windows in front of it. */}
                <div className="flex min-h-0 flex-1 justify-center overflow-hidden">
                  <div
                    className={`flex w-[calc(100cqw-2px)] shrink-0 flex-col p-8 transition-opacity duration-300 ${isFront ? "" : "opacity-0"}`}
                  >
                    <p
                      className={`mb-2 flex items-center gap-2 text-sm font-semibold leading-5 ${
                        item.award ? "text-[#bf4800] dark:text-[#ff9f0a]" : "text-[#0071e3] dark:text-[#2997ff]"
                      }`}
                    >
                      {item.award &&
                        (item.award.status === "won" ? (
                          <Medal size={16} className="shrink-0" aria-hidden="true" />
                        ) : (
                          <Star size={16} className="shrink-0" aria-hidden="true" />
                        ))}
                      {item.company}
                    </p>
                    <h3 className={`mb-4 text-[28px] font-semibold leading-[34px] tracking-tight ${textPrimary}`}>{item.role}</h3>
                    <p className={`text-base leading-6 ${textSecondary} ${item.award ? "line-clamp-3" : "line-clamp-6"}`}>
                      {item.details || item.description}
                    </p>
                    {item.award && (
                      <div className="mt-auto pt-4">
                        <a
                          href={item.award.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          tabIndex={isFront ? 0 : -1}
                          className="inline-flex h-11 items-center gap-2 rounded-full bg-[#1d1d1f] px-6 text-base font-medium text-white transition-colors hover:bg-[#333336] dark:bg-[#f5f5f7] dark:text-[#1d1d1f] dark:hover:bg-[#e5e5ea]"
                        >
                          {de ? "Zur OST-Seite" : "View on OST website"}
                          <ArrowUpRight size={16} aria-hidden="true" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </div>
  );
}
