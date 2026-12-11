// The chapter-block device page (Migros; Figma "Idea · Project detail pages with 3D devices (Migros)", page component
// 223:9776 / mobile 232:11770, build notes in .work/migros-3d-phone/handoff.md). Chosen by DevicePage when the project
// has `content.chapters`.
//
// Order: intro (device) · charter (device) · Process (gap: 4 steps + "05 Test" from content.testing, the
// value-proposition figure) · reserve (device) · pickup (device) · Store concept (gap) · Film + Highlight (gap,
// id="film": one dark card with the highlight text and the film) · result (device) · Reflection ending (gap: figure,
// lead sentence, the rest, next steps). Device chapters are DeviceChapter (text column + device spot, sides alternating
// starting right, all right under reduced motion); the device itself is one fixed layer (device/DeviceStage), loaded
// lazily so three.js never delays the first paint. All text comes from the project's content; the words of the page
// itself (eyebrows, buttons) from translations.ts.
import { ReactNode, Suspense, lazy, useCallback, useRef, useState } from "react";
import { Link } from "react-router";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import ClickSpark from "../ClickSpark";
import { translations } from "../../translations";
import { useLanguage } from "../../context/LanguageContext";
import { projects } from "../../../content/projects";
import type { ChapterText, DeviceSide, Project, StoryChapter, StoryStep, TitledText } from "../../../content/projects";
import type { DeviceStageStatus } from "../device/DeviceStage";
import { DEVICE_ATTR } from "../device/layout";
import { DeviceChapter } from "./DeviceChapter";
import { StageBoundary } from "./StageBoundary";
import { useEdgeFade } from "./useEdgeFade";
import { VideoBlock } from "./VideoBlock";
import {
  BackLink,
  ChapterTitle,
  Eyebrow,
  Figures,
  GapSection,
  SectionTitle,
  Steps,
  accentText,
  accentVars,
  ease,
  figureAlt,
  muted,
  primaryButton,
  secondaryButton,
  strong,
  tile,
  useDeviceDesktop,
  useIsDark,
} from "./shared";

const DeviceStage = lazy(() => import("../device/DeviceStage").then((module) => ({ default: module.DeviceStage })));

/** The chapters that can show the device, in page order. */
const CHAPTER_ORDER: StoryChapter[] = ["intro", "charter", "reserve", "pickup", "result"];

/** Sections without the device: 96 px above and below from `lg` (Figma 223:9776), as the standard page below. */
const gapPadding = "py-12 lg:py-24";

/**
 * Hyphenation for headings in the narrow phone head column (158 px on a 390 px phone, less at 320 px): only long words
 * ("Umweltbewusst", "Environmentally") break, short ones stay whole. Needs <html lang> (set by LanguageContext).
 */
const hyphenate = "hyphens-auto [hyphenate-limit-chars:10_4_4]";

/** Body text of a device chapter. */
const bodyText = `text-lg leading-[1.6] ${muted}`;

/** The first sentence of a text (the reflection's lead) and the rest. */
function splitLead(text: string): [string, string] {
  const match = /^([\s\S]+?[.!?…])\s+(?=\S)([\s\S]*)$/.exec(text.trim());
  return match ? [match[1], match[2]] : [text.trim(), ""];
}

/** Paragraphs of a text written with blank lines between them. */
const paragraphsOf = (text: string) =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

/* ---------- process tiles ---------- */

const reveal = (i: number) => ({
  initial: { opacity: 0, y: 30 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.6, delay: i * 0.08, ease },
});

/**
 * The process steps as numbered tiles, followed by the test as the next step (tinted in the project colour). In the
 * test tile an entry without a title is its intro line, one without a description a statement on its own.
 */
