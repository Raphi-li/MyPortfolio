// The project detail page of a project with a 3D device (SPRYTE; Figma "Idea · Project detail pages with 3D devices",
// build notes in handoff.md): a scroll story in chapters one window high. Intro, Charter, Goal, Result and Reflection
// are device chapters (DeviceChapter: text column + device spot, sides alternating, starting right); Process,
// Highlight and Testing stay as on the standard page, full width, and the device leaves for them (`data-device-gap`).
// The 3D totem itself is one fixed layer (device/DeviceStage), loaded lazily: three.js never delays the first paint.
import { ReactNode, Suspense, lazy, useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Link } from "react-router";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import ClickSpark from "../ClickSpark";
import { translations } from "../../translations";
import { useLanguage } from "../../context/LanguageContext";
import { projects } from "../../../content/projects";
import type { DeviceSide, Project, StoryChapter, StoryStep, TitledText } from "../../../content/projects";
import type { DeviceStageStatus } from "../device/DeviceStage";
import { DEVICE_ATTR, DEVICE_DESKTOP_QUERY } from "../device/layout";
import figmaLogoImg from "../../../assets/shared/Figma-logo.svg";
import { DeviceChapter } from "./DeviceChapter";
import { StageBoundary } from "./StageBoundary";
import { useEdgeFade } from "./useEdgeFade";
import {
  BackLink,
  Caption,
  Figures,
  SectionTitle,
  Steps,
  accentVars,
  ease,
  figureAlt,
  muted,
  primaryButton,
  secondaryButton,
  strong,
  tile,
} from "./shared";

const DeviceStage = lazy(() => import("../device/DeviceStage").then((module) => ({ default: module.DeviceStage })));

/** The chapters that can show the device, in page order. */
const CHAPTER_ORDER: StoryChapter[] = ["intro", "charter", "goal", "result", "reflection"];

/** A project gets the device page when its device is built and it has the screens and the story for it. */
export function isDevicePage(project: Project) {
  return (
    project.meta.device === "signage" && !!project.images.screens?.length && !!project.content.story?.length
  );
}

