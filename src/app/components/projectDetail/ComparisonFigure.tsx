// Before/after pairs in one tinted panel after the process tiles (Beratungsassistenz – SGKB, D04/D05, handoff §5):
// desktop a 1056 px panel with two pictures per row (472 × 295, radius 12; before left, after right), above each a pill
// "Before" / "After" and the screen's name as the UI shows it (German in both languages, in quotes, `lang="de"`), a
// caption under each picture and one caption under all of them. Tablets: two narrower columns; phones: one column.
//
// The pill words come from translations.ts; "After" is filled in the project colour where white text on it reaches
// 4.5:1 (#008751: 4.58:1), otherwise in its dark ink (`--accent-fill`, set by the page); "Before" stays neutral.
import { Fragment } from "react";
import { translations } from "../../translations";
import { useLanguage } from "../../context/LanguageContext";
import type { ComparisonFigure as ComparisonFigureData, Localized } from "../../../content/projects";
import { muted, strong } from "./shared";

const pillBase = "inline-flex shrink-0 items-center rounded-full px-2.5 lg:px-3 py-1 text-[0.8125rem] lg:text-sm font-semibold leading-none";
const pillClass = {
  before: `${pillBase} bg-[#e8e8ed] text-[#1d1d1f] dark:bg-[#2c2c2e] dark:text-[#f5f5f7]`,
  after: `${pillBase} bg-[var(--accent-fill)] text-white`,
} as const;

/** Quotation marks of the page language (house style: «…» in German, “…” in English). */
const quotes = { de: ["«", "»"], en: ["“", "”"] } as const;

/**
 * An English caption quotes the German UI words in “…” ("chips “Bestätigt” and “Offen”"): the quoted text is marked
 * `lang="de"` (WCAG 3.1.2), the quote marks stay outside. German captions are returned as they are.
 */
function captionText(text: string, lang: "de" | "en") {
  if (lang !== "en") return text;
  return text.split(/(“[^”]*”)/).map((part, i) =>
    part.startsWith("“") && part.endsWith("”") ? (
      <Fragment key={i}>
        “<span lang="de">{part.slice(1, -1)}</span>”
      </Fragment>
    ) : (
      part
    ),
  );
}

export function ComparisonPanel({ figures, caption }: { figures: ComparisonFigureData[]; caption: Localized }) {
  const { lang } = useLanguage();
  const t = translations[lang].projectDetail;
  const [open, close] = quotes[lang];
  return (
    <figure className="mt-10 rounded-[24px] bg-[#f5f5f7] dark:bg-[#1d1d1f] p-4 pb-5 md:p-10">
      <ul className="grid gap-8 md:grid-cols-2 md:gap-x-6 lg:gap-x-8">
        {figures.map((figure) => (
          <li key={figure.src} className="min-w-0">
            <figure>
              <p className="mb-2.5 lg:mb-3 flex flex-wrap items-center gap-x-2.5 lg:gap-x-3 gap-y-1.5">
                <span className={pillClass[figure.label]}>{t[figure.label]}</span>
                <span className={`text-[0.9375rem] lg:text-[1.0625rem] font-semibold tracking-tight leading-[1.3] ${strong}`}>
                  {open}
                  <span lang="de">{figure.term}</span>
                  {close}
                </span>
              </p>
              <img
                loading="lazy"
                decoding="async"
                src={figure.src}
                alt={figure.alt[lang]}
                width={figure.width}
                height={figure.height}
                className="block w-full aspect-[472/295] object-cover object-top rounded-[12px] border border-black/8 dark:border-white/12"
              />
              <figcaption className={`mt-2.5 lg:mt-3 text-[0.8125rem] lg:text-[0.9375rem] leading-[1.45] ${muted}`}>
                {captionText(figure.caption[lang], lang)}
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <figcaption className={`mt-6 lg:mt-8 text-[0.8125rem] lg:text-[0.9375rem] leading-[1.5] ${muted}`}>{captionText(caption[lang], lang)}</figcaption>
    </figure>
  );
}
