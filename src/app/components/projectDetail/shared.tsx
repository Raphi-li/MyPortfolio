// Building blocks of the project detail page, shared by the standard page (pages/ProjectDetail.tsx) and the device
// page (DevicePage.tsx). Moved here unchanged from ProjectDetail.tsx so both pages render them the same way.
import { CSSProperties, ReactNode, useEffect, useState, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";
import { ArrowLeft, ArrowUpRight, Check } from "lucide-react";
import { translations } from "../../translations";
import { useLanguage } from "../../context/LanguageContext";
import type { Credit, Figure, Localized, TitledText } from "../../../content/projects";
import { DEVICE_ATTR, DEVICE_DESKTOP_QUERY } from "../device/layout";

export const ease = [0.22, 1, 0.36, 1] as const;
export const muted = "text-[#5e5e63] dark:text-[#b8b8b8]";
export const strong = "text-[#1d1d1f] dark:text-[#f5f5f7]";
export const tile = "rounded-[28px] bg-[#f5f5f7] dark:bg-[#1d1d1f]";
const pillButton =
  "inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-colors focus:outline-hidden focus:ring-2 focus:ring-[#0066cc] focus:ring-offset-2";
export const primaryButton = `${pillButton} bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#1d1d1f] hover:bg-[#333336] dark:hover:bg-[#e5e5ea]`;
export const secondaryButton = `${pillButton} bg-[#f5f5f7] dark:bg-[#1d1d1f] ${strong} hover:bg-[#e8e8ed] dark:hover:bg-[#2c2c2e]`;

/* ---------- project colour ---------- */

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (hex: string, target: string, amount: number) => {
  const a = toRgb(hex);
  const b = toRgb(target);
  return `#${a.map((v, i) => Math.round(v + (b[i] - v) * amount).toString(16).padStart(2, "0")).join("")}`;
};
const alpha = (hex: string, a: number) => `rgba(${toRgb(hex).join(",")},${a})`;

/** CSS variables for a project's main colour: --accent (bright), --accent-ink (readable on white), --accent-soft (tint). */
export const accentVars = (color: string) =>
  ({
    "--accent": color,
    "--accent-ink": mix(color, "#000000", 0.3),
    "--accent-light": mix(color, "#ffffff", 0.35),
    "--accent-soft": alpha(color, 0.18),
  }) as CSSProperties;

// Text/details in the project colour: deep shade on light backgrounds, bright colour in dark mode
export const accentText = "text-[var(--accent-ink)] dark:text-[var(--accent)]";
export const accentGradient =
  "bg-[linear-gradient(90deg,var(--accent-ink),var(--accent))] dark:bg-[linear-gradient(90deg,var(--accent),var(--accent-light))]";

/* ---------- shared building blocks (teaser + full page) ---------- */

export function BackLink() {
  const { lang } = useLanguage();
  return (
    <Link
      to="/projects"
      className={`inline-flex items-center gap-2 text-sm font-medium ${muted} hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors focus:outline-hidden focus:ring-2 focus:ring-[#0066cc] rounded-lg px-2 py-1`}
    >
      <ArrowLeft size={16} strokeWidth={2} aria-hidden="true" />
      <span>{translations[lang].projectDetail.backToProjects}</span>
    </Link>
  );
}

/**
 * `size="large"`: 32 px on phones, 56 px from `lg` (the Migros chapter-block page, Figma 223:9776 / 232:11770); default 30 / 48 px (SPRYTE).
 * `id`: for a section named by its heading (`aria-labelledby`).
 */
export function SectionTitle({ children, size = "default", id }: { children: string; size?: "default" | "large"; id?: string }) {
  const sizes = size === "large" ? "text-[2rem] leading-[1.1] md:text-5xl lg:text-[3.5rem]" : "text-3xl md:text-5xl";
  return (
    <h2 id={id} className={`${sizes} font-semibold tracking-tight ${strong} mb-8 md:mb-12`}>
      {children}
    </h2>
  );
}

/** Untitled entries become intro paragraphs, titled ones become numbered tiles. */
export function Steps({ value, icon }: { value: string | TitledText[]; icon?: "check" }) {
  if (!Array.isArray(value)) {
    return <p className={`text-xl md:text-2xl leading-relaxed ${muted} max-w-4xl`}>{value}</p>;
  }
  const intro = value.filter((s) => !s.title);
  const titled = value.filter((s) => s.title);
  const cols = titled.length >= 4 ? "lg:grid-cols-4" : titled.length === 3 ? "lg:grid-cols-3" : "";
  return (
    <>
      {intro.map((s, i) => (
        <p key={i} className={`text-xl md:text-2xl leading-relaxed ${muted} max-w-4xl mb-6`}>
          {s.desc}
        </p>
      ))}
      {titled.length > 0 && (
        <div className={`grid gap-4 md:gap-6 md:grid-cols-2 ${cols} ${intro.length ? "mt-10" : ""}`}>
          {titled.map((s, i) => (
            <motion.div
              key={s.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-60px" }}
              transition={{ duration: 0.6, delay: i * 0.08, ease }}
              className={`${tile} p-7 md:p-8 flex flex-col`}
            >
              {icon === "check" ? (
                <span className="w-9 h-9 rounded-full flex items-center justify-center text-white dark:text-black mb-6 bg-[var(--accent-ink)] dark:bg-[var(--accent)]">
                  <Check size={18} strokeWidth={2.5} aria-hidden="true" />
                </span>
              ) : (
                <span className={`text-4xl font-semibold tracking-tight tabular-nums mb-6 ${accentText}`}>
                  {String(i + 1).padStart(2, "0")}
                </span>
              )}
              <h3 className={`text-xl md:text-2xl font-semibold tracking-tight ${strong} mb-3`}>{s.title}</h3>
              <p className={`text-base leading-relaxed ${muted}`}>{s.desc}</p>
            </motion.div>
          ))}
        </div>
      )}
    </>
  );
}

/** A figure's alt text in the page language (a plain string is used as it is, in both languages). */
export const figureAlt = (alt: Figure["alt"], lang: keyof Localized) => (typeof alt === "string" ? alt : alt[lang]);

export function Figures({ figures }: { figures: Figure[] }) {
  const { lang } = useLanguage();
  return (
    <div className={`mt-10 grid gap-4 md:gap-6 ${figures.length > 1 ? "md:grid-cols-2" : ""}`}>
      {figures.map((fig) => (
        <figure key={fig.src} className={`${tile} p-6 md:p-10 flex flex-col items-center`}>
          <div className="w-full rounded-2xl bg-white p-4 flex justify-center">
            <img
              src={fig.src}
              alt={figureAlt(fig.alt, lang)}
              className={`w-full ${figures.length > 1 ? "h-[340px]" : "max-h-[520px]"} object-contain ${fig.blend ? "mix-blend-multiply" : ""}`}
            />
          </div>
          {fig.caption && <figcaption className={`mt-4 text-sm ${muted}`}>{fig.caption[lang]}</figcaption>}
        </figure>
      ))}
    </div>
  );
}

export function Caption({ text }: { text?: Localized }) {
  const { lang } = useLanguage();
  if (!text) return null;
  return <p className="mt-3 text-sm text-[#a1a1a6]">{text[lang]}</p>;
}

/* ---------- device pages (DevicePage, DeviceStoryPage) ---------- */

/**
 * Eyebrow in text/secondary with a dot in the project colour. `as="h2"`: the eyebrow is the section's heading (`id`:
 * for a section named by it). `style`: e.g. room kept free for a mascot at the row's end.
 */
export function Eyebrow({
  children,
  as: Tag = "p",
  className = "",
  id,
  style,
}: {
  children: string;
  as?: "p" | "h2";
  className?: string;
  id?: string;
  style?: CSSProperties;
}) {
  return (
    <Tag id={id} style={style} className={`flex items-center gap-2 text-sm font-semibold tracking-tight ${muted} ${className}`}>
      <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
      {children}
    </Tag>
  );
}

/**
 * Heading of a device chapter: as the section titles, smaller beside the device in the phone stage.
 * `size="large"`: 56 px from `lg` (Migros, Figma chapter block 222:9776); default 48 px (SPRYTE).
 * `className`: extra classes (Migros: hyphenation in the narrow phone head column).
 */
export function ChapterTitle({
  children,
  size = "default",
  className,
}: {
  children: string;
  size?: "default" | "large";
  className?: string;
}) {
  return (
    <h2
      className={`mt-2 lg:mt-3 text-2xl ${size === "large" ? "lg:text-[3.5rem]" : "lg:text-5xl"} font-semibold tracking-tight leading-[1.1] ${strong} break-words${
        className ? ` ${className}` : ""
      }`}
    >
      {children}
    </h2>
  );
}

/** Large statement text (charter, reflection): 24 px on desktop. */
export const statement = `text-xl lg:text-2xl font-semibold leading-[1.3] lg:leading-[1.2] ${strong}`;

/** A section between device chapters: no device (it leaves to its side). As on the standard page. */
export function GapSection({
  children,
  className = "",
  id,
  tabIndex,
  padding = "py-12 lg:py-16",
  labelledBy,
  dataAttributes,
}: {
  children: ReactNode;
  className?: string;
  /** Vertical padding (default as the standard page; the Migros page uses 96 px from `lg`, Figma 223:9776). */
  padding?: string;
  /** Anchor of the section; with `tabIndex={-1}` also a target for the focus after a jump to it. */
  id?: string;
  tabIndex?: number;
  /** The id of the section's heading: its name (`aria-labelledby`), e.g. for a focus target. */
  labelledBy?: string;
  /** Further markers for the 3D layer, e.g. `data-device-glow="centre"` on the text-only ending. */
  dataAttributes?: Record<`data-${string}`, string>;
}) {
  return (
    <motion.section
      {...dataAttributes}
      {...{ [DEVICE_ATTR.gap]: "" }}
      id={id}
      tabIndex={tabIndex}
      aria-labelledby={labelledBy}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, ease }}
      className={`${padding} ${className}`}
    >
      {children}
    </motion.section>
  );
}

