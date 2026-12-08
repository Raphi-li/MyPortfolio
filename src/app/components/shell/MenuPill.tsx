import { Link } from "react-router";
import type { MenuKey } from "./sections";
import { useLiquidGlass } from "./liquidGlass";

export interface MenuPillItem {
  key: MenuKey;
  label: string;
  /** Router path of the section on the home page, e.g. `/projects`. */
  to: string;
}

interface MenuPillProps {
  /** Accessible name of the navigation landmark. */
  label: string;
  items: MenuPillItem[];
  active: MenuKey | null;
  /** `location` on the home page (the section being read), `true` on a page that belongs to that title. */
  current?: "location" | "true";
}

// One title. From `lg` up: 48 px high, 20 px side padding, 16 px type. Below: 36 px high, 12 px side padding
// (8 px under 360 px width), 12 px type. Never wraps or truncates. Sizes: `--pill-*` tokens.
// The pseudo-element is the hit area: it closes the 2 px gap to the neighbours and, below `lg`, makes the target
// 44 px high and at least 44 px wide ("Me" is 42 px; under 360 px width the targets keep the title width, so they
// do not overlap). min-h-0 / min-w-0 take back the 44 px minimum that theme.css gives every link.
// The ::after repeats the title (data-label) in semibold, invisible and without height: it reserves the width of the
// active form, so the pill keeps its size – and the glass its baked refraction map – when the active title changes.
const item =
  "relative flex h-[var(--pill-item-height-mobile)] min-h-0 min-w-0 flex-col items-center justify-center whitespace-nowrap rounded-full px-[var(--pill-item-padding-mobile)] text-[length:var(--pill-font-size-mobile)] leading-[1.5] text-[#1d1d1f] no-underline transition-[background-color] before:absolute before:-inset-y-1 before:left-1/2 before:w-[calc(100%+2px)] before:min-w-11 before:-translate-x-1/2 before:content-[''] hover:text-[#1d1d1f] hover:no-underline focus-visible:no-underline dark:text-[#f5f5f7] dark:hover:text-[#f5f5f7] max-[359px]:px-2 max-[359px]:before:min-w-0 lg:h-[var(--pill-item-height)] lg:px-[var(--pill-item-padding)] lg:text-[length:var(--pill-font-size)] lg:before:inset-y-0 after:invisible after:block after:h-0 after:overflow-hidden after:font-semibold after:content-[attr(data-label)]";
// Active = capsule in border/light plus semibold (not colour alone). The capsule is a translucent fill: nothing
// inside a glass pill paints an opaque surface. Forced colours drop the fill, so the title is underlined there
// and takes the system's selection colours (also in the dark theme, where the dark: text colour would win otherwise).
const itemActive =
  "bg-[var(--border)] font-semibold forced-colors:bg-[Highlight] forced-colors:text-[HighlightText] forced-colors:underline forced-colors:underline-offset-4 forced-colors:hover:underline forced-colors:focus-visible:underline forced-colors:[forced-color-adjust:none] dark:forced-colors:text-[HighlightText] dark:forced-colors:hover:text-[HighlightText]";
const itemIdle = "font-medium hover:bg-black/[0.06] dark:hover:bg-white/[0.08]";

/**
 * The menu: a Liquid Glass pill with the three titles. From `lg` up bottom centre, 56 px high, 48 px above the
 * window edge; below bottom left on the left edge of the content column (24 px, 48 px from `md`), like the switch
 * pill, 44 px high, above the safe area (sizes and offsets: `--pill-*` tokens).
 * Each title is a real link to the path of its section on the home page, so it works on every page and when the
 * path is already open.
 *
 * Placement: Layout.tsx lays this landmark out at the end of the box that holds <main> (`order-2`). It is a
 * zero-height row with `position: sticky`: while the footer is below the window, the browser holds it at the
 * bottom of the window; when the footer scrolls in, the row is back at its place on the footer's upper edge and the
 * pill rides up with it, `--pill-footer-gap` above the footer – never over it. Pure CSS, in step with the scroll.
 * The row lets the pointer through and uses no transform, so nothing changes how the glass samples its backdrop.
 */
export function MenuPill({ label, items, active, current = "location" }: MenuPillProps) {
  const glass = useLiquidGlass<HTMLUListElement>();
  return (
    <nav
      aria-label={label}
      className="pointer-events-none sticky bottom-[calc(var(--pill-bottom-mobile)-var(--pill-footer-gap))] z-40 order-2 flex h-0 items-end justify-start pl-[var(--pill-left-mobile)] md:pl-12 lg:bottom-[calc(var(--pill-bottom)-var(--pill-footer-gap))] lg:justify-center lg:pl-0"
    >
      <ul
        ref={glass}
        className="glass-pill pointer-events-auto m-0 mb-[var(--pill-footer-gap)] flex shrink-0 list-none items-center gap-0.5 p-1"
      >
        {items.map(({ key, label: title, to }) => {
          const isActive = key === active;
          return (
            <li key={key} className="flex">
              <Link
                to={to}
                data-label={title}
                aria-current={isActive ? current : undefined}
                className={`${item} ${isActive ? itemActive : itemIdle}`}
              >
                {title}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
