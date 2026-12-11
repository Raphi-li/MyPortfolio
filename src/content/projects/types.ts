export type Localized<T = string> = { de: T; en: T };

/** A titled paragraph, used for process / result / testing steps. */
export type TitledText = { title: string; desc: string };

/* ---------- 3D device on the detail page ---------- */

/**
 * The 3D prop a project's detail page shows its screens on. Built: "signage" (the digital-signage totem) and
 * "iphone-orange" (iPhone 18 Pro Max in Cosmic Orange, a recoloured third-party model) and "iphone-burgundy" (the same
 * third-party model in its original colour) – see ATTRIBUTIONS.md. Each
 * device is one entry of the device registry (app/components/device), so its model can be replaced on its own. A project without a device – or with one that is not built yet – keeps the
 * standard detail page.
 */
export type DeviceId = "signage" | "iphone-orange" | "imac" | "macbook" | "iphone-black" | "iphone-burgundy";

/**
 * How the device changes sides between two chapters (each project page its own move):
 * - "turn-front": turns through the front (the display never faces away), screens cross-fade at the half-way point
 *   (SPRYTE, the default).
 * - "spin-360": a full turn plus the change of side, in the direction of travel; the screen changes with a hard cut
 *   while the back faces the viewer (Migros).
 * - "puck-slide": the device tips back over its bottom edge until it lies almost flat (screen up), slides across and
 *   gets up on the other side; the screen changes while it lies flat (SCRJ Lakers).
 */
/**
 * - "lid-close": a laptop closes its lid while it changes sides (yaw turning through 0° while shut) and opens it on
 *   the other side; the screen changes with a hard cut while the lid is shut (Beratungsassistenz – SGKB,
 *   .work/sgkb/handoff.md §4).
 */
export type DeviceCrossing = "turn-front" | "spin-360" | "puck-slide" | "lid-close";

/** The side of the page the device stands on in a chapter; the text column is on the other side. */
export type DeviceSide = "left" | "right";

/**
 * Pre-rendered pictures of the device showing one screen: one for desktop (±28°), one for phones (±14°). A URL; when
 * the picture cannot be loaded the spot shows the screen picture itself (DeviceScreen.src) in the device's box.
 */
export interface DeviceStill {
  desktop: string;
  phone: string;
}

/** One picture for the device's display. */
export interface DeviceScreen {
  /** The picture in the display's aspect (signage: 1080 × 1920 WebP, 9:16 portrait). */
  src: string;
  /** What the screen shows (read out in place of the 3D layer). */
  alt: Localized;
  /**
   * The device with this screen on its display, as a still, by the side it stands on (right = turned towards text
   * on the left). Shown while the 3D model loads or when WebGL is unavailable; only the sides the story uses.
   */
  stills: Partial<Record<DeviceSide, DeviceStill>>;
}

/**
 * The chapters of a device page. SPRYTE: intro · charter · goal · result · reflection. Chapter-block pages (Migros,
 * `content.chapters`): intro · charter · reserve · pickup · result (Migros) or intro · charter · commentator · tuning
 * · result (SCRJ Lakers) or intro · charter · after · handout · result (Beratungsassistenz – SGKB) – the page file fixes
 * the order and the sections between them; `commentator` / `after` take the place of `reserve`, `tuning` / `handout`
 * the place of `pickup`.
 */
export type StoryChapter =
  | "intro"
  | "charter"
  | "goal"
  | "result"
  | "reflection"
  | "reserve"
  | "pickup"
  | "commentator"
  | "tuning"
  | "after"
  | "handout";

/** Text of one device chapter on a chapter-block page: eyebrow, optional heading (h2), body paragraphs. */
export interface ChapterText {
  eyebrow: Localized;
  /** The chapter's h2. Left out: the eyebrow is the chapter's heading. */
  title?: Localized;
  /** Paragraphs, in order. */
  body: Localized<string[]>;
}

/** A section heading that is project copy (the eyebrow word comes from the page's translations). */
export type SectionHeadings = Partial<Record<"process" | "concept" | "film" | "awards", Localized>>;

/** Project copy that replaces the page's own eyebrow word of a section, e.g. "Concept" instead of "Store concept". */
/**
 * Section words of a chapter-block page that a project may set itself (default: translations.ts). `test`: the title of
 * the process row's test tile (step 05; default "Test").
 */
