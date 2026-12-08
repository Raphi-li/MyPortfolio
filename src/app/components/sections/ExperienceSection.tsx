// Experience (variant EA): from `md` up the time ruler with the window stack (experience/TimeMachine), below `md` the
// app switcher as before. Outer spacing, glow and heading style come from Section / SectionHeading.
import { useEffect, useState } from "react";
import { timeline } from "../../../content/timeline";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../translations";
import { AppSwitcher } from "../AppSwitcher";
import { Section, SectionHeading } from "../onepager/Section";
import { TimeMachine } from "./experience/TimeMachine";

// Same breakpoint as the old Experience page. Between 768 and 876 px the stack is narrower than its 600 px.
const DESKTOP_QUERY = "(min-width: 768px)";

function useIsDesktop() {
  const [isDesktop, setIsDesktop] = useState(() => typeof window !== "undefined" && window.matchMedia(DESKTOP_QUERY).matches);
  useEffect(() => {
    const mq = window.matchMedia(DESKTOP_QUERY);
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return isDesktop;
}

export function ExperienceSection() {
  const { lang } = useLanguage();
  const t = translations[lang];
  const isDesktop = useIsDesktop();

  const pick = (de: string, en?: string) => (lang === "en" && en ? en : de);
  const items = timeline.map((exp) => ({
    ...exp,
    role: pick(exp.role, exp.roleEn),
    company: pick(exp.company, exp.companyEn),
    period: pick(exp.period, exp.periodEn),
    description: pick(exp.description, exp.descriptionEn),
    details: pick(exp.details ?? "", exp.detailsEn),
  }));

  return (
    <Section id="experience">
      <SectionHeading id="experience">{t.experience.title}</SectionHeading>
      {isDesktop ? <TimeMachine items={items} /> : <AppSwitcher items={items} />}
    </Section>
  );
}
