import type { CSSProperties } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router";
import { translations } from "../../translations";
import { useLanguage } from "../../context/LanguageContext";
import { mobileHeadroomCss } from "../character/choreography";
import { Section } from "../onepager/Section";
import { sectionPath } from "../shell/sections";

/** Below `lg`: how far the resting 3D character reaches up from the bottom window edge (a CSS length). */
const CHARACTER_HEADROOM = mobileHeadroomCss();

/**
 * Section 1 of the one-pager: the hero, one window high.
 * From `lg` up: text centred inside the left column, the right side stays free for the 3D character (pages/Home.tsx
 * mounts it); the top padding keeps the text clear of the floating logo and the switch pill – the block sits where
 * it sat under the former 56 px header (frame D1).
 * Below `lg`: text over the full width, centred vertically between the logo row and the head of the resting
 * character in the bottom right corner (Raphi, 2026-12-08: more space at the top, the text "more centred from top to
 * bottom"). The two paddings are those limits plus a gap (tokens `--hero-*-mobile` in theme.css; the character's
 * height comes from its choreography, in `svh` like the hero itself, so a phone's browser bar does not move it).
 * Where the text is taller than the space in between (small phones, landscape) it starts at the upper limit and
 * the hero grows taller than the window.
 */
export function HeroSection() {
  const { lang } = useLanguage();
  const reduceMotion = useReducedMotion();
  const t = translations[lang];

  // Entrance motion of the hero text; skipped when the visitor prefers reduced motion.
  const enter = (y: number) => (reduceMotion ? false : { opacity: 0, y });

  return (
    <Section id="top" contained={false}>
      <div
        style={{ "--character-headroom": CHARACTER_HEADROOM } as CSSProperties}
        className="flex flex-1 items-center min-h-svh pt-[var(--hero-top-mobile)] pb-[calc(max(var(--character-headroom),var(--hero-pill-clear-mobile))+var(--hero-gap-mobile))] lg:pt-[7.5rem] lg:pb-16"
      >
        <div className="w-full max-w-[90rem] mx-auto px-8 lg:px-0">
          <div className="flex flex-col items-center text-center lg:ml-[12.5%] lg:w-[44.444%]">
            {/* Main Headline */}
            <motion.h1
              id="top-heading"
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

            {/* CTA links: both scroll to a section of this page (their paths belong to the home route). */}
            <motion.div
              initial={enter(20)}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.4 }}
              className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2"
            >
              {/* data-character-target: the character points at this button from time to time */}
              <Link
                data-character-target
                to={sectionPath("projects")}
                className="inline-flex items-center justify-center px-6 py-3 bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#1d1d1f] rounded-full text-sm font-medium hover:bg-[#333336] dark:hover:bg-[#e5e5ea] hover:no-underline focus-visible:no-underline transition-all focus:outline-hidden focus:ring-2 focus:ring-[#0066cc] focus:ring-offset-2"
              >
                {t.home.viewProjectsButton}
              </Link>
              <Link
                to={sectionPath("contact")}
                className="inline-flex items-center justify-center gap-1 px-6 py-3 text-[#0066cc] hover:text-[#0055aa] dark:text-[#4da6ff] dark:hover:text-[#66b3ff] rounded-full text-sm font-medium hover:no-underline focus-visible:no-underline transition-colors focus:outline-hidden focus:ring-2 focus:ring-[#0066cc] focus:ring-offset-2"
              >
                {t.home.getInTouchButton}
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14"/>
                  <path d="M12 5l7 7-7 7"/>
                </svg>
              </Link>
            </motion.div>
          </div>
        </div>
      </div>
    </Section>
  );
}