export type SectionEyebrows = Partial<Record<"process" | "concept" | "film" | "awards" | "test", Localized>>;

/** A subtitle track of a video (WebVTT). */
export interface VideoTrack {
  lang: "de" | "en";
  /** URL of the .vtt file. */
  src: string;
  /** Label in the player's subtitle menu. */
  label: Localized;
}

/**
 * A film on the detail page. Poster only until the visitor clicks play: nothing of the video (or of a video host)
 * loads before. Self-hosted (`src`) is preferred; `embed` is the fallback (privacy-enhanced YouTube).
 */
export interface ProjectVideo {
  /** Accessible name of the play button and the player, e.g. "Retterrezept – the film". */
  title: Localized;
  caption: Localized;
  /** ISO 8601 duration, e.g. "PT2M36S". */
  duration: string;
  /** Shown on the chip and the "Watch the film" button, e.g. "2:36". */
  durationLabel: string;
  poster: string;
  posterAlt: Localized;
  /** Self-hosted H.264/AAC MP4 (URL). */
  src?: string;
  embed?: { provider: "youtube-nocookie"; id: string };
  /** Subtitle tracks; the page's language is the default track. Empty: no captions (the chip is not shown). */
  captions: VideoTrack[];
  /** Transcript under the video (paragraphs), from the same tracks. */
  transcript?: Localized<string[]>;
  /** The transcript and captions are generated and not yet reviewed (shown to nobody; for the report and QA). */
  generated?: boolean;
}

/** One chapter that shows the device, and which screen (index into `images.screens`) its display shows. */
export interface StoryStep {
  chapter: StoryChapter;
  screen: number;
}

/** Card data for the projects overview. */
export interface ProjectMeta {
  /** Also the URL slug: /projects/:id */
  id: string;
  title: string;
  tagline: Localized;
  /** Short text for the overview card. */
  description: Localized;
  category: Localized;
  tags: string[];
  year: string;
  /** Accent color (hex), each design derives its own tints from it */
  color: string;
  stats: Localized[];
  /** 3D device of the detail page (needs `images.screens` and `content.story`). Left out: standard page. */
  device?: DeviceId;
  /** How the device changes sides (default "turn-front"). */
  crossing?: DeviceCrossing;
}

/** Case-study text for the detail page. Sections left out are not rendered. */
export interface ProjectContent {
  title: Localized;
  subtitle: Localized;
  charter: Localized;
  goal?: Localized;
  process?: Localized<string | TitledText[]>;
  result?: Localized<string | TitledText[]>;
  testing?: Localized<string | TitledText[]>;
  highlight?: Localized;
  reflection?: Localized;
  /** Device pages only: the chapters that show the device, in order, with their screen. Sides alternate, starting right. */
  story?: StoryStep[];
  /**
   * Chapter-block device pages (Migros): the text of each device chapter after the intro. Present = the page is laid
   * out as a chapter-block page (DeviceStoryPage); SPRYTE leaves it out and keeps its own layout.
   */
  chapters?: Partial<Record<StoryChapter, ChapterText>>;
  /** Section headings (h2) that are project copy, e.g. process "From problem to idea.". */
  headings?: SectionHeadings;
  /** Eyebrow words that are project copy (default: the page's translations). */
  eyebrows?: SectionEyebrows;
  /** Chapter-block device pages: show the project's own awards as a block after the result chapter. */
  showAwards?: boolean;
  /**
   * Chapter-block device pages with four process steps and a test: the test tile (05) is wider than the steps, for a
   * long test text (desktop 272 : 180 px of the 1056 px row, SCRJ Lakers). Default: five equal tiles (Migros).
   */
  wideTestTile?: boolean;
  /** Store concept / service concept tiles (numbered 01…). */
  concept?: Localized<TitledText[]>;
  /** A film, shown in its own section (id="film") – on chapter-block pages inside the dark highlight card. */
  video?: ProjectVideo;
  /**
   * Credits shown on the page itself, small, at the end of the page's ending (e.g. a third-party 3D model under
   * CC BY 4.0, which requires a visible credit). Each line its own paragraph; `href` links the work.
   */
  credits?: Credit[];
}

