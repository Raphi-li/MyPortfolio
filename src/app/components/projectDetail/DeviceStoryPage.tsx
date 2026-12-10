// The chapter-block device page (Migros; Figma "Idea · Project detail pages with 3D devices (Migros)", page component
// 223:9776 / mobile 232:11770, build notes in .work/migros-3d-phone/handoff.md; SCRJ Lakers, page component 283:14548 /
// mobile 283:14939, .work/lakers/handoff.md). Chosen by DevicePage when the project has `content.chapters`.
//
// Order: intro (device) · charter (device) · Process (gap: 4 steps + "05 Test" from content.testing, the
// value-proposition figure, the process stages or the before/after comparison) · reserve, commentator or after
// (device) · pickup, tuning or handout (device) · (Store) concept (gap) · Film + Highlight (gap, id="film": one dark
// card with the highlight text and the film) · result (device) · Awards (gap, only with `content.showAwards`) ·
// Reflection ending (gap: figure, lead sentence, the rest, next steps – or text only in a centred column when there is
// no figure – and the credits). Beratungsassistenz – SGKB (.work/sgkb/handoff.md) adds, each only where the project
// has the data: a detail crop at the end of a chapter's text (`images.crops`), the before/after comparison
// (`images.comparison`) and the mascot (`images.mascot`). Device chapters are DeviceChapter (text column + device spot, sides alternating
// starting right, all right under reduced motion); the device itself is one fixed layer (device/DeviceStage), loaded
// lazily so three.js never delays the first paint. All text comes from the project's content; the words of the page
// itself (eyebrows, buttons) from translations.ts.
import { CSSProperties, ReactNode, Suspense, lazy, useCallback, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { MotionConfig, motion, useReducedMotion } from "motion/react";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import ClickSpark from "../ClickSpark";
import { translations } from "../../translations";
import { useLanguage } from "../../context/LanguageContext";
import { projects } from "../../../content/projects";
import type { ChapterText, DeviceSide, Project, StoryChapter, StoryStep, TitledText } from "../../../content/projects";
import type { StageFigure } from "../../../content/projects/types";
import { ComparisonPanel } from "./ComparisonFigure";
import { DetailCrop } from "./DetailCrop";
import { MASCOT_HEAD_ROOM_PX, MascotInTile, MascotOnHeading, MascotOnRow, mascotClearance } from "./Mascot";
import type { MascotData } from "./Mascot";
import type { DeviceStageStatus } from "../device/DeviceStage";
import { DEVICE_ATTR } from "../device/layout";
import { AwardsBlock } from "./AwardsBlock";
import { DeviceChapter } from "./DeviceChapter";
import { FitTitle, HeadTitleProbe, TITLE_OVERFLOW_PX, titleLines } from "./FitTitle";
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

/**
 * The chapters that can show the device, in page order. Slots 3 and 4 hold Migros' reserve / pickup, SCRJ Lakers'
 * commentator / tuning or Beratungsassistenz – SGKB's after / handout – whichever the project's `content.chapters` has
 * (Migros' names first, then SGKB's; SCRJ Lakers' as before when neither is there).
 */
const slotChapters = (chapters: Partial<Record<StoryChapter, ChapterText>>): StoryChapter[] => [
  "intro",
  "charter",
  chapters.reserve ? "reserve" : chapters.after ? "after" : "commentator",
  chapters.pickup ? "pickup" : chapters.handout ? "handout" : "tuning",
  "result",
];

/* ---------- the project colour as text ---------- */

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const luminance = (hex: string) => {
  const [r, g, b] = channels(hex).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
/** WCAG contrast ratio of two hex colours. */
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};
const hex = (rgb: number[]) => `#${rgb.map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("")}`;
/** The colour's hue at full saturation and lightness `l` (0–1). */
const hueAt = (color: string, l: number) => {
  const [r, g, b] = channels(color);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const h = d === 0 ? 0 : max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  const c = 1 - Math.abs(2 * l - 1);
  const x = c * (1 - Math.abs((h % 2 + 2) % 2 - 1));
  const m = l - c / 2;
  const sector = Math.floor(((h % 6) + 6) % 6);
  const [r1, g1, b1] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][sector];
  return hex([r1 + m, g1 + m, b1 + m]);
};

