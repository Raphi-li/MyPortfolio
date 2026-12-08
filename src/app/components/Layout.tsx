import { useState, useEffect, useLayoutEffect } from 'react';
import type { MouseEvent } from 'react';
import { NavLink, useLocation, useMatches, useOutlet } from 'react-router';
import { motion, AnimatePresence, useReducedMotion } from 'motion/react';
import { translations } from '../translations';
import { useLanguage } from '../context/LanguageContext';
import { FloatingLogo } from './shell/FloatingLogo';
import { SwitchPill } from './shell/SwitchPill';
import { MenuPill } from './shell/MenuPill';
import type { MenuPillItem } from './shell/MenuPill';
import { HOME_ROUTE_ID, MENU_OF_SECTION, PROJECT_ROUTE_ID, sectionPath } from './shell/sections';
import type { MenuKey } from './shell/sections';
import { useActiveSection, useScrolled } from './shell/useScrollSpy';

type Theme = 'light' | 'dark';

// The site follows the system colour scheme. Only the toggle stores a choice, and only while it differs from the
// system. Keep the key and the rule in sync with the inline script in index.html (it sets the class before paint).
const THEME_OVERRIDE_KEY = 'theme-override';
const SYSTEM_DARK = '(prefers-color-scheme: dark)';

function readThemeOverride(): Theme | null {
  try {
    const stored = localStorage.getItem(THEME_OVERRIDE_KEY);
    return stored === 'dark' || stored === 'light' ? stored : null;
  } catch {
    return null; // storage blocked (private mode): follow the system
  }
}

function storeThemeOverride(theme: Theme | null) {
  try {
    if (theme) localStorage.setItem(THEME_OVERRIDE_KEY, theme);
    else localStorage.removeItem(THEME_OVERRIDE_KEY);
  } catch {
    /* the choice then only lasts until the page is left */
  }
}

/** A page other than the one-pager starts at its top. (The one-pager places itself, see shell/useSectionRouting.) */
function StartAtTop() {
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, []);
  return null;
}

/**
 * The shell of every page. Nothing here is a header any more: the logo, the two glass pills and the fade under the
 * logo are fixed layers over the page.
 *
 * Layers, bottom to top: page colour (<body>) · background glow of the home page z -1 (onepager/ScrollGlow, fixed) ·
 * page content (auto) · top fade z-20 · 3D character z-30 (inside <main>) · menu pill
 * (sticky) and switch pill z-40 · logo z-50 · skip link. For the character to sit between the fade and the pills, <main> and the
 * page-transition wrapper must not form a stacking context: no z-index, no transform, no overflow clipping, and
 * opacity 1 at rest (the wrapper is only translucent during the 0.3 s fade between two pages).
 *
 * Nothing from here down to the sections paints a background – not this root, not <main>, not the page-transition
 * wrapper: the page colour is <body>'s (`bg-background`; see index.html for its fade on a theme change and for why
 * the body is as high as the page), and a layer at z-index -1 shows through everything above it. A fill on one of
 * them would cover the glow.
 */
