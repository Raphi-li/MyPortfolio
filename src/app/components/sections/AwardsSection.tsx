// Awards (variant AA – the result is the headline): one row per award of `allAwards`, in data order.
// From `md` up: result block, then photo (340 × 227) and details side by side. Below `md` (frame "AA-m · with
// photos", Raphi 2026-12-08): one column – result, the photo at full column width (3:2, same radius), details
// without the description. Outer spacing, glow and heading style come from Section / SectionHeading.
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { Link } from "react-router";
import { allAwards } from "../../../content/projects";
import { useLanguage } from "../../context/LanguageContext";
import { Section, SectionHeading } from "../onepager/Section";

/** Separator between the place and the optional second part inside `award.result`, e.g. "3rd Place · Category …". */
const RESULT_SEPARATOR = " · ";

// Drawn 32 px high; the ::after extends the hit area to 44 px (theme.css sets min 44 px on every a / button).
const buttonBase =
  "relative inline-flex h-8 min-h-0 min-w-0 items-center gap-1 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:-inset-y-1.5 after:content-['']";

const textPrimary = "text-[#1d1d1f] dark:text-[#f5f5f7]";
const textSecondary = "text-[#5e5e63] dark:text-[#b8b8b8]";

export function AwardsSection() {
  const { lang } = useLanguage();

  return (
    <Section id="awards">
      <SectionHeading id="awards">{lang === "de" ? "Auszeichnungen." : "Awards."}</SectionHeading>

      <ul className="max-w-[788px]">
        {allAwards.map(({ award, project }, i) => {
          const [place, ...rest] = award.result[lang].split(RESULT_SEPARATOR);
          const resultDetail = rest.join(RESULT_SEPARATOR);
          const won = award.status === "won";
          // Both links repeat per award; the award title is their description for screen readers.
          const titleId = `award-${award.id}-title`;
          // The result comes before the heading on screen; heading navigation lands below it, so the heading names
          // it as its description.
          const resultId = `award-${award.id}-result`;

          return (
            <li key={award.id} className={i > 0 ? "mt-4 border-t border-border pt-4 md:mt-12 md:pt-12" : undefined}>
              {/* Result block. No status badge (removed on Raphi's instruction, 2026-12-08): the status is carried by the
                  words; a nominated award keeps its result word in text/secondary so it does not read as a win. */}
              <div id={resultId} className="flex flex-col items-start gap-1.5 md:gap-2">
                <p
                  className={`text-[44px] font-semibold leading-[1.1] tracking-[-0.02em] md:text-[72px] md:leading-[1.05] ${
                    won ? textPrimary : textSecondary
                  }`}
                >
                  {place}
                </p>
                {resultDetail && (
                  <p className={`text-sm font-medium leading-[1.5] md:text-base ${textSecondary}`}>{resultDetail}</p>
                )}
              </div>

              <div className="mt-1.5 md:mt-5 md:flex md:items-start md:gap-10">
                {award.image && (
                  <img
                    src={award.image}
                    alt={award.title[lang]}
                    width={340}
                    height={227}
                    loading="lazy"
                    decoding="async"
                    // Phones: full column width, 12 px above (6 + the wrapper's 6) and below. `md`: the fixed slot.
                    className="mt-1.5 mb-3 block aspect-[3/2] h-auto w-full shrink-0 rounded-[24px] bg-[#f5f5f7] object-cover md:m-0 md:aspect-auto md:h-[227px] md:w-[340px] dark:bg-[#1d1d1f]"
                  />
                )}

                <div className="flex min-w-0 flex-col gap-1.5 md:max-w-[408px] md:flex-1 md:gap-2">
                  <h3 id={titleId} aria-describedby={resultId} className={`text-lg font-semibold leading-[1.3] tracking-normal md:text-xl md:leading-[1.3] ${textPrimary}`}>
                    {award.title[lang]}
                  </h3>
                  <p className={`text-sm font-medium leading-[1.5] ${textPrimary}`}>{project.content.title[lang]}</p>
                  <p className={`hidden text-sm font-light leading-[1.6] md:block ${textSecondary}`}>
                    {award.description[lang]}
                  </p>
                  <p className={`text-xs leading-[1.5] ${textSecondary}`}>{award.date[lang]}</p>

                  <div className="mt-1.5 flex flex-wrap gap-3 md:mt-2">
                    <Link
                      to={`/projects/${project.meta.id}`}
                      aria-describedby={titleId}
                      className={`${buttonBase} bg-[#1d1d1f] text-white hover:bg-[#333336] hover:text-white dark:bg-[#f5f5f7] dark:text-[#1d1d1f] dark:hover:bg-[#e5e5ea] dark:hover:text-[#1d1d1f]`}
                    >
                      {lang === "de" ? "Zum Projekt" : "View project"}
                      <ArrowRight size={14} aria-hidden="true" />
                    </Link>
                    <a
                      href={award.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-describedby={titleId}
                      className={`${buttonBase} bg-[#f5f5f7] text-[#1d1d1f] hover:bg-[#e8e8ed] hover:text-[#1d1d1f] dark:bg-[#1d1d1f] dark:text-[#f5f5f7] dark:hover:bg-[#2d2d2f] dark:hover:text-[#f5f5f7]`}
                    >
                      {lang === "de" ? "Zur OST-Seite" : "View on OST website"}
                      <ArrowUpRight size={14} aria-hidden="true" />
                    </a>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
