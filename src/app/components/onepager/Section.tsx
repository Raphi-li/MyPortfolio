// Shared building blocks of the one-pager: the section wrapper (anchor id, colour glow, content column, vertical
// rhythm) and the one heading style of all sections. API fixed in .work/onepager/contracts.md.
//
// Section components add NO outer vertical padding, glow or heading styles of their own:
//   <Section id="awards"><SectionHeading id="awards">Awards.</SectionHeading> …content… </Section>
//
// Tokens and the glow / glass / fade classes live in src/styles/theme.css ("One-pager").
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
// The glow boxes keep their Figma size around the content, so the `glow` offsets below absorb the extra padding.
// `glow` moves the glow box off the section box where the design's box differs (negative = reaches into the
// neighbouring section; the gradient is transparent again before it gets there).
const RHYTHM: Record<SectionId, { box: string; glow?: string }> = {
  // The hero lays itself out: one window high, no padding, no anchor offset. Its root element can use `flex-1`.
  top: { box: "flex min-h-svh flex-col scroll-mt-0 lg:scroll-mt-0" },
  // Built as the approved frames D2 / M2 draw it: on the page colour, no band. The build notes (and Raphi's earlier
  // frame 70:362) ask for a background/secondary band instead – if that is wanted, append
  // "bg-[#f5f5f7] dark:bg-[#1d1d1f]" to this string; nothing else changes (the glow is drawn above the fill).
  projects: {
    box: "[--section-pt:88px] [--section-pb:88px] lg:[--section-pt:128px] lg:[--section-pb:144px]",
    glow: "top-[24px] bottom-[24px] lg:top-[32px] lg:bottom-[48px]",
  },
  // Glow box = heading + statement + 96 px, plus 96 / 128 px above and below.
  me: {
    box: "[--section-pt:120px] [--section-pb:104px] lg:[--section-pt:176px] lg:[--section-pb:160px]",
    glow: "top-[24px] -bottom-[56px] lg:top-[48px] lg:-bottom-[64px]",
  },
  // Glow box = content ± 80 / 110 px.
  awards: {
    box: "[--section-pt:104px] [--section-pb:104px] lg:[--section-pt:160px] lg:[--section-pb:160px]",
    glow: "inset-y-[24px] lg:inset-y-[50px]",
  },
  // Glow box = content ± 64 / 96 px.
  experience: {
    box: "[--section-pt:104px] [--section-pb:104px] lg:[--section-pt:160px] lg:[--section-pb:160px]",
    glow: "inset-y-[40px] lg:inset-y-[64px]",
  },
  // Glow box = content ± 80 / 110 px; the section itself ends with the pile ("Me" stays active until here).
  hobbies: {
    box: "[--section-pt:104px] [--section-pb:0px] lg:[--section-pt:160px]",
    glow: "top-[24px] -bottom-[80px] lg:top-[50px] lg:-bottom-[110px]",
  },
  // Desktop anchor of its own (frame D7): the message window is 620 px high, so the heading lands higher than in the
  // other sections – as high as it takes for the window (heading 62 + 48 px gap + 620 px) to end 36 px above the
  // menu pill (56 px high, 48 px above the window edge): 100svh - 870 px, i.e. 30 px on a 900 px window, where the
  // heading sits partly under the top fade as drawn. Never higher than 30 px, never lower than the common offset.
  contact: {
    box:
      "[--section-pt:136px] [--section-pb:96px] lg:[--section-pt:208px] lg:[--section-pb:128px] " +
      "lg:[--section-anchor:clamp(30px,calc(100svh_-_870px),var(--top-fade-anchor-offset))]",
    glow: "top-[40px] lg:top-[80px]",
  },
};

// `isolate`: z-indexes inside a section never leak out, and the glow (z-index -1) stays above the section's own
// background but below its content. scroll-margin: after an anchor jump the heading lands at
// --top-fade-anchor-offset below the window top (150 px desktop, 100 px phone) – clear of the floating logo.
// A section can set its own desktop offset with --section-anchor (Contact does); the heading inherits it.
const SECTION_BASE =
  "relative isolate pt-[var(--section-pt,0px)] pb-[var(--section-pb,0px)] " +
  "scroll-mt-[calc(var(--top-fade-anchor-offset-mobile)_-_var(--section-pt,0px))] " +
  "lg:scroll-mt-[calc(var(--section-anchor,var(--top-fade-anchor-offset))_-_var(--section-pt,0px))]";

// Content column: 1056 px at x = 192 on a 1440 px window, 342 px on a 390 px phone.
const COLUMN = "relative mx-auto w-full max-w-6xl px-6 md:px-12";

export function Section({ id, children, contained = true, className }: SectionProps) {
  const rhythm = RHYTHM[id];
  return (
    <section
      id={id}
      data-section={id}
      // The hero is no landmark of its own (its h1 titles the page); every other section is a named region.
      aria-labelledby={id === "top" ? undefined : `${id}-heading`}
      className={cn(SECTION_BASE, rhythm.box, className)}
    >
      <div aria-hidden="true" data-glow={id} className={cn("section-glow", rhythm.glow)} />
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