export function Layout() {
  const { lang, setLang } = useLanguage();
  const [themeOverride, setThemeOverride] = useState<Theme | null>(readThemeOverride);
  const [systemDark, setSystemDark] = useState(() => window.matchMedia(SYSTEM_DARK).matches);
  const isDark = themeOverride ? themeOverride === 'dark' : systemDark;
  const location = useLocation();
  const matches = useMatches();
  const outlet = useOutlet();
  const reduceMotion = useReducedMotion();
  const scrolled = useScrolled();

  useEffect(() => {
    // Earlier versions wrote the theme on every visit, which pinned returning visitors to it.
    try {
      localStorage.removeItem('theme');
    } catch {
      /* nothing to clean up */
    }
    const query = window.matchMedia(SYSTEM_DARK);
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  // Scroll positions are set by the pages themselves (one-pager: shell/useSectionRouting, other pages: their top).
  // The browser's own restoring on back / forward would move the old page while it still fades out.
  useLayoutEffect(() => {
    window.history.scrollRestoration = 'manual';
  }, []);

  const toggleTheme = () => {
    const next: Theme = isDark ? 'light' : 'dark';
    // Back on what the system has: drop the override, the site follows the system again.
    const override = (next === 'dark') === systemDark ? null : next;
    setThemeOverride(override);
    storeThemeOverride(override);
  };
  const toggleLang = () => setLang(lang === 'de' ? 'en' : 'de');
  const t = translations[lang];

  // Which page is shown. All paths of the one-pager (`/`, `/projects`, `/contact`, …) are one route and one page:
  // moving between them must not remount it (the 3D character would load again).
  const routeId = matches[matches.length - 1]?.id;
  const isHome = routeId === HOME_ROUTE_ID;
  const pageKey = isHome ? HOME_ROUTE_ID : location.pathname;

  // Menu pill. Home page: the title of the section being read (none on the hero). Case-study page: "Projects",
  // the part of the site it belongs to. Accessibility page: none.
  const activeSection = useActiveSection(isHome);
  const activeTitle: MenuKey | null = isHome
    ? activeSection && MENU_OF_SECTION[activeSection]
    : routeId === PROJECT_ROUTE_ID
      ? 'projects'
      : null;
  const menuItems: MenuPillItem[] = [
    { key: 'projects', label: t.nav.projekte, to: sectionPath('projects') },
    { key: 'me', label: t.nav.ich, to: sectionPath('me') },
    { key: 'contact', label: t.nav.kontakt, to: sectionPath('contact') },
  ];

  // The site runs on a hash router: following "#main-content" would be read as a route. Move focus and scroll here.
  const skipToContent = (event: MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const main = document.getElementById('main-content');
    if (!main) return;
    main.focus({ preventScroll: true });
    main.scrollIntoView({ behavior: 'instant', block: 'start' });
  };

  return (
    <div className="min-h-screen text-[#1d1d1f] dark:text-[#f5f5f7] flex flex-col relative transition-colors duration-500">
      {/* Skip Link for keyboard users - WCAG 2.2 */}
      <a href="#main-content" className="skip-link" onClick={skipToContent}>
        {t.nav.skipToContent}
      </a>

      {/* Fixed layers. In the DOM before <main>, so keyboard users reach logo, switches and menu first. */}
      <FloatingLogo label={t.nav.home} />
      <SwitchPill
        isDark={isDark}
        onToggleTheme={toggleTheme}
        themeLabel={isDark ? t.nav.lightMode : t.nav.darkMode}
        lang={lang}
        onToggleLang={toggleLang}
        langLabel={lang === 'de' ? t.nav.switchToEnglish : t.nav.switchToGerman}
      />

      {/* The page above the footer. The menu comes first in the DOM (keyboard order) but is laid out after <main>
          (`order`), at the end of this box, where `position: sticky` holds it at the bottom of the window – and lets
          it ride up with the footer's upper edge at the page end. Static, no stacking context. */}
      <div className="flex flex-grow flex-col">
        <MenuPill
          label={t.nav.mainNavigation}
          items={menuItems}
          active={activeTitle}
          current={isHome ? 'location' : 'true'}
        />

        {/* Fade from the page colour under the logo, so the logo stays readable over scrolling content.
            Hidden while the page is at its top. */}
        <div
          aria-hidden="true"
          className={`top-fade fixed inset-x-0 top-0 z-20 transition-opacity duration-300 ${
            scrolled ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* `relative` without z-index: the positioned ancestor the character stage covers, but no stacking context.
            tabIndex -1: target of the skip link. */}
        <main id="main-content" role="main" tabIndex={-1} className="relative order-1 flex-grow outline-none">
          <AnimatePresence mode="wait">
            {/* `outlet` is the element of the page that was matched in THIS render; while a page fades out,
                AnimatePresence keeps its old element, so the old page stays as it was and the new one mounts once. */}
            <motion.div
              key={pageKey}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.3 }}
            >
              {!isHome && <StartAtTop />}
              {outlet}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* No logo. The menu pill stops above the footer, so the footer needs no extra clearance: 48 px above the
          copyright line, 32 px below the 44 px target of the Accessibility link (its text centred: 46 px to the edge). */}
      <footer role="contentinfo" className="relative flex flex-col items-center justify-center space-y-6 pt-12 pb-[calc(2rem+env(safe-area-inset-bottom,0px))] bg-[#f5f5f7] dark:bg-[#1d1d1f] border-t border-[#d2d2d7] dark:border-[#424245]">
        <div className="flex items-center space-x-6 text-xs text-[#5e5e63] dark:text-[#b8b8b8]">
          <span>© {new Date().getFullYear()} Raphaël Seiler</span>
          <span className="w-1 h-1 rounded-full bg-[#d2d2d7] dark:bg-[#424245]" aria-hidden="true" />
          <span>{t.footer.allRightsReserved}</span>
        </div>
        <div className="flex items-center gap-6">
          <NavLink
            to="/accessibility"
            className="inline-flex items-center text-xs text-[#5e5e63] dark:text-[#b8b8b8] hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] transition-colors focus:outline-hidden focus:ring-2 focus:ring-[#0066cc] rounded-full px-3 py-1"
          >
            {t.footer.accessibility}
          </NavLink>
        </div>
      </footer>
    </div>
  );
}
