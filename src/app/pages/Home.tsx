import { useEffect, useState } from "react";
import { translations } from "../translations";
import { useLanguage } from "../context/LanguageContext";
import ClickSpark from "../components/ClickSpark";
import { CharacterStage } from "../components/character/CharacterStage";
import { ScrollGlow } from "../components/onepager/ScrollGlow";
import characterStill from "../../assets/home/Raphi_Mii_4K.webp";
import { HeroSection } from "../components/sections/HeroSection";
import { ProjectsSection } from "../components/sections/ProjectsSection";
import { AboutSection } from "../components/sections/AboutSection";
import { AwardsSection } from "../components/sections/AwardsSection";
import { ExperienceSection } from "../components/sections/ExperienceSection";
import { HobbiesSection } from "../components/sections/HobbiesSection";
import { ContactSection } from "../components/sections/ContactSection";
import { useSectionRouting } from "../components/shell/useSectionRouting";

/**
 * The one page of the site: the background glow, the 3D character and the seven sections. It answers `/` and one path per section
 * (`/projects`, `/me`, `/awards`, `/experience`, `/hobbies`, `/contact`) – one route, so it stays mounted while the
 * menu is used; `useSectionRouting` scrolls to the section of the open path.
 */
export function Home() {
  const { lang } = useLanguage();
  const [isDark, setIsDark] = useState(false);
  useSectionRouting();

  useEffect(() => {
    const checkDarkMode = () => {
      setIsDark(document.documentElement.classList.contains('dark'));
    };
    checkDarkMode();
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const t = translations[lang];

  return (
    <>
    {/* The one background glow of the page: fixed to the window behind everything (z-index -1), decorative. Mounted
        here, so only the home page has it, and once: the menu changes the path, not the route, so it never restarts.
        The pause button of the character below also holds its breathing. */}
    <ScrollGlow />
    {/* 3D character: a decorative layer (pointer-events none, aria-hidden) plus its pause button. First in the page so
        that the button comes early in the focus order. A sibling of ClickSpark and a direct part of <main> on
        purpose: the stage covers <main> (the nearest positioned ancestor) and sticks to the bottom window edge until the end of <main> – the footer's upper
        edge – pushes it up. z-30 puts it above all page content and the fade under the logo (z-20); the menu pill and
        the switch pill (z-40) and the logo (z-50) stay above it, and it fades with the page transition. Nothing
        between here and <main> may be positioned, transformed or clip its overflow – the only element in between is
        the page-transition wrapper of Layout.tsx, which is static and only translucent while two pages cross-fade. */}
    <CharacterStage
      fallbackSrc={characterStill}
      className="z-30"
      pauseLabel={t.home.characterPause}
      playLabel={t.home.characterPlay}
    />
    {/* ClickSpark's wrapper is `relative` without z-index: no stacking context, the sections keep their place in
        the layer order of the page. The wrapper is always the same element – ClickSpark itself switches the sparks
        off below 768 px (`disableOnMobile`) and under reduced motion without remounting the sections. Its canvas is
        a fixed layer of the window's size (z-10): above the sections, below the fade, the character and the pills. */}
    <ClickSpark
      sparkColor={isDark ? '#ffffff' : '#000000'}
      sparkSize={19}
      sparkRadius={40}
      sparkCount={13}
      duration={400}
      disableOnMobile
    >
      <div className="w-full">
        <HeroSection />
        <ProjectsSection />
        <AboutSection />
        <AwardsSection />
        <ExperienceSection />
        <HobbiesSection />
        <ContactSection />
      </div>
    </ClickSpark>
    </>
  );
}
