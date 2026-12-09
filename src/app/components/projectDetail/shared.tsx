// Building blocks of the project detail page, shared by the standard page (pages/ProjectDetail.tsx) and the device
// page (DevicePage.tsx). Moved here unchanged from ProjectDetail.tsx so both pages render them the same way.
import { CSSProperties } from "react";
import { Link } from "react-router";
import { motion } from "motion/react";
import { ArrowLeft, Check } from "lucide-react";
import { translations } from "../../translations";
import { useLanguage } from "../../context/LanguageContext";
import type { Figure, Localized, TitledText } from "../../../content/projects";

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

export function SectionTitle({ children }: { children: string }) {
  return <h2 className={`text-3xl md:text-5xl font-semibold tracking-tight ${strong} mb-8 md:mb-12`}>{children}</h2>;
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