/** The lightest tile the numbers stand on (light theme) and the dark tile / highlight card (#1D1D1F, both themes). */
const LIGHT_TILE = "#f5f5f7";
const DARK_TILE = "#1d1d1f";

/**
 * Text in the project colour, per surface, at WCAG AA (4.5:1): `--accent-text` on light tiles = the colour itself where
 * it reaches 4.5:1 (SCRJ Lakers' #C8102E, 5.4:1), otherwise its dark ink (Migros' orange; SGKB's #008751, 4.21:1 on
 * the tiles → #005F39, 7.2:1); `--accent-text-dark` on the dark tiles and the highlight card = the colour itself where
 * it reaches 4.5:1 (Migros' orange, 5.8:1), otherwise its hue at full saturation, lightened to 5.5:1 – a margin above
 * AA; for SCRJ Lakers' #C8102E that is #FF5C76, the light red of the design (#FF5C73, 5.6:1, handoff §6/§10). A hue that
 * is already far above 5.5:1 at mid lightness (greens: #00FF99, 12.6:1) is darkened instead, to the darkest shade that
 * still reaches 5.5:1 (SGKB: #00AD68, 5.75:1; the notes' #05A866 has 5.45:1).
 * `--accent-fill`: a fill with white text on it (SGKB's "After" pill) – the colour where white reaches 4.5:1 on it
 * (#008751: 4.58:1), otherwise its dark ink.
 */
const accentTextVars = (color: string) => {
  let onDark = color;
  if (contrast(color, DARK_TILE) < 4.5) {
    if (contrast(hueAt(color, 0.5), DARK_TILE) >= 5.5) {
      let l = 0.5;
      while (l > 0.1 && contrast(hueAt(color, l - 0.01), DARK_TILE) >= 5.5) l -= 0.01;
      onDark = hueAt(color, l);
    } else {
      for (let l = 0.5; contrast(onDark, DARK_TILE) < 5.5 && l <= 0.95; l += 0.01) onDark = hueAt(color, l);
    }
  }
  return {
    "--accent-text": contrast(color, LIGHT_TILE) >= 4.5 ? color : "var(--accent-ink)",
    "--accent-text-dark": onDark,
    "--accent-fill": contrast("#ffffff", color) >= 4.5 ? color : "var(--accent-ink)",
  } as CSSProperties;
};
/** Numbers on the tiles: in the project colour at AA in both themes (accentTextVars). */
const tileAccentText = "text-[var(--accent-text)] dark:text-[var(--accent-text-dark)]";

/** Classes of the h1 in the phone stage's head column (beside the device): 24–40 px with the window width. */
const phoneHeadTitleSize = "text-[length:clamp(1.5rem,calc((100vw_-_232px)/3.6),2.5rem)]";

/** Sections without the device: 96 px above and below from `lg` (Figma 223:9776), as the standard page below. */
const gapPadding = "py-12 lg:py-24";

/**
 * Hyphenation for headings in the narrow phone head column (158 px on a 390 px phone, less at 320 px): only long words
 * ("Umweltbewusst", "Environmentally") break, short ones stay whole. Needs <html lang> (set by LanguageContext).
 */
const hyphenate = "hyphens-auto [hyphenate-limit-chars:10_4_4]";

/**
 * Phone: tells whether the category pill fits the stage's head column on at most two lines (D02 at 320 px: "Digital
 * Design · 2026" needs three in the 94 px column). An invisible, unread copy of the pill inside the head column (which
 * must be `relative`), as HeadTitleProbe; measured before paint, again on resize and once the fonts have loaded.
 */