function subscribeDesktop(onChange: () => void) {
  const query = window.matchMedia(DEVICE_DESKTOP_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}
const isDesktop = () => window.matchMedia(DEVICE_DESKTOP_QUERY).matches;

/* ---------- text pieces ---------- */

/** Eyebrow in text/secondary with a dot in the project colour. `as="h2"`: the eyebrow is the section's heading. */
function Eyebrow({ children, as: Tag = "p", className = "" }: { children: string; as?: "p" | "h2"; className?: string }) {
  return (
    <Tag className={`flex items-center gap-2 text-sm font-semibold tracking-tight ${muted} ${className}`}>
      <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
      {children}
    </Tag>
  );
}

/** Heading of a device chapter: as the section titles, smaller beside the device in the phone stage. */
function ChapterTitle({ children }: { children: string }) {
  return (
    <h2 className={`mt-2 lg:mt-3 text-2xl lg:text-5xl font-semibold tracking-tight leading-[1.1] ${strong} break-words`}>
      {children}
    </h2>
  );
}

/** Large statement text (charter, reflection): 24 px on desktop. */
const statement = `text-xl lg:text-2xl font-semibold leading-[1.3] lg:leading-[1.2] ${strong}`;

/** The results as a list instead of tiles (D7). Untitled entries stay paragraphs. */
function ResultList({ value }: { value: string | TitledText[] }) {
  if (!Array.isArray(value)) return <p className={`text-lg lg:text-xl leading-relaxed ${muted}`}>{value}</p>;
  return (
    <ul className="space-y-6 lg:space-y-7">
      {value.map((item, i) => (
        <li key={item.title || i}>
          {item.title && <h3 className={`text-xl lg:text-2xl font-semibold tracking-tight ${strong}`}>{item.title}</h3>}
          <p className={`mt-1 text-base lg:text-lg leading-relaxed ${muted}`}>{item.desc}</p>
        </li>
      ))}
    </ul>
  );
}

/** A section between device chapters: no device (it leaves to its side). As on the standard page. */
function GapSection({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <motion.section
      {...{ [DEVICE_ATTR.gap]: "" }}
      initial={{ opacity: 0, y: 40 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 0.7, ease }}
      className={`py-12 lg:py-16 ${className}`}
    >
      {children}
    </motion.section>
  );
}

/* ---------- page ---------- */

export function DevicePage({ project }: { project: Project }) {
  const { lang } = useLanguage();
  const t = translations[lang];
  const { meta, content, images, links } = project;
  const screens = images.screens ?? [];
  const story: StoryStep[] = content.story ?? [];
  const title = content.title[lang];

  const reduceMotion = useReducedMotion() ?? false;
  const desktop = useSyncExternalStore(subscribeDesktop, isDesktop);
  const [status, setStatus] = useState<DeviceStageStatus>("loading");
  const onStatusChange = useCallback((next: DeviceStageStatus) => setStatus(next), []);
  const onStageError = useCallback(() => setStatus("failed"), []);
  const rootRef = useRef<HTMLDivElement>(null);

  // ClickSpark's colour follows the theme, as on the standard page.
  const [isDark, setIsDark] = useState(false);
  useEffect(() => {
    const checkDarkMode = () => setIsDark(document.documentElement.classList.contains("dark"));
    checkDarkMode();
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, []);

  const edgeFade = desktop && !reduceMotion;
  useEdgeFade(rootRef, edgeFade, `${lang}-${desktop}`);

  const hasText: Record<StoryChapter, boolean> = {
    intro: true,
    charter: !!content.charter[lang],
    goal: !!content.goal,
    result: !!content.result,
    reflection: !!content.reflection,
  };
  // The device chapters on this page, in page order; sides alternate starting right (all right under reduced motion).
  const deviceSteps = CHAPTER_ORDER.flatMap((chapter) => {
    const step = story.find((s) => s.chapter === chapter);
    return step && hasText[chapter] && screens[step.screen] ? [step] : [];
  });
  const sideOf = (chapter: StoryChapter): DeviceSide => {
    const i = deviceSteps.findIndex((s) => s.chapter === chapter);
    return reduceMotion || i % 2 === 0 ? "right" : "left";
  };

  /** A chapter with the device, or – if the story leaves it out – a plain full-width section. */
  const chapter = (name: StoryChapter, head: ReactNode, body: ReactNode, before?: ReactNode) => {
    const step = deviceSteps.find((s) => s.chapter === name);
    if (!step) {
      return (
        <section {...{ [DEVICE_ATTR.gap]: "" }} className={`py-12 lg:py-16 max-w-[520px] ${name === "intro" ? "pt-[4.25rem] lg:pt-[10.5rem]" : ""}`}>
          {before}
          <div className={before ? "pt-8" : ""}>
            {head}
            <div className="mt-6">{body}</div>
          </div>
        </section>
      );
    }
    return (
      <DeviceChapter
        chapter={name}
        side={sideOf(name)}
        screenIndex={step.screen}
        screen={screens[step.screen]}
        screenCount={screens.length}
        desktop={desktop}
        ready={status === "ready"}
        edgeFade={edgeFade}
        before={before}
        head={head}
        body={body}
      />
    );
  };

  const index = projects.findIndex((p) => p.meta.id === meta.id);
  const next = projects[(index + 1) % projects.length];

  return (
    // The sections between the chapters and their tiles slide in; under reduced motion they do not move (WCAG 2.3.3).
    // Only this page: the standard project page keeps its own behaviour.
    <MotionConfig reducedMotion="user">
      <ClickSpark sparkColor={isDark ? "#ffffff" : "#000000"} sparkSize={19} sparkRadius={40} sparkCount={13} duration={400} disableOnMobile>
        {/* No glow at the top of the page: the 3D layer draws the glow behind the device. Phones: the page starts
            clear of the logo row; desktop: the intro chapter starts at the window top and places its own text. */}
        <div className="relative w-full min-h-screen pt-[4.25rem] lg:pt-0 pb-24" style={accentVars(meta.color)}>
          <div ref={rootRef} {...{ [DEVICE_ATTR.root]: "" }} className="relative max-w-6xl mx-auto px-6 md:px-12">
            {/* 1 · Intro: header, intro text, stats and prototype (formerly on the floating card) */}
            {chapter(
              "intro",
              <div>
                <div className="flex flex-col items-start gap-3 lg:flex-row lg:items-center">
                  {images.logo && (
                    <div className="w-11 h-11 lg:w-12 lg:h-12 shrink-0 rounded-xl bg-white shadow-sm ring-1 ring-black/5 flex items-center justify-center p-1.5">
                      <img src={images.logo} alt={`${meta.title} Logo`} className="max-w-full max-h-full object-contain" />
                    </div>
                  )}
                  <span className={`inline-flex items-center gap-2 rounded-full ${tile} px-3 lg:px-4 py-1.5 text-xs lg:text-sm font-medium ${strong}`}>
                    <span className="h-2 w-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                    {meta.category[lang]} · {meta.year}
                  </span>
                </div>
                {/* Phone: the title stands in the stage's head column beside the device, 100vw − 232 px wide (page
                    padding 48, spot 168, gap 16). 40 px from 376 px up; below that it shrinks with the column so the word
                    stays whole down to 320 px (WCAG 1.4.10; "SPRYTE" is 3.55 em wide). */}
                <h1 className={`mt-4 lg:mt-6 text-[length:clamp(1.5rem,calc((100vw_-_232px)/3.6),2.5rem)] lg:text-[5.25rem] font-semibold tracking-tight leading-none ${strong} break-words`}>
                  {title}
                </h1>
                <p className={`mt-2 lg:mt-3 text-[1.0625rem] lg:text-[2rem] font-semibold tracking-tight ${muted}`}>{meta.tagline[lang]}</p>
              </div>,
              <>
                <p className={`lg:mt-8 text-lg lg:text-xl leading-relaxed ${muted}`}>{content.subtitle[lang]}</p>
                {meta.stats.length > 0 && (
                  <div className="mt-5 lg:mt-7 flex flex-wrap gap-2">
                    {meta.stats.map((stat) => (
                      <span key={stat.de} className={`px-3 py-1.5 rounded-full ${tile} text-xs font-medium ${strong}`}>
                        {stat[lang]}
                      </span>
                    ))}
                  </div>
                )}
                {links.prototype && (
                  <a href={links.prototype} target="_blank" rel="noopener noreferrer" className={`mt-5 lg:mt-6 ${primaryButton}`}>
                    <img src={figmaLogoImg} alt="" className="w-4 h-4 object-contain" aria-hidden="true" />
                    {t.projectDetail.tryPrototype}
                    <ArrowUpRight size={16} aria-hidden="true" />
                  </a>
                )}
              </>,
              <div className="-ml-2">
                <BackLink />
              </div>,
            )}

            {/* 2 · Charter: the eyebrow is the section's heading */}
            {hasText.charter &&
              chapter(
                "charter",
                <Eyebrow as="h2">{t.projectDetail.projectCharter}</Eyebrow>,
                <p className={`lg:mt-4 ${statement}`}>{content.charter[lang]}</p>,
              )}

            {/* 3 · Goal */}
            {content.goal &&
              chapter(
                "goal",
                <>
                  <Eyebrow>{t.projectDetail.ourGoal}</Eyebrow>
                  <ChapterTitle>{lang === "de" ? "Worum es ging." : "What it was about."}</ChapterTitle>
                </>,
                <p className={`lg:mt-6 text-lg lg:text-xl leading-relaxed lg:leading-[1.5] ${muted}`}>{content.goal[lang]}</p>,
              )}

            {/* Process: no device */}
            {content.process && (
              <GapSection>
                <Eyebrow className="mb-3">{lang === "de" ? t.projectDetail.prozess : t.projectDetail.process}</Eyebrow>
                <SectionTitle>{lang === "de" ? "Vom Problem zur Lösung." : "From problem to solution."}</SectionTitle>
                <Steps value={content.process[lang]} />
                {images.processFigures && <Figures figures={images.processFigures} />}
              </GapSection>
            )}

            {/* 4 · Result: a list instead of tiles */}
            {content.result &&
              chapter(
                "result",
                <>
                  <Eyebrow>{t.projectDetail.result}</Eyebrow>
                  <ChapterTitle>{lang === "de" ? "Das Ergebnis." : "The result."}</ChapterTitle>
                </>,
                <div className="lg:mt-8">
                  <ResultList value={content.result[lang]} />
                </div>,
              )}

            {/* Highlight: the dark feature card, no device */}
            {content.highlight && (
              <GapSection>
                <div className="rounded-[32px] bg-[#1d1d1f] dark:bg-[#1c1c1e] text-[#f5f5f7] p-8 md:p-14 grid gap-10 md:gap-14 md:grid-cols-2 items-center overflow-hidden">
                  <div>
                    <h2 className="text-sm font-semibold tracking-tight mb-3 text-[var(--accent)]">{lang === "de" ? "Das Highlight" : "The highlight"}</h2>
                    <p className="text-lg md:text-xl leading-relaxed text-[#d2d2d7]">{content.highlight[lang]}</p>
                  </div>
                  {images.highlightFigure ? (
                    <figure>
                      <img src={images.highlightFigure.src} alt={figureAlt(images.highlightFigure.alt, lang)} className="w-full h-auto rounded-[20px]" />
                      <Caption text={images.highlightFigure.caption} />
                    </figure>
                  ) : (
                    images.logo && (
                      <div className="flex justify-center">
                        <div className="w-48 h-48 md:w-64 md:h-64 rounded-[48px] bg-white flex items-center justify-center p-8">
                          <img src={images.logo} alt="" aria-hidden="true" className="max-w-full max-h-full object-contain" />
                        </div>
                      </div>
                    )
                  )}
                </div>
              </GapSection>
            )}

            {/* Testing: no device */}
            {content.testing && (
              <GapSection>
                <Eyebrow className="mb-3">Testing &amp; Accessibility</Eyebrow>
                <SectionTitle>{lang === "de" ? "Geprüft und verbessert." : "Tested and refined."}</SectionTitle>
                <Steps value={content.testing[lang]} icon="check" />
              </GapSection>
            )}

            {/* 5 · Reflection, with the next steps in its column */}
            {content.reflection &&
              chapter(
                "reflection",
                <Eyebrow as="h2">{t.projectDetail.reflection}</Eyebrow>,
                <>
                  <p className={`lg:mt-4 ${statement}`}>{content.reflection[lang]}</p>
                  <div className="mt-8 lg:mt-10 flex flex-wrap items-center gap-3">
                    <Link to={`/projects/${next.meta.id}`} className={primaryButton}>
                      {lang === "de" ? "Nächstes Projekt" : "Next project"}: {next.meta.title}
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <Link to="/projects" className={secondaryButton}>
                      {lang === "de" ? "Alle Projekte" : "All projects"}
                    </Link>
                  </div>
                </>,
              )}

            {/* Without a reflection the next steps close the page on their own */}
            {!content.reflection && (
              <GapSection className="flex flex-col sm:flex-row items-center justify-center gap-3">
                <Link to={`/projects/${next.meta.id}`} className={primaryButton}>
                  {lang === "de" ? "Nächstes Projekt" : "Next project"}: {next.meta.title}
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
                <Link to="/projects" className={secondaryButton}>
                  {lang === "de" ? "Alle Projekte" : "All projects"}
                </Link>
              </GapSection>
            )}
          </div>
        </div>

        {/* The 3D device: one fixed layer, mounted once, loaded after first paint. Until it reports "ready" the
            chapters show their stills. */}
        <StageBoundary onError={onStageError}>
          <Suspense fallback={null}>
            <DeviceStage
              device={meta.device ?? "signage"}
              screens={screens}
              color={meta.color}
              rootRef={rootRef}
              onStatusChange={onStatusChange}
            />
          </Suspense>
        </StageBoundary>
      </ClickSpark>
    </MotionConfig>
  );
}
