import { Section, SectionHeading } from "../onepager/Section";
import { translations } from "../../translations";
import { useLanguage } from "../../context/LanguageContext";

const strongClass = "font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]";

/**
 * About me: the heading and the statement as one paragraph. The text comes as segments from the translations
 * (`home.statement`); the five highlighted phrases are <strong>, all in the same style (no gradient – Raphi,
 * 2026-12-08). Nothing to operate.
 */
export function AboutSection() {
  const { lang } = useLanguage();
  const t = translations[lang];

  return (
    <Section id="me">
      <SectionHeading id="me">{t.home.aboutTitle}</SectionHeading>
      <p className="max-w-[760px] text-[24px] lg:text-[34px] font-normal leading-[1.4] tracking-[-0.01em] text-[#5e5e63] dark:text-[#b8b8b8]">
        {t.home.statement.map((segment, i) =>
          segment.strong ? (
            <strong key={i} className={strongClass}>
              {segment.text}
            </strong>
          ) : (
            segment.text
          ),
        )}
      </p>
    </Section>
  );
}