function HeadPillProbe({ className, text, onFit }: { className: string; text: string; onFit: (fits: boolean) => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    const probe = ref.current;
    const column = probe?.parentElement;
    if (!probe || !column) return;
    const run = () => {
      const style = getComputedStyle(probe);
      const textHeight = probe.getBoundingClientRect().height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      onFit(textHeight / parseFloat(style.lineHeight) < 2.5);
    };
    run();
    let cancelled = false;
    document.fonts?.ready.then(() => !cancelled && run());
    const observer = new ResizeObserver(run);
    observer.observe(column);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [text, onFit]);
  return (
    <span ref={ref} aria-hidden="true" className={`${className} pointer-events-none invisible absolute left-0 top-0 max-w-full`}>
      <span className="h-2 w-2 shrink-0 rounded-full" />
      {text}
    </span>
  );
}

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
function ProcessTiles({
  steps,
  testing,
  testTitle,
  wideTest = false,
}: {
  steps: string | TitledText[];
  testing?: string | TitledText[];
  /** The test tile's title (content.eyebrows.test; default translations "Test"). */
  testTitle?: string;
  /** Four steps and the test: the test tile 272 and the steps 180 px wide in a 1056 px row (content.wideTestTile). */
  wideTest?: boolean;
}) {
  const { lang } = useLanguage();
  const t = translations[lang].projectDetail;
  const intro = Array.isArray(steps) ? steps.filter((s) => !s.title) : [{ title: "", desc: steps }];
  const titled = Array.isArray(steps) ? steps.filter((s) => s.title) : [];
  const count = titled.length + (testing ? 1 : 0);
  const cols =
    wideTest && titled.length === 4 && testing !== undefined
      ? // 272 : 180 (Figma 283:14615): the steps share what the test leaves, in proportion at every width.
        "lg:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.5111fr)]"
      : count >= 5
        ? "lg:grid-cols-5"
        : count === 4
          ? "lg:grid-cols-4"
          : count === 3
            ? "lg:grid-cols-3"
            : "";
  const number = (i: number) => (
    <span className={`text-[1.625rem] font-semibold tracking-tight tabular-nums leading-none mb-3 ${tileAccentText}`}>
      {String(i + 1).padStart(2, "0")}
    </span>
  );
  // In the wide-test row the steps are 136 px inside at 1440 px (113 px at 1024 px): a long word in a title breaks
  // with a hyphen ("Entschei-/dungsbaum"), and as a last resort anywhere.
  const tileTitle = (text: string) => (
    <h3 className={`text-xl font-semibold tracking-tight leading-[1.2] ${strong} mb-3${wideTest ? ` ${hyphenate} break-words` : ""}`}>
      {text}
    </h3>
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
              {tileTitle(testTitle ?? t.test)}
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

/**
 * The stages of the design side by side in one tinted panel, after the process tiles (D05, Figma 283:14623): desktop
 * three pictures 440 px high, 48 px apart and centred, a two-line label under each (title, detail), the caption under
 * them. Phones and tablets: three equal columns that fit the panel, the pictures scaled into one box of the
 * phone-screen aspect.
 */
function ProcessStages({ stages, caption }: { stages: StageFigure[]; caption?: string }) {
  const { lang } = useLanguage();
  return (
    <figure className="mt-10 rounded-[24px] bg-[#f5f5f7] dark:bg-[#1d1d1f] px-4 pt-5 pb-5 md:px-10 md:pt-10 md:pb-8">
      <ul className="grid grid-cols-3 gap-3 md:gap-6 lg:flex lg:justify-center lg:gap-12">
        {stages.map((stage) => (
          <li key={stage.src} className="flex min-w-0 flex-col items-center text-center">
            <img
              loading="lazy"
              decoding="async"
              src={stage.src}
              alt={stage.alt[lang]}
              width={stage.width}
              height={stage.height}
              // Phones / tablets: one box for all three (the phone screens' 0.46 : 1), so their labels line up.
              // D05: the screenshots' corners rounded (20 px at 440 px high, scaling with the picture) with a faint
              // edge against the panel; the drop shadow follows the picture's alpha, so the hand-drawn wireframe
              // (its own bezel, transparent corners) gets no box around it.
              className="block aspect-[0.46] w-full object-contain rounded-[9.75%/4.5%] [filter:drop-shadow(0_0_1px_rgba(0,0,0,0.14))] lg:aspect-auto lg:h-[440px] lg:w-auto"
            />
            {/* Phones: three columns 72 px wide at 320 px – long words break with a hyphen ("Handge-/zeichnet"). */}
            <p className={`mt-2 md:mt-4 w-full text-xs md:text-[0.9375rem] font-semibold leading-[1.4] ${strong} ${hyphenate} break-words`}>
              {stage.title[lang]}
            </p>
            <p className={`w-full text-[0.6875rem] md:text-[0.8125rem] leading-[1.45] ${muted} ${hyphenate} break-words`}>{stage.detail[lang]}</p>
          </li>
        ))}
      </ul>
      {caption && <figcaption className={`mt-4 text-[0.8125rem] md:text-[0.9375rem] leading-[1.5] ${muted}`}>{caption}</figcaption>}
    </figure>
  );
}

/**
 * The store concept as numbered tiles (Figma 223:9857): 32 px padding, number 30 px, title 24 px, text 15 px.
 * `mascot`: the project's mascot stands on the row above the last tile (desktop) or sits in that tile (phones,
 * tablets) – Mascot.tsx.
 */
function ConceptTiles({ items, mascot, desktop }: { items: string | TitledText[]; mascot?: MascotData; desktop: boolean }) {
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
      <div className={`grid gap-4 md:gap-6 md:grid-cols-2 ${cols} ${intro.length ? "mt-10" : ""} ${mascot && desktop ? "relative" : ""}`}>
        {mascot && desktop && <MascotOnRow mascot={mascot} />}
        {titled.map((s, i) => (
          <motion.div key={s.title} {...reveal(i)} className={`${tile} p-7 md:p-8 flex flex-col`}>
            <span className={`text-[1.875rem] font-semibold tracking-tight tabular-nums leading-[1.2] mb-3 ${tileAccentText}`}>
              {String(i + 1).padStart(2, "0")}
            </span>
            <h3 className={`text-2xl font-semibold tracking-tight leading-[1.2] ${strong} mb-3`}>{s.title}</h3>
            <p className={`text-base lg:text-[0.9375rem] leading-[1.6] ${muted}`}>{s.desc}</p>
            {mascot && !desktop && i === titled.length - 1 && <MascotInTile mascot={mascot} />}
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
  const eyebrows = content.eyebrows ?? {};
  const video = content.video;
  const title = content.title[lang];
  // A two-part title ("AI Commentator – SCRJ Lakers") is fitted to the room before the device (FitTitle); a one-part
  // title keeps the fixed h1 (Migros).
  const fitTitle = titleLines(title).length > 1;
  // Phone: does the title fit the stage's head column beside the device? Measured (HeadTitleProbe); if not, the h1
  // stands full width under the stage (M1).

  const reduceMotion = useReducedMotion() ?? false;
  const desktop = useDeviceDesktop();
  const [status, setStatus] = useState<DeviceStageStatus>("loading");
  const onStatusChange = useCallback((next: DeviceStageStatus) => setStatus(next), []);
  const onStageError = useCallback(() => setStatus("failed"), []);
  const rootRef = useRef<HTMLDivElement>(null);
  const isDark = useIsDark();
  const [titleInHead, setTitleInHead] = useState(true);
  const onTitleFit = useCallback((fits: boolean) => setTitleInHead(fits), []);
  const titleBelowStage = !desktop && !titleInHead;
  // Phone, title under the stage: the tagline follows the h1 there (reading order: pill, picture, h1, tagline). The
  // pill stays in the head column unless it would need three lines there (320 px); then it stands above the h1.
  const [pillFitsHead, setPillFitsHead] = useState(true);
  const onPillFit = useCallback((fits: boolean) => setPillFitsHead(fits), []);
  const pillInHead = !titleBelowStage || pillFitsHead;

  const edgeFade = desktop && !reduceMotion;
  useEdgeFade(rootRef, edgeFade, `${lang}-${desktop}`);

  const hasText: Record<StoryChapter, boolean> = {
    intro: true,
    charter: !!content.charter[lang] || !!chapters.charter,
    reserve: !!chapters.reserve,
    pickup: !!chapters.pickup,
    commentator: !!chapters.commentator,
    tuning: !!chapters.tuning,
    after: !!chapters.after,
    handout: !!chapters.handout,
    result: !!chapters.result,
    // SPRYTE's chapters: not on this page.
    goal: false,
    reflection: false,
  };
  // The device chapters on this page, in page order; sides alternate starting right (all right under reduced motion).
  const chapterOrder = slotChapters(chapters);
  const deviceSteps = chapterOrder.flatMap((chapter) => {
    const step = story.find((s) => s.chapter === chapter);
    return step && hasText[chapter] && screens[step.screen] ? [step] : [];
  });
  const sideOf = (chapter: StoryChapter): DeviceSide => {
    const i = deviceSteps.findIndex((s) => s.chapter === chapter);
    return reduceMotion || i % 2 === 0 ? "right" : "left";
  };

  /** The intro has a button row (the film, the prototype). */
  const introButtons = !!(video || links.prototype);

  /** A chapter with the device, or – if the story leaves it out – a plain section. */
  const chapter = (name: StoryChapter, head: ReactNode, body: ReactNode, before?: ReactNode, headRoomPx?: number) => {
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
        // D01: the back link at y 165, the intro block (pill … buttons) from y 285 of a 900 px window. Without a button
        // row (SGKB D01: pill at y 233, chips end at 665) the block is centred on the device box, not 22 px under it.
        desktopPadding={name === "intro" ? (introButtons ? "pt-[157px] pb-[191px]" : "pt-[157px] pb-[235px]") : undefined}
        headOverflowPx={name === "intro" && fitTitle ? TITLE_OVERFLOW_PX : undefined}
        headRoomPx={headRoomPx}
        before={before}
        head={head}
        body={body}
      />
    );
  };

  // Phone: an eyebrow in the narrow head column breaks a long word with a hyphen ("Feineinstellung" under the
  // WCAG 1.4.12 text spacing at 320 px) instead of reaching past the window.
  const headEyebrow = desktop ? undefined : hyphenate;
  /**
   * Eyebrow and (optional) heading of a chapter; without a heading the eyebrow is the chapter's h2. `mascot` (desktop):
   * the mascot stands on the heading at the right end of the eyebrow row, which keeps clear of it.
   */
  const chapterHead = (text: ChapterText, mascot?: MascotData) =>
    text.title && mascot && desktop ? (
      <>
        <Eyebrow className={headEyebrow} style={mascotClearance(mascot)}>
          {text.eyebrow[lang]}
        </Eyebrow>
        {/* The h2's top margin collapses through this wrapper: its top edge is the heading's line box. */}
        <div className="relative">
          <MascotOnHeading mascot={mascot} />
          <ChapterTitle size="large" className={hyphenate}>
            {text.title[lang]}
          </ChapterTitle>
        </div>
      </>
    ) : text.title ? (
      <>
        <Eyebrow className={headEyebrow}>{text.eyebrow[lang]}</Eyebrow>
        <ChapterTitle size="large" className={hyphenate}>
          {text.title[lang]}
        </ChapterTitle>
      </>
    ) : (
      <Eyebrow as="h2" className={headEyebrow}>
        {text.eyebrow[lang]}
      </Eyebrow>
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
  /** The detail crop at the end of a chapter's text, where the project has one for it. */
  const cropOf = (name: StoryChapter) => {
    const crop = images.crops?.[name];
    return crop ? <DetailCrop crop={crop} /> : null;
  };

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
  const [, , slot3, slot4] = chapterOrder;
  const slot3Text = chapters[slot3];
  const slot4Text = chapters[slot4];
  const processStages = images.processStages;
  const awards = content.showAwards ? project.awards : [];
  const comparison = images.comparison;
  const mascot = images.mascot;
  const credits = content.credits ?? [];
  const processSteps = content.process?.[lang];
  const testing = content.testing?.[lang];
  const concept = content.concept?.[lang];
  const highlight = content.highlight?.[lang];
  const reflection = content.reflection?.[lang];
  const reflectionFigure = images.reflectionFigure;
  const [lead, leadRest] = reflection ? splitLead(reflection) : ["", ""];
  const reflectionRest = paragraphsOf(leadRest);

  /** The ending's next steps: the prototype, the next project, all projects. */
  const endButtons = (
    <>
      {prototypeLink(secondaryButton)}
      <Link to={`/projects/${next.meta.id}`} className={primaryButton}>
        {t.nextProject}
        <span className="sr-only">: {next.meta.title}</span>
        <ArrowRight size={16} aria-hidden="true" />
      </Link>
      <Link to="/projects" className={secondaryButton}>
        {t.allProjects}
      </Link>
    </>
  );
  /**
   * Credits under the ending's buttons (e.g. the CC BY credit of a 3D model): small, muted, a link each. The link is
   * an inline block with 4 px above and below, so its target is at least 24 px tall (WCAG 2.5.8) while the line looks
   * the same; `min-h-6` replaces the 44 px minimum the base styles give every link (theme.css), which an inline block
   * would otherwise take on. The arrow marks the new tab, as on the other external links.
   */
  const creditLines = credits.length > 0 && (
    <div className="mt-7 space-y-1">
      {credits.map((credit) => (
        <p key={credit.text.en} className={`text-[0.8125rem] leading-[1.5] ${muted}`}>
          {credit.href ? (
            <a
              href={credit.href}
              target="_blank"
              rel="noopener noreferrer"
              className={`${muted} inline-block min-h-6 py-1 underline underline-offset-2 decoration-current/40 hover:decoration-current hover:text-[#1d1d1f] dark:hover:text-[#f5f5f7] rounded-sm focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0066cc] focus-visible:ring-offset-2`}
            >
              {credit.text[lang]}
              <ArrowUpRight size={13} aria-hidden="true" className="ml-0.5 inline-block align-[-0.125em]" />
              <span className="sr-only"> ({t.opensInNewTab})</span>
            </a>
          ) : (
            credit.text[lang]
          )}
        </p>
      ))}
    </div>
  );

  const highlightText = highlight && (
    <div>
      <h3 className="text-sm font-semibold tracking-tight text-[var(--accent-text-dark)]">{t.highlight}</h3>
      <p className="mt-3 text-[0.9375rem] lg:text-[1.0625rem] leading-[1.55] text-[#d2d2d7]">{highlight}</p>
    </div>
  );
  /** The dark highlight card: #1D1D1F in both themes, with a 1 px white 12 % edge against the dark page. */
  const darkCard = "bg-[#1d1d1f] border border-white/12";

  /** Category · year. Fits the 158 px head column of a 390 px phone on one line ("Collaboration · 2026"); wraps below. */
  const pillClass = `inline-flex items-center gap-1.5 lg:gap-2 rounded-full ${tile} px-2.5 lg:px-4 py-1.5 text-xs lg:text-sm font-medium ${strong}`;
  const pillText = `${meta.category[lang]} · ${meta.year}`;
  const categoryPill = (
    <span className={pillClass}>
      <span className="h-2 w-2 shrink-0 rounded-full bg-[var(--accent)]" aria-hidden="true" />
      {meta.category[lang]} · {meta.year}
    </span>
  );
  const taglineClass = `text-[1.0625rem] lg:text-[2rem] lg:leading-[1.2] font-semibold tracking-tight ${muted}`;

  return (
    // The sections between the chapters and their tiles slide in; under reduced motion they do not move (WCAG 2.3.3).
    <MotionConfig reducedMotion="user">
      <ClickSpark sparkColor={isDark ? "#ffffff" : "#000000"} sparkSize={19} sparkRadius={40} sparkCount={13} duration={400} disableOnMobile>
        {/* No glow at the top of the page: the 3D layer draws the glow behind the device. Phones: the page starts
            clear of the logo row; desktop: the intro chapter starts at the window top and places its own text. */}
        <div className="relative w-full min-h-screen pt-[4.25rem] lg:pt-0 pb-24" style={{ ...accentVars(meta.color), ...accentTextVars(meta.color) }}>
          <div ref={rootRef} {...{ [DEVICE_ATTR.root]: "" }} className="relative max-w-6xl mx-auto px-6 md:px-12">
            {/* 1 · Intro */}
            {chapter(
              "intro",
              <div className={desktop ? undefined : "relative"}>
                {!desktop && <HeadTitleProbe title={title} sizeClass={phoneHeadTitleSize} onFit={onTitleFit} />}
                {titleBelowStage && <HeadPillProbe className={pillClass} text={pillText} onFit={onPillFit} />}
                {pillInHead && categoryPill}
                {/* Phone: the title stands in the stage's head column beside the device (as SPRYTE's); a hyphenated
                    title wraps after its hyphen ("Retter-/Pakete"). A title with a word too wide for the column
                    stands under the stage instead (in the body). Desktop: a two-part title is fitted (FitTitle). */}
                {desktop && fitTitle ? (
                  <FitTitle title={title} desktop className="mt-6" />
                ) : (
                  !titleBelowStage && (
                    <h1 className={`mt-4 lg:mt-6 ${phoneHeadTitleSize} lg:text-[5.25rem] font-semibold tracking-tight leading-none ${strong} break-words`}>
                      {title}
                    </h1>
                  )
                )}
                {!titleBelowStage && <p className={`mt-2 lg:mt-0 ${taglineClass} break-words ${hyphenate}`}>{meta.tagline[lang]}</p>}
              </div>,
              <>
                {/* M1: the h1 full width directly under the stage, a break after the dash, the tagline after it (and the
                    pill before it when the head column is too narrow for it). */}
                {titleBelowStage && (
                  <>
                    {!pillInHead && categoryPill}
                    {fitTitle ? (
                      <FitTitle title={title} desktop={false} className={pillInHead ? "" : "mt-4"} />
                    ) : (
                      <h1 className={`${pillInHead ? "" : "mt-4"} text-[2.5rem] font-semibold tracking-tight leading-none ${strong} break-words`}>
                        {title}
                      </h1>
                    )}
                    <p className={`mt-2 mb-4 ${taglineClass} ${hyphenate}`}>{meta.tagline[lang]}</p>
                  </>
                )}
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
                {introButtons && (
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
                <Eyebrow as="h2" className={headEyebrow}>
                  {charterText?.eyebrow[lang] ?? t.projectCharter}
                </Eyebrow>,
                <div className="lg:mt-4">
                  {content.charter[lang] && (
                    <p className={`text-xl lg:text-2xl leading-[1.4] tracking-tight ${strong}`}>{content.charter[lang]}</p>
                  )}
                  {charterText && chapterBody(charterText.body[lang], "mt-5")}
                  {cropOf("charter")}
                </div>,
              )}

            {/* Process: no device; four steps and the test as step 05, then the value-proposition figure */}
            {(processSteps !== undefined || testing !== undefined) && (
              <GapSection padding={gapPadding}>
                <Eyebrow className="mb-3" as={headings.process ? "p" : "h2"}>
                  {eyebrows.process?.[lang] ?? t.process}
                </Eyebrow>
                {headings.process && <SectionTitle size="large">{headings.process[lang]}</SectionTitle>}
                <ProcessTiles steps={processSteps ?? []} testing={testing} testTitle={eyebrows.test?.[lang]} wideTest={content.wideTestTile} />
                {images.processFigures && <Figures figures={images.processFigures} />}
                {processStages && processStages.stages.length > 0 && (
                  <ProcessStages stages={processStages.stages} caption={processStages.caption?.[lang]} />
                )}
                {comparison && comparison.figures.length > 0 && (
                  <ComparisonPanel figures={comparison.figures} caption={comparison.caption} />
                )}
              </GapSection>
            )}

            {/* 3 · Reserve (Migros) / Your commentator (SCRJ Lakers) / After the conversation (SGKB) */}
            {slot3Text &&
              chapter(
                slot3,
                chapterHead(slot3Text),
                <>
                  {chapterBody(slot3Text.body[lang])}
                  {cropOf(slot3)}
                </>,
              )}

            {/* 4 · Pick-up (Migros) / Fine-tuning (SCRJ Lakers) / The handout (SGKB: the mascot on its heading) */}
            {slot4Text &&
              chapter(
                slot4,
                chapterHead(slot4Text, mascot),
                <>
                  {chapterBody(slot4Text.body[lang])}
                  {cropOf(slot4)}
                </>,
                undefined,
                // The mascot stands above the heading: room above the text block (its edge-fade mask).
                mascot && desktop && slot4Text.title ? MASCOT_HEAD_ROOM_PX : undefined,
              )}

            {/* (Store) concept: no device */}
            {concept && (
              <GapSection padding={gapPadding}>
                <Eyebrow className="mb-3" as={headings.concept ? "p" : "h2"}>
                  {eyebrows.concept?.[lang] ?? t.storeConcept}
                </Eyebrow>
                {headings.concept && <SectionTitle size="large">{headings.concept[lang]}</SectionTitle>}
                <ConceptTiles items={concept} mascot={mascot} desktop={desktop} />
              </GapSection>
            )}

            {/* Film + Highlight: one section, the jump target of "Watch the film". Desktop: one dark card with the
                text left and the film right; phone: the film on the page, then the card with the text. */}
            {(video || highlight) && (
              <GapSection
                id="film"
                tabIndex={-1}
                labelledBy="film-title"
                padding={gapPadding}
                className="focus:outline-none scroll-mt-[var(--top-fade-anchor-offset-mobile)] lg:scroll-mt-[var(--top-fade-anchor-offset)]"
              >
                {/* The section's name (the focus lands on it after "Watch the film"): its h2. */}
                <Eyebrow className="mb-3" as={headings.film ? "p" : "h2"} id={headings.film ? undefined : "film-title"}>
                  {eyebrows.film?.[lang] ?? t.film}
                </Eyebrow>
                {headings.film && (
                  <SectionTitle size="large" id="film-title">
                    {headings.film[lang]}
                  </SectionTitle>
                )}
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
            {chapters.result &&
              chapter(
                "result",
                chapterHead(chapters.result),
                <>
                  {chapterBody(chapters.result.body[lang])}
                  {cropOf("result")}
                </>,
              )}

            {/* Awards: no device (it is not pinned past the result chapter) */}
            {awards.length > 0 && (
              <GapSection padding={gapPadding}>
                <Eyebrow className="mb-3" as={headings.awards ? "p" : "h2"}>
                  {eyebrows.awards?.[lang] ?? t.awards}
                </Eyebrow>
                {headings.awards && <SectionTitle size="large">{headings.awards[lang]}</SectionTitle>}
                <AwardsBlock awards={awards} />
              </GapSection>
            )}

            {/* Reflection ending: the figure, the reflection (first sentence as the lead) and the next steps */}
            {reflectionFigure ? (
              <GapSection padding={gapPadding}>
                <div className="grid gap-6 lg:items-center lg:grid-cols-[minmax(0,432px)_minmax(0,520px)] lg:justify-between lg:gap-12">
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
                  <div>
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
                    <div className={`${reflection ? "mt-8" : ""} flex flex-wrap items-center gap-3`}>{endButtons}</div>
                    {creditLines}
                  </div>
                </div>
              </GapSection>
            ) : (
              // Text only (D12 / M5): a 720 px column centred on the page, text left-aligned; 168 px above and – with the
              // page's 96 px bottom padding – below on desktop, 72 px above on phones. The 3D layer moves the
              // project glow to the window's centre while this section is in view.
              <GapSection padding="pt-[72px] pb-0 lg:pt-[168px] lg:pb-[72px]" dataAttributes={{ [DEVICE_ATTR.glowCentre]: "centre" }}>
                <div className="mx-auto max-w-[720px]">
                  {reflection && (
                    <>
                      <Eyebrow as="h2">{t.reflection}</Eyebrow>
                      <p className={`mt-4 lg:mt-6 text-2xl lg:text-[2rem] font-semibold tracking-tight leading-[1.25] lg:leading-[1.2] ${strong}`}>
                        {lead}
                      </p>
                      {reflectionRest.length > 0 && (
                        <div className="mt-4 lg:mt-5 space-y-4 lg:space-y-5">
                          {reflectionRest.map((p, i) => (
                            <p key={i} className={`text-base lg:text-lg leading-[1.6] ${muted}`}>
                              {p}
                            </p>
                          ))}
                        </div>
                      )}
                    </>
                  )}
                  <div className={`${reflection ? "mt-7" : ""} flex flex-wrap items-center gap-3`}>{endButtons}</div>
                  {creditLines}
                </div>
              </GapSection>
            )}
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
