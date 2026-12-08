// Shared building blocks of the one-pager: the section wrapper (anchor id, content column, vertical rhythm, what the
// page's background glow shows while the section is read) and the one heading style of all sections.
//
// Section components add NO outer vertical padding, background or heading styles of their own:
//   <Section id="awards"><SectionHeading id="awards">Awards.</SectionHeading> …content… </Section>
//
// A section paints no background: the page colour comes from <body>, and the one glow of the page (ScrollGlow.tsx)
// lies between the two. Tokens and the glass / fade classes live in src/styles/theme.css ("One-pager").
// "Phone" = below Tailwind `lg` (1024 px), "desktop" = from `lg` up – the same breakpoint as the pills and the character.
import type { ReactNode } from "react";
import { cn } from "../ui/utils";

export type SectionId = "top" | "projects" | "me" | "awards" | "experience" | "hobbies" | "contact";

export interface SectionProps {
  id: SectionId;
  children: ReactNode;
  /** false: no content column (max-w-6xl + side padding) around the children – the section lays itself out. */
  contained?: boolean;
  className?: string;
}

// Outer vertical rhythm of the page, taken from the Figma page components (desktop 66:282, mobile 72:300).
// --section-pt = space above the heading, --section-pb = space below the content (phone, then `lg:` desktop).
// Adjacent values add up to the distances of the design:
// Raphi asked for more space between the sections on 2026-12-07 (after seeing the build), so the distances between
// sections are larger than in the Figma page components (Figma: 160 / 224 px, built: 208 / 320 px):
//   Hero → Projects        hero fills one window; 88 / 128 px above "Highlights from my work."
//   Projects → "About my Work." 88 + 120 = 208 / 144 + 176 = 320 px from the hint line to the heading
//   About → Awards → Experience → Hobbies   104 + 104 = 208 / 160 + 160 = 320 px from content end to next heading
//   Hobbies → "Say Hello." 0 + 136 / 0 + 208 px
//   Contact → footer       96 / 128 px (as in Figma)
const RHYTHM: Record<SectionId, string> = {
  // The hero lays itself out: one window high, no padding, no anchor offset. Its root element can use `flex-1`.
  top: "flex min-h-svh flex-col scroll-mt-0 lg:scroll-mt-0",
  // Built as the approved frames D2 / M2 draw it: on the page colour, no band.
  projects: "[--section-pt:88px] [--section-pb:88px] lg:[--section-pt:128px] lg:[--section-pb:144px]",
  me: "[--section-pt:120px] [--section-pb:104px] lg:[--section-pt:176px] lg:[--section-pb:160px]",
  awards: "[--section-pt:104px] [--section-pb:104px] lg:[--section-pt:160px] lg:[--section-pb:160px]",
  experience: "[--section-pt:104px] [--section-pb:104px] lg:[--section-pt:160px] lg:[--section-pb:160px]",
  // The section itself ends with the pile ("Me" stays active until here).
  hobbies: "[--section-pt:104px] [--section-pb:0px] lg:[--section-pt:160px]",
  // Desktop anchor of its own (frame D7): the message window is 620 px high, so the heading lands higher than in the
  // other sections – as high as it takes for the window (heading 62 + 48 px gap + 620 px) to end 36 px above the
  // menu pill (56 px high, 48 px above the window edge): 100svh - 870 px, i.e. 30 px on a 900 px window, where the
  // heading sits partly under the top fade as drawn. Never higher than 30 px, never lower than the common offset.
  contact:
    "[--section-pt:136px] [--section-pb:96px] lg:[--section-pt:208px] lg:[--section-pb:128px] " +
    "lg:[--section-anchor:clamp(30px,calc(100svh_-_870px),var(--top-fade-anchor-offset))]",
};

// `isolate`: z-indexes inside a section never leak out. scroll-margin: after an anchor jump the heading lands at
// --top-fade-anchor-offset below the window top (150 px desktop, 100 px phone) – clear of the floating logo.
// A section can set its own desktop offset with --section-anchor (Contact does); the heading inherits it.
const SECTION_BASE =
  "relative isolate pt-[var(--section-pt,0px)] pb-[var(--section-pb,0px)] " +
  "scroll-mt-[calc(var(--top-fade-anchor-offset-mobile)_-_var(--section-pt,0px))] " +
  "lg:scroll-mt-[calc(var(--section-anchor,var(--top-fade-anchor-offset))_-_var(--section-pt,0px))]";

// Content column: 1056 px at x = 192 on a 1440 px window, 342 px on a 390 px phone.
const COLUMN = "relative mx-auto w-full max-w-6xl px-6 md:px-12";

export function Section({ id, children, contained = true, className }: SectionProps) {
  return (
    <section
      id={id}
      data-section={id}
      // What the page's one background glow shows while this section is in the middle of the window: its colour and
      // how far its centre lies beside the window's centre. ScrollGlow reads both and resolves the tokens.
      data-glow={`var(--glow-color-${id})`}
      data-glow-x={`var(--glow-x-${id})`}
      // The hero is no landmark of its own (its h1 titles the page); every other section is a named region.
      aria-labelledby={id === "top" ? undefined : `${id}-heading`}
      className={cn(SECTION_BASE, RHYTHM[id], className)}
    >
      <div className={contained ? COLUMN : "relative flex min-w-0 flex-1 flex-col"}>{children}</div>
    </section>
  );
}

export interface SectionHeadingProps {
  /** The id of the section it titles; the heading gets the id `${id}-heading`. */
  id: SectionId;
  children: ReactNode;
  align?: "left" | "center";
}

// The one heading style of all sections – type/h2: semibold, clamp(32px, 5vw, 56px) = 32 px on a phone and 56 px
// from 1120 px up, line height 110 %, letter spacing -1.5 %, text/primary; 32 / 48 px gap to the content.
// After a menu click or a deep link the heading gets the focus by script (shell/useSectionRouting, tabindex -1), so
// keyboard and screen-reader users continue from there. It is not a control: no focus ring (`outline-none`).
export function SectionHeading({ id, children, align = "left" }: SectionHeadingProps) {
  return (
    <h2
      id={`${id}-heading`}
      className={cn(
        "mb-8 lg:mb-12 text-[length:clamp(32px,5vw,56px)] font-semibold leading-[1.1] tracking-[-0.015em]",
        "text-[#1d1d1f] dark:text-[#f5f5f7]",
        "outline-none scroll-mt-[var(--top-fade-anchor-offset-mobile)]",
        "lg:scroll-mt-[var(--section-anchor,var(--top-fade-anchor-offset))]",
        align === "center" && "text-center",
      )}
    >
      {children}
    </h2>
  );
}
