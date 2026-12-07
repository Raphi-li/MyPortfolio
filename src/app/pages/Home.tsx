import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Link, useNavigate } from "react-router";
import { AboutMe } from "../components/AboutMe";
import { WatchGrid } from "../components/WatchGrid";
import { translations } from "../translations";
import { useLanguage } from "../context/LanguageContext";
import ClickSpark from "../components/ClickSpark";
import { ArrowRight, ArrowUpRight, Medal, Star } from "lucide-react";
import { allAwards } from "../../content/projects";
import { CharacterStage } from "../components/character/CharacterStage";
import characterStill from "../../assets/home/Raphi_Mii_4K.webp";

export function Home() {
  const { lang } = useLanguage();
  const reduceMotion = useReducedMotion();
  const [isDark, setIsDark] = useState(false);
  const navigate = useNavigate();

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


  // Entrance motion of the hero text; skipped when the visitor prefers reduced motion.
  const enter = (y: number) => (reduceMotion ? false : { opacity: 0, y });

  return (
    <>
    {/* 3D character: a decorative layer (pointer-events none, aria-hidden) plus its pause button. First in the page so
        that the button comes early in the focus order. A sibling of ClickSpark (which swaps its wrapper below 768 px
        and would remount it), and a direct part of <main> on purpose: the stage covers <main> (the nearest positioned
        ancestor) and sticks to the bottom window edge until the end of <main> – the footer's upper edge – pushes it
        up. z-30 puts it above all page content; the nav (z-50), the mobile menu (z-[55]) and the footer (z-[20]) stay
        above it, and it fades with the page transition. Nothing between here and <main> may be positioned, transformed
        or clip its overflow. */}
    <CharacterStage
      fallbackSrc={characterStill}
      className="z-30"
      pauseLabel={t.home.characterPause}
      playLabel={t.home.characterPlay}
    />
    <ClickSpark
      sparkColor={isDark ? '#ffffff' : '#000000'}
      sparkSize={19}
      sparkRadius={40}
      sparkCount={13}
      duration={400}
      disableOnMobile
    >
      <div className="w-full">
        {/* Hero: text centred inside the left column (desktop) or over the full width, top-aligned (below lg); the
            right side / the bottom of the first screen stays free for the character.
            Height = first viewport minus the fixed nav (main has pt-14). */}
        <section className="relative flex items-start lg:items-center min-h-[calc(100svh-3.5rem)] pt-10 pb-16 lg:py-16">
          <div className="w-full max-w-[90rem] mx-auto px-8 lg:px-0">
            <div className="flex flex-col items-center text-center lg:ml-[12.5%] lg:w-[44.444%]">
              {/* Main Headline */}
              <motion.h1
                initial={enter(30)}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.8, delay: 0.1 }}
                className="text-5xl md:text-7xl lg:text-8xl font-semibold tracking-tight leading-[1.05] mb-4 lg:mb-6"
              >
                <span className="block text-[#5e5e63] dark:text-[#b8b8b8] text-4xl md:text-6xl lg:text-7xl leading-[1.05]">
                  {t.home.hello}
                </span>
                <span className="block text-[#1d1d1f] dark:text-[#f5f5f7]">
                  {t.home.name}
                </span>
              </motion.h1>

              {/* Subheadline */}
              <motion.p
                initial={enter(20)}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.3 }}
                className="text-xl md:text-2xl text-[#5e5e63] dark:text-[#b8b8b8] max-w-2xl font-light mb-6 lg:mb-12"
              >
                {t.home.description}
              </motion.p>

              {/* Text alternative for the decorative character layer (CharacterStage is aria-hidden) */}
              <p className="sr-only">{t.home.characterAlt}</p>

              {/* CTA Links */}
              <motion.div
                initial={enter(20)}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, delay: 0.4 }}
                className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
              >
                {/* data-character-target: the character points at this button from time to time */}
                <button
                  data-character-target
                  onClick={() => navigate('/projects')}
                  className="px-6 py-3 bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#1d1d1f] rounded-full text-sm font-medium hover:bg-[#333336] dark:hover:bg-[#e5e5ea] transition-all focus:outline-none focus:ring-2 focus:ring-[#0066cc] focus:ring-offset-2"
                >
                  {t.home.viewProjectsButton}
                </button>
                <button
                  onClick={() => navigate('/contact')}
                  className="px-6 py-3 text-[#0066cc] hover:text-[#0055aa] dark:text-[#4da6ff] dark:hover:text-[#66b3ff] rounded-full text-sm font-medium transition-colors flex items-center gap-1 focus:outline-none focus:ring-2 focus:ring-[#0066cc] focus:ring-offset-2"
                >
                  {t.home.getInTouchButton}
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 12h14"/>
                    <path d="M12 5l7 7-7 7"/>
                  </svg>
                </button>
              </motion.div>
            </div>
          </div>
        </section>

        {/* Featured Projects - Apple Watch style app grid */}
        <section className="py-24 bg-[#f5f5f7] dark:bg-[#1d1d1f]">
          <div className="max-w-7xl mx-auto px-6 md:px-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-16"
            >
              <h3 className="text-3xl md:text-5xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] mb-4">
                {t.home.highlights}
              </h3>
              <p className="text-lg text-[#5e5e63] dark:text-[#b8b8b8] max-w-2xl mx-auto">
                {lang === 'de' ? 'Entdecke die kuratierte Auswahl meiner Arbeiten' : 'Explore the curated selection of featured work'}
              </p>
            </motion.div>

            <WatchGrid />
          </div>
        </section>

        {/* Awards Section */}
        <section className="py-24 md:py-32">
          <div className="max-w-6xl mx-auto px-6 md:px-12">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6 }}
              className="text-center mb-16"
            >
              <h3 className="text-3xl md:text-5xl font-semibold tracking-tight text-[#1d1d1f] dark:text-[#f5f5f7] mb-4">
                {lang === 'de' ? 'Auszeichnungen.' : 'Awards.'}
              </h3>
              <p className="text-lg text-[#5e5e63] dark:text-[#b8b8b8] max-w-2xl mx-auto">
                {lang === 'de' ? 'Anerkennung für meine Arbeit an der OST.' : 'Recognition for my work at OST.'}
              </p>
            </motion.div>

            <div className="grid gap-6 md:grid-cols-2">
              {allAwards.map(({ award, project }, i) => (
                <motion.div
                  key={award.id}
                  initial={{ opacity: 0, y: 30 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.6, delay: i * 0.1 }}
                  className="group flex flex-col overflow-hidden rounded-3xl bg-[#f5f5f7] dark:bg-[#1d1d1f] border border-[#d2d2d7]/50 dark:border-white/10 hover:scale-[1.01] transition-transform duration-500 ease-out"
                >
                  {award.image && (
                    <img
                      src={award.image}
                      alt={award.title[lang]}
                      loading="lazy"
                      className="w-full aspect-[3/2] object-cover"
                    />
                  )}
                  <div className="p-6 flex flex-col gap-3">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#1d1d1f]">
                        {award.status === "won" ? <Medal size={22} /> : <Star size={20} />}
                      </span>
                      <span className="text-sm font-medium text-[#0066cc] dark:text-[#4da6ff]">
                        {award.result[lang]}
                      </span>
                    </div>
                    <h4 className="text-xl font-semibold text-[#1d1d1f] dark:text-[#f5f5f7]">
                      {award.title[lang]}
                    </h4>
                    <p className="text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">
                      {project.content.title[lang]}
                    </p>
                    <p className="text-sm text-[#5e5e63] dark:text-[#b8b8b8] font-light leading-relaxed">
                      {award.description[lang]}
                    </p>
                    <p className="text-xs text-[#5e5e63] dark:text-[#b8b8b8]">
                      {award.date[lang]}
                    </p>

                    <div className="flex flex-wrap gap-3 pt-3">
                      <Link
                        to={`/projects/${project.meta.id}`}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#1d1d1f] rounded-full text-sm font-medium hover:bg-[#333336] dark:hover:bg-[#e5e5ea] transition-all focus:outline-none focus:ring-2 focus:ring-[#0066cc] focus:ring-offset-2"
                      >
                        {lang === 'de' ? 'Zum Projekt' : 'View project'}
                        <ArrowRight size={16} aria-hidden="true" />
                      </Link>
                      <a
                        href={award.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 border border-[#d2d2d7] dark:border-[#424245] text-[#1d1d1f] dark:text-[#f5f5f7] rounded-full text-sm font-medium hover:bg-white dark:hover:bg-black transition-all focus:outline-none focus:ring-2 focus:ring-[#0066cc] focus:ring-offset-2"
                      >
                        {lang === 'de' ? 'Zur OST-Seite' : 'View on OST website'}
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* About Me */}
        <AboutMe />

      </div>
    </ClickSpark>

    </>
  );
}
