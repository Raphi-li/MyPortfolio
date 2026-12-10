// The project's own awards on a chapter-block device page, after the result chapter (SCRJ Lakers, handoff §5
// "Awards block", Figma 290:18426 / mobile 292:19161). The same parts as the home Awards section (sections/
// AwardsSection.tsx: the result first, then photo, title, date, the OST link) without the description and without
// "View project" – the visitor is on the project already. Desktop: two columns of 504 px, gap 48; phones: one column.
// Shown when `content.showAwards` is set; the section heading comes from the page.
import { ArrowUpRight } from "lucide-react";
import type { Award } from "../../../content/projects";
import { translations } from "../../translations";
import { useLanguage } from "../../context/LanguageContext";
import { muted, secondaryButton, strong } from "./shared";

/** Separator between the place and the second part inside `award.result` (as in the home Awards section). */
const RESULT_SEPARATOR = " · ";

export function AwardsBlock({ awards }: { awards: Award[] }) {
  const { lang } = useLanguage();
  const t = translations[lang].projectDetail;

  return (
    // Desktop (D11): the results stand 30 px under the section title (its 48 px margin less 18), the parts below
    // spaced as measured on the frame.
    <ul className="grid gap-y-14 md:grid-cols-2 md:gap-x-8 lg:gap-x-12 lg:-mt-[18px]">
      {awards.map((award) => {
        const [place, ...rest] = award.result[lang].split(RESULT_SEPARATOR);
        const detail = award.detail?.[lang] ?? rest.join(RESULT_SEPARATOR);
        // The result comes before the heading on screen; heading navigation lands below it, so the heading names it
        // as its description (as on the home page).
        const resultId = `project-award-${award.id}-result`;
        return (
          <li key={award.id} className="flex min-w-0 flex-col items-start">
            <div id={resultId}>
              {/* A nominated award keeps its result word in text/secondary, so it does not read as a win. */}
              <p
                className={`text-[2.75rem] lg:text-5xl font-semibold leading-[1.1] tracking-[-0.02em] ${
                  award.status === "won" ? strong : muted
                }`}
              >
                {place}
              </p>
              {detail && <p className={`mt-1 lg:mt-0 text-base leading-[1.5] ${muted}`}>{detail}</p>}
            </div>
            {award.image && (
              <img
                loading="lazy"
                decoding="async"
                src={award.image}
                alt={award.imageAlt?.[lang] ?? award.title[lang]}
                width={504}
                height={336}
                className="mt-4 lg:mt-5 block aspect-[3/2] h-auto w-full rounded-[24px] bg-[#f5f5f7] object-cover dark:bg-[#1d1d1f]"
              />
            )}
            <h3
              aria-describedby={resultId}
              className={`mt-4 lg:mt-5 text-xl font-semibold leading-[1.3] tracking-tight ${strong}`}
            >
              {award.title[lang]}
            </h3>
            <p className={`mt-1.5 lg:mt-2 text-xs leading-[1.5] ${muted}`}>{award.date[lang]}</p>
            <a
              href={award.link}
              target="_blank"
              rel="noopener noreferrer"
              className={`mt-4 ${secondaryButton}`}
            >
              {t.viewOnOst}
              {/* The link repeats per award: the award's title makes its name unique. */}
              <span className="sr-only">
                : {award.title[lang]} ({t.opensInNewTab})
              </span>
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </li>
        );
      })}
    </ul>
  );
}