function ProcessTiles({ steps, testing }: { steps: string | TitledText[]; testing?: string | TitledText[] }) {
  const { lang } = useLanguage();
  const t = translations[lang].projectDetail;
  const intro = Array.isArray(steps) ? steps.filter((s) => !s.title) : [{ title: "", desc: steps }];
  const titled = Array.isArray(steps) ? steps.filter((s) => s.title) : [];
  const count = titled.length + (testing ? 1 : 0);
  const cols = count >= 5 ? "lg:grid-cols-5" : count === 4 ? "lg:grid-cols-4" : count === 3 ? "lg:grid-cols-3" : "";
  const number = (i: number) => (
    <span className={`text-[1.625rem] font-semibold tracking-tight tabular-nums leading-none mb-3 ${accentText}`}>
      {String(i + 1).padStart(2, "0")}
    </span>
  );
  const tileTitle = (text: string) => (
    <h3 className={`text-xl font-semibold tracking-tight leading-[1.2] ${strong} mb-3`}>{text}</h3>
  );
  const tileText = `text-[0.9375rem] leading-[1.45] ${muted}`;
  const testItems = testing === undefined ? [] : Array.isArray(testing) ? testing : [{ title: "", desc: testing }];

  return (
    <>
      {intro.map((s, i) => (
        <p key={i} className={`text-xl md:text-2xl leading-relaxed ${muted} max-w-4xl mb-6`}>
          {s.desc}
        </p>
      ))}
      {count > 0 && (
        <div className={`grid gap-4 md:grid-cols-2 ${cols} ${intro.length ? "mt-10" : ""}`}>
          {titled.map((s, i) => (
            <motion.div key={s.title} {...reveal(i)} className={`${tile} p-6 lg:p-[22px] flex flex-col`}>
              {number(i)}
              {tileTitle(s.title)}
              <p className={tileText}>{s.desc}</p>
            </motion.div>
          ))}
          {testing !== undefined && (
            <motion.div
              {...reveal(titled.length)}
              className="rounded-[28px] border border-[var(--accent)]/35 bg-[var(--accent)]/8 p-6 lg:p-[22px] flex flex-col"
            >
              {number(titled.length)}
              {tileTitle(t.test)}
              <div className="space-y-3">
                {testItems.map((item, i) =>
                  !item.title ? (
                    <p key={i} className={tileText}>
                      {item.desc}
                    </p>
                  ) : !item.desc ? (
                    // A finding without a description: a heading as its siblings (h4 under the tile's h3).
                    <h4 key={i} className={`text-[1.0625rem] font-semibold tracking-tight leading-[1.3] ${strong}`}>
                      {item.title}
                    </h4>
                  ) : (
                    <div key={i}>
                      <h4 className={`text-[1.0625rem] font-semibold tracking-tight leading-[1.3] ${strong}`}>{item.title}</h4>
                      <p className={`mt-2 ${tileText}`}>{item.desc}</p>
                    </div>
                  ),
                )}
              </div>
            </motion.div>
          )}
        </div>
      )}
    </>
  );
}

/** The store concept as numbered tiles (Figma 223:9857): 32 px padding, number 30 px, title 24 px, text 15 px. */
function ConceptTiles({ items }: { items: string | TitledText[] }) {
  if (!Array.isArray(items)) return <Steps value={items} />;
  const intro = items.filter((s) => !s.title);
  const titled = items.filter((s) => s.title);
  const cols = titled.length >= 4 ? "lg:grid-cols-4" : titled.length === 3 ? "lg:grid-cols-3" : "";
  return (
    <>
      {intro.map((s, i) => (
        <p key={i} className={`text-xl md:text-2xl leading-relaxed ${muted} max-w-4xl mb-6`}>
          {s.desc}
        </p>
      ))}
      <div className={`grid gap-4 md:gap-6 md:grid-cols-2 ${cols} ${intro.length ? "mt-10" : ""}`}>
        {titled.map((s, i) => (
          <motion.div key={s.title} {...reveal(i)} className={`${tile} p-7 md:p-8 flex flex-col`}>
            <span className={`text-[1.875rem] font-semibold tracking-tight tabular-nums leading-[1.2] mb-3 ${accentText}`}>
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className={`text-2xl font-semibold tracking-tight leading-[1.2] ${strong} mb-3`}>{s.title}</h3>
            <p className={`text-base lg:text-[0.9375rem] leading-[1.6] ${muted}`}>{s.desc}</p>
          </motion.div>
        ))}
      </div>
    </>
  );
}

/* ---------- page ---------- */

