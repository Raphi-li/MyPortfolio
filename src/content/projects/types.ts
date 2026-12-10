export type Localized<T = string> = { de: T; en: T };

/** A titled paragraph, used for process / result / testing steps. */
export type TitledText = { title: string; desc: string };

/* ---------- 3D device on the detail page ---------- */

/**
 * The 3D prop a project's detail page shows its screens on. Built: "signage" (the digital-signage totem) and
 * "iphone-orange" (iPhone 18 Pro Max in Cosmic Orange, a recoloured third-party model – see ATTRIBUTIONS.md). Each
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
 */
export type DeviceCrossing = "turn-front" | "spin-360";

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
 * `content.chapters`): intro · charter · reserve · pickup · result – the page file fixes the order and the sections
 * between them.
 */
export type StoryChapter = "intro" | "charter" | "goal" | "result" | "reflection" | "reserve" | "pickup";

/** Text of one device chapter on a chapter-block page: eyebrow, optional heading (h2), body paragraphs. */
export interface ChapterText {
  eyebrow: Localized;
  /** The chapter's h2. Left out: the eyebrow is the chapter's heading. */
  title?: Localized;
  /** Paragraphs, in order. */
  body: Localized<string[]>;
}

/** A section heading that is project copy (the eyebrow word comes from the page's translations). */
export type SectionHeadings = Partial<Record<"process" | "concept" | "film", Localized>>;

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
  /** Store concept / service concept tiles (numbered 01…). */
  concept?: Localized<TitledText[]>;
  /** A film, shown in its own section (id="film") – on chapter-block pages inside the dark highlight card. */
  video?: ProjectVideo;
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
  /** Figure beside the reflection at the page end (chapter-block pages), e.g. a film still with a caption. */
  reflectionFigure?: Figure;
}

export interface Award {
  id: string;
  status: "won" | "nominated";
  title: Localized;
  /** e.g. "3. Platz" */
  result: Localized;
  date: Localized;
  description: Localized;
  image?: string;
  link: string;
}

export interface Project {
  meta: ProjectMeta;
  content: ProjectContent;
  links: ProjectLinks;
  images: ProjectImages;
  awards: Award[];
}