/** One credit line on a project page. */
export interface Credit {
  text: Localized;
  /** Link to the credited work (opens in a new tab). */
  href?: string;
}

export interface ProjectLinks {
  /** Clickable prototype (e.g. Figma) */
  prototype?: string;
  website?: string;
  repo?: string;
}

export interface Figure {
  src: string;
  /** Alt text: one string for both languages (older projects), or German and English. */
  alt: string | Localized;
  caption?: Localized;
  /** Blend away white image backgrounds (product cut-outs). */
  blend?: boolean;
}

export interface ProjectImages {
  /** Image shown on the overview card */
  card: string;
  /** Logo on the detail page */
  logo?: string;
  /**
   * The logo is a full-bleed app icon (its colour reaches the edges): it fills the circle in the home Projects grid
   * instead of standing on white with a margin, as a cut-out does.
   */
  logoFill?: boolean;
  /**
   * Margin around a logo on white in the home Projects grid, in % of the circle's diameter per side (default 14).
   * Square marks need more, so that their corners stay inside the circle (from about 15 % up).
   */
  logoInset?: number;
  /** Hero images: one = full width, several = grid */
  hero: string[];
  /** Figures shown below the process text */
  processFigures?: Figure[];
  /** Figure shown next to the highlight text */
  highlightFigure?: Figure;
  /** Images used in the home page carousel */
  gallery: string[];
  /** Device pages only: the pictures for the device's display, referenced by index from `content.story`. */
  screens?: DeviceScreen[];
  /**
   * Figure beside the reflection at the page end (chapter-block pages), e.g. a film still with a caption. Left out:
   * the ending is text only.
   */
  reflectionFigure?: Figure;
  /** Chapter-block pages: stages of the design shown side by side in one panel under the process tiles. */
  processStages?: { stages: StageFigure[]; caption?: Localized };
  /**
   * Chapter-block pages: a detail crop of the screen at the end of a device chapter's text – the UI area the text
   * talks about, readable where the device's display is too small to read (SGKB: charter, after, handout, result).
   */
  crops?: Partial<Record<StoryChapter, DetailCrop>>;
  /**
   * Chapter-block pages: before/after pairs in one tinted panel under the process tiles (two per row, before left),
   * with one caption under all of them.
   */
  comparison?: { figures: ComparisonFigure[]; caption: Localized };
  /** A decorative mascot still (transparent WebP trimmed to the figure, shown with alt=""), placed by the page (SGKB). */
  mascot?: { src: string; width: number; height: number };
}

/** A detail crop of a screen (shown under a chapter's text; desktop box 480 × 210, phone 342 × 150). */
export interface DetailCrop {
  src: string;
  /** What the crop shows, incl. the UI words it shows. */
  alt: Localized;
  /** Intrinsic size of the picture (px). */
  width: number;
  height: number;
}

/** One picture of a before/after comparison. */
export interface ComparisonFigure {
  src: string;
  alt: Localized;
  /** The pill: "Before" or "After" (the words come from the page's translations). */
  label: "before" | "after";
  /** The screen's name as the UI shows it, in German in both languages (rendered in quotes, lang="de"). */
  term: string;
  /** One or two sentences under the picture. */
  caption: Localized;
  /** Intrinsic size of the picture (px). */
  width: number;
  height: number;
}

/** One stage of a process figure: a picture with a two-line label (e.g. "01 · Wireframe" / "Hand-drawn, version 2"). */
export interface StageFigure {
  src: string;
  alt: Localized;
  title: Localized;
  detail: Localized;
  /** Intrinsic size of the picture (px). */
  width: number;
  height: number;
}

export interface Award {
  id: string;
  status: "won" | "nominated";
  title: Localized;
  /** e.g. "3. Platz" */
  result: Localized;
  /**
   * The line under the result in a project page's awards block, e.g. "Audience vote". Default: the part of `result`
   * after " · ". Not used by the home Awards section.
   */
  detail?: Localized;
  date: Localized;
  description: Localized;
  image?: string;
  /** Alt text of the photo in a project page's awards block (the home Awards section keeps using the title). */
  imageAlt?: Localized;
  link: string;
}

export interface Project {
  meta: ProjectMeta;
  content: ProjectContent;
  links: ProjectLinks;
  images: ProjectImages;
  awards: Award[];
}