export function DeviceStoryPage({ project }: { project: Project }) {
  const { lang } = useLanguage();
  const t = translations[lang].projectDetail;
  const { meta, content, images, links } = project;
  const screens = images.screens ?? [];
  const story: StoryStep[] = content.story ?? [];
  const chapters = content.chapters ?? {};
  const headings = content.headings ?? {};
  const video = content.video;
  const title = content.title[lang];

  const reduceMotion = useReducedMotion() ?? false;
  const desktop = useDeviceDesktop();
  const [status, setStatus] = useState<DeviceStageStatus>("loading");
  const onStatusChange = useCallback((next: DeviceStageStatus) => setStatus(next), []);
  const onStageError = useCallback(() => setStatus("failed"), []);
  const rootRef = useRef<HTMLDivElement>(null);
  const isDark = useIsDark();

  const edgeFade = desktop && !reduceMotion;
  useEdgeFade(rootRef, edgeFade, `${lang}-${desktop}`);

  const hasText: Record<StoryChapter, boolean> = {
    intro: true,
    charter: !!content.charter[lang] || !!chapters.charter,
    reserve: !!chapters.reserve,
    pickup: !!chapters.pickup,
    result: !!chapters.result,
    goal: false,
    reflection: false,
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

  /** A chapter with the device, or – if the story leaves it out – a plain section. */
  const chapter = (name: StoryChapter, head: ReactNode, body: ReactNode, before?: ReactNode) => {
    const step = deviceSteps.find((s) => s.chapter === name);
    if (!step) {
      return (
        <section
          {...{ [DEVICE_ATTR.gap]: "" }}
          className={`py-12 lg:py-16 max-w-[520px] ${name === "intro" ? "pt-[4.25rem] lg:pt-[10.5rem]" : ""}`}
        >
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
        device={meta.device ?? "iphone-orange"}
        side={sideOf(name)}
        screenIndex={step.screen}
        screen={screens[step.screen]}
        screenCount={screens.length}
        desktop={desktop}
        ready={status === "ready"}
        edgeFade={edgeFade}
        phoneDots="head"
        // D01: the back link at y 165, the intro block (pill … buttons) from y 285 of a 900 px window.
        desktopPadding={name === "intro" ? "pt-[157px] pb-[191px]" : undefined}
        before={before}
        head={head}
        body={body}
      />
    );
  };

  /** Eyebrow and (optional) heading of a chapter; without a heading the eyebrow is the chapter's h2. */
  const chapterHead = (text: ChapterText) =>
    text.title ? (
      <>
        <Eyebrow>{text.eyebrow[lang]}</Eyebrow>
        <ChapterTitle size="large" className={hyphenate}>
          {text.title[lang]}
        </ChapterTitle>
      </>
    ) : (
      <Eyebrow as="h2">{text.eyebrow[lang]}</Eyebrow>
    );
  const chapterBody = (paragraphs: string[], className = "lg:mt-5") => (
    <div className={`space-y-4 ${className}`}>
      {paragraphs.map((p, i) => (
        <p key={i} className={bodyText}>
          {p}
        </p>
      ))}
    </div>
  );

  // "Watch the film": to the film section, without starting it. The focus follows to the section (as a skip link),
  // so Tab continues at the film's play button.
  const goToFilm = () => {
    const film = document.getElementById("film");
    if (!film) return;
    film.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    film.focus({ preventScroll: true });
  };

  const prototypeLink = (className: string) =>
    links.prototype && (
      <a href={links.prototype} target="_blank" rel="noopener noreferrer" className={className}>
        {t.viewPrototype}
        <ArrowUpRight size={16} aria-hidden="true" />
        <span className="sr-only"> ({t.opensInNewTab})</span>
      </a>
    );

  const index = projects.findIndex((p) => p.meta.id === meta.id);
  const next = projects[(index + 1) % projects.length];

  const charterText = chapters.charter;
  const processSteps = content.process?.[lang];
  const testing = content.testing?.[lang];
  const concept = content.concept?.[lang];
  const highlight = content.highlight?.[lang];
  const reflection = content.reflection?.[lang];
  const reflectionFigure = images.reflectionFigure;
  const [lead, leadRest] = reflection ? splitLead(reflection) : ["", ""];
  const reflectionRest = paragraphsOf(leadRest);

  const highlightText = highlight && (
    <div>
      <h3 className="text-sm font-semibold tracking-tight text-[var(--accent)]">{t.highlight}</h3>
      <p className="mt-3 text-[0.9375rem] lg:text-[1.0625rem] leading-[1.55] text-[#d2d2d7]">{highlight}</p>
    </div>
  );
  /** The dark highlight card: #1D1D1F in both themes, with a 1 px white 12 % edge against the dark page. */
  const darkCard = "bg-[#1d1d1f] border border-white/12";

  return (
    // The sections between the chapters and their tiles slide in; under reduced motion they do not move (WCAG 2.3.3).
    <MotionConfig reducedMotion="user">
      <ClickSpark sparkColor={isDark ? "#ffffff" : "#000000"} sparkSize={19} sparkRadius={40} sparkCount={13} duration={400} disableOnMobile>
        {/* No glow at the top of the page: the 3D layer draws the glow behind the device. Phones: the page starts
            clear of the logo row; desktop: the intro chapter starts at the window top and places its own text. */}
        <div className="relative w-full min-h-screen pt-[4.25rem] lg:pt-0 pb-24" style={accentVars(meta.color)}>
          <div ref={rootRef} {...{ [DEVICE_ATTR.root]: "" }} className="relative max-w-6xl mx-auto px-6 md:px-12">
            {/* 1 · Intro */}
            {chapter(
              "intro",
              <div>
                {/* Fits the 158 px head column of a 390 px phone on one line ("Collaboration · 2026"); wraps below. */}
                <span className={`inline-flex items-center gap-1.5 lg:gap-2 rounded-full ${tile} px-2.5 lg:px-4 py-1.5 text-xs lg:text-sm font-medium ${strong}`}>
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                  {meta.category[lang]} · {meta.year}
                </span>
                {/* Phone: the title stands in the stage's head column beside the device (as SPRYTE's); a hyphenated
                    title wraps after its hyphen ("Retter-/Pakete"). */}
                <h1 className={`mt-4 lg:mt-6 text-[length:clamp(1.5rem,calc((100vw_-_232px)/3.6),2.5rem)] lg:text-[5.25rem] font-semibold tracking-tight leading-none ${strong} break-words`}>
                  {title}
                </h1>
                <p className={`mt-2 lg:mt-0 text-[1.0625rem] lg:text-[2rem] lg:leading-[1.2] font-semibold tracking-tight ${muted} break-words ${hyphenate}`}>
                  {meta.tagline[lang]}
                </p>
              </div>,
              <>
                <p className={`lg:mt-5 text-lg lg:text-xl leading-relaxed lg:leading-normal ${muted}`}>{content.subtitle[lang]}</p>
                {meta.stats.length > 0 && (
                  <div className="mt-5 lg:mt-7 flex flex-wrap gap-2">
                    {meta.stats.map((stat) => (
                      <span key={stat.de} className={`px-3 py-1.5 rounded-full ${tile} text-xs font-medium ${strong}`}>
                        {stat[lang]}
                      </span>
                    ))}
                  </div>
                )}
                {(video || links.prototype) && (
                  <div className="mt-6 lg:mt-5 flex flex-wrap items-center gap-3">
                    {video && (
                      <button type="button" onClick={goToFilm} className={`cursor-pointer ${primaryButton}`}>
                        <Play size={14} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                        {t.watchFilm} · {video.durationLabel}
                      </button>
                    )}
                    {prototypeLink(secondaryButton)}
                  </div>
                )}
              </>,
              <div className="-ml-2">
                <BackLink />
              </div>,
            )}

            {/* 2 · Charter: the eyebrow is the chapter's heading; the charter is the lead statement */}
            {hasText.charter &&
              chapter(
                "charter",
                <Eyebrow as="h2">{charterText?.eyebrow[lang] ?? t.projectCharter}</Eyebrow>,
                <div className="lg:mt-4">
                  {content.charter[lang] && (
                    <p className={`text-xl lg:text-2xl leading-[1.4] tracking-tight ${strong}`}>{content.charter[lang]}</p>
                  )}
                  {charterText && chapterBody(charterText.body[lang], "mt-5")}
                </div>,
              )}

            {/* Process: no device; four steps and the test as step 05, then the value-proposition figure */}
            {(processSteps !== undefined || testing !== undefined) && (
              <GapSection padding={gapPadding}>
                <Eyebrow className="mb-3" as={headings.process ? "p" : "h2"}>
                  {t.process}
                </Eyebrow>
                {headings.process && <SectionTitle size="large">{headings.process[lang]}</SectionTitle>}
                <ProcessTiles steps={processSteps ?? []} testing={testing} />
                {images.processFigures && <Figures figures={images.processFigures} />}
              </GapSection>
            )}

            {/* 3 · Reserve */}
            {chapters.reserve && chapter("reserve", chapterHead(chapters.reserve), chapterBody(chapters.reserve.body[lang]))}

            {/* 4 · Pick-up */}
            {chapters.pickup && chapter("pickup", chapterHead(chapters.pickup), chapterBody(chapters.pickup.body[lang]))}

            {/* Store concept: no device */}
            {concept && (
              <GapSection padding={gapPadding}>
                <Eyebrow className="mb-3" as={headings.concept ? "p" : "h2"}>
                  {t.storeConcept}
                </Eyebrow>
                {headings.concept && <SectionTitle size="large">{headings.concept[lang]}</SectionTitle>}
                <ConceptTiles items={concept} />
              </GapSection>
            )}

            {/* Film + Highlight: one section, the jump target of "Watch the film". Desktop: one dark card with the
                text left and the film right; phone: the film on the page, then the card with the text. */}
            {(video || highlight) && (
              <GapSection
                id="film"
                tabIndex={-1}
                padding={gapPadding}
                className="focus:outline-none scroll-mt-[var(--top-fade-anchor-offset-mobile)] lg:scroll-mt-[var(--top-fade-anchor-offset)]"
              >
                <Eyebrow className="mb-3" as={headings.film ? "p" : "h2"}>
                  {t.film}
                </Eyebrow>
                {headings.film && <SectionTitle size="large">{headings.film[lang]}</SectionTitle>}
                {desktop && video && highlight ? (
                  <div className={`rounded-[32px] p-12 grid grid-cols-[minmax(300px,1fr)_minmax(0,560px)] gap-12 items-center ${darkCard}`}>
                    {highlightText}
                    <VideoBlock video={video} variant="card" />
                  </div>
                ) : (
                  <>
                    {video && <VideoBlock video={video} />}
                    {highlightText && (
                      <div className={`rounded-3xl lg:rounded-[32px] p-6 lg:p-12 ${video ? "mt-8" : ""} ${darkCard}`}>{highlightText}</div>
                    )}
                  </>
                )}
              </GapSection>
            )}

            {/* 5 · Result */}
            {chapters.result && chapter("result", chapterHead(chapters.result), chapterBody(chapters.result.body[lang]))}

            {/* Reflection ending: the figure, the reflection (first sentence as the lead) and the next steps */}
            <GapSection padding={gapPadding}>
              <div
                className={`grid gap-6 lg:items-center ${
                  reflectionFigure ? "lg:grid-cols-[minmax(0,432px)_minmax(0,520px)] lg:justify-between lg:gap-12" : ""
                }`}
              >
                {reflectionFigure && (
                  <figure>
                    <img
                      src={reflectionFigure.src}
                      alt={figureAlt(reflectionFigure.alt, lang)}
                      width={864}
                      height={1080}
                      loading="lazy"
                      decoding="async"
                      className="w-full aspect-[342/260] lg:aspect-[4/5] object-cover object-[50%_30%] rounded-[18px] lg:rounded-[28px]"
                    />
                    {reflectionFigure.caption && (
                      <figcaption className={`mt-3 lg:mt-4 text-[0.8125rem] ${muted}`}>{reflectionFigure.caption[lang]}</figcaption>
                    )}
                  </figure>
                )}
                <div className={reflectionFigure ? "" : "max-w-[520px]"}>
                  {reflection && (
                    <>
                      <Eyebrow as="h2">{t.reflection}</Eyebrow>
                      <p className={`mt-4 lg:mt-6 text-[1.375rem] lg:text-[2rem] font-semibold tracking-tight leading-[1.25] lg:leading-[1.2] ${strong}`}>
                        {lead}
                      </p>
                      {reflectionRest.length > 0 && (
                        <div className="mt-4 lg:mt-6 space-y-4 lg:space-y-5">
                          {reflectionRest.map((p, i) => (
                            <p key={i} className={`text-base lg:text-lg leading-[1.6] ${muted}`}>
                              {p}
                            </p>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  <div className={`${reflection ? "mt-8" : ""} flex flex-wrap items-center gap-3`}>
                    {prototypeLink(secondaryButton)}
                    <Link to={`/projects/${next.meta.id}`} className={primaryButton}>
                      {t.nextProject}
                      <span className="sr-only">: {next.meta.title}</span>
                      <ArrowRight size={16} aria-hidden="true" />
                    </Link>
                    <Link to="/projects" className={secondaryButton}>
                      {t.allProjects}
                    </Link>
                  </div>
                </div>
              </div>
            </GapSection>
          </div>
        </div>

        {/* The 3D device: one fixed layer, mounted once, loaded after first paint. Until it reports "ready" the
            chapters show their stills. */}
        <StageBoundary onError={onStageError}>
          <Suspense fallback={null}>
            <DeviceStage
              device={meta.device ?? "iphone-orange"}
              crossing={meta.crossing ?? "turn-front"}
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