/**
 * Credits under the ending's buttons (e.g. the CC BY credit of a 3D model): small, muted, a link each. The link is
 * an inline block with 4 px above and below, so its target is at least 24 px tall (WCAG 2.5.8) while the line looks
 * the same; `min-h-6` replaces the 44 px minimum the base styles give every link (theme.css), which an inline block
 * would otherwise take on. The arrow marks the new tab, as on the other external links. Renders nothing without
 * credits. Used by both device pages (DeviceStoryPage, DevicePage's ScrollStoryPage).
 */
export function CreditLines({ credits, lang, className }: { credits?: Credit[]; lang: keyof Localized; className?: string }) {
  if (!credits?.length) return null;
  const t = translations[lang].projectDetail;
  return (
    <div className={`mt-7 space-y-1${className ? ` ${className}` : ""}`}>
      {credits.map((credit) => (
        <p key={credit.text.en} className={`text-[0.8125rem] leading-[1.5] ${muted}`}>
          {credit.href ? (
            <a
              href={credit.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`${muted} inline-block min-h-6 py-1 underline underline-offset-2 decoration-current/40 hover:decoration-current hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] rounded-sm focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0066cc] focus-visible:ring-offset-2`}
            >
              {credit.text[lang]}
              <ArrowUpRight size={13} aria-hidden="true" className="ml-0.5 inline-block align-[-0.125em]" />
              <span className="sr-only"> ({t.opensInNewTab})</span>
            </a>
          ) : (
            credit.text[lang]
          )}
        </p>
      ))}
    </div>
  );
}

function subscribeDesktop(onChange: () => void) {
  const query = window.matchMedia(DEVICE_DESKTOP_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const isDesktop = () => window.matchMedia(DEVICE_DESKTOP_QUERY).matches;

/** True from the device pages' desktop breakpoint (`lg`, DEVICE_DESKTOP_QUERY). */
export const useDeviceDesktop = () => useSyncExternalStore(subscribeDesktop, isDesktop);

/** True while the site is in dark mode (the `dark` class on <html>); ClickSpark's colour follows it. */
export function useIsDark() {
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const checkDarkMode = () => setIsDark(document.documentElement.classList.contains("dark"));
    checkDarkMode();
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);
  return isDark;
}
