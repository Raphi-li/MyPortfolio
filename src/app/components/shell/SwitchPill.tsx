import { Moon, Sun } from "lucide-react";
import { useLiquidGlass } from "./liquidGlass";

interface SwitchPillProps {
  isDark: boolean;
  onToggleTheme: () => void;
  /** Accessible name of the theme button = the mode it switches to. */
  themeLabel: string;
  /** The language the site is shown in. */
  lang: "de" | "en";
  onToggleLang: () => void;
  /** Accessible name of the language button = the language it switches to. */
  langLabel: string;
}

// Round 36 px buttons; the pseudo-element extends each hit area to 44 px without overlapping the neighbour.
// min-h-0 / min-w-0 take back the 44 px minimum that theme.css gives every button; the transparent border shows the
// button outline in forced-colours mode.
const button =
  "relative flex h-[var(--switch-button-size)] w-[var(--switch-button-size)] min-h-0 min-w-0 items-center justify-center rounded-full border border-transparent text-[#1d1d1f] transition-[background-color] before:absolute before:-inset-y-1 before:content-[''] dark:text-[#f5f5f7]";

/**
 * Theme and language switch: one small Liquid Glass pill (86 × 46 px), fixed, same layer as the menu pill (z-40),
 * below the logo. From `lg` up its right edge is `--switch-right` from the window edge – the line of the character's
 * pause button (60 px at 1440) –, top 50 px, centred on the logo line; below `lg` its left edge is the left edge of
 * the content column of components/onepager/Section.tsx (`px-6 md:px-12`: 24 px on a phone), top 11 px plus the
 * safe area. The wrapper lets the pointer through.
 */
export function SwitchPill({ isDark, onToggleTheme, themeLabel, lang, onToggleLang, langLabel }: SwitchPillProps) {
  const glass = useLiquidGlass<HTMLDivElement>();
  return (
    <div className="pointer-events-none fixed inset-x-0 top-[var(--switch-top-mobile)] z-40 lg:top-[var(--switch-top)]">
      <div className="mx-auto flex w-full max-w-6xl justify-start px-6 md:px-12 lg:max-w-none lg:justify-end lg:pl-0 lg:pr-[var(--switch-right)]">
        <div ref={glass} className="glass-pill pointer-events-auto flex items-center gap-1 p-[var(--switch-padding)]">
          {/* Shows the mode it switches to: moon in light, sun in dark. */}
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeLabel}
            className={`${button} before:-left-1.5 before:-right-0.5 hover:bg-black/[0.06] dark:hover:bg-white/[0.08]`}
          >
            {isDark ? (
              <Sun size={18} strokeWidth={2} aria-hidden="true" />
            ) : (
              <Moon size={18} strokeWidth={2} aria-hidden="true" />
            )}
          </button>
          {/* Shows the current language on a capsule in border/light (a translucent fill). */}
          <button
            type="button"
            onClick={onToggleLang}
            aria-label={langLabel}
            className={`${button} before:-left-0.5 before:-right-1.5 bg-[var(--border)] text-xs font-semibold leading-none`}
          >
            {lang === "de" ? "DE" : "EN"}
          </button>
        </div>
      </div>
    </div>
  );
}
