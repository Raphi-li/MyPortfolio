export type Localized<T = string> = { de: T; en: T };

/** A titled paragraph, used for process / result / testing steps. */
export type TitledText = { title: string; desc: string };

/* ---------- 3D device on the detail page ---------- */

/**
 * The 3D prop a project's detail page shows its screens on. Only "signage" (the digital-signage totem) is built;
 * a project without a device – or with one that is not built yet – keeps the standard detail page.
 */
export type DeviceId = "signage" | "imac" | "macbook" | "iphone-black" | "iphone-burgundy";

/** The side of the page the device stands on in a chapter; the text column is on the other side. */
export type DeviceSide = "left" | "right";

/** Pre-rendered pictures of the device showing one screen: one for desktop (±28°), one for phones (±14°). */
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

/** The chapters of a device page, in page order. */
export type StoryChapter = "intro" | "charter" | "goal" | "result" | "reflection";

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
