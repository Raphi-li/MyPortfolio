import { Section, SectionHeading } from "../onepager/Section";
import { WatchGrid } from "../WatchGrid";
import { translations } from "../../translations";
import { useLanguage } from "../../context/LanguageContext";

/**
 * Projects: the centred heading and the watch-style app grid, one round app per project. Every app is a link to the
 * project's case-study page; the grid brings its own hint line. Section fill, glow, padding and the heading style come
 * from the shared Section wrapper.
 */
export function ProjectsSection() {
  const { lang } = useLanguage();
  const t = translations[lang];

  return (
    <Section id="projects">
      <SectionHeading id="projects" align="center">
        {t.home.highlights}
      </SectionHeading>
      <WatchGrid />
    </Section>
  );
}
