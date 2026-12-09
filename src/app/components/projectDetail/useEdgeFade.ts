// Text blocks of the device chapters fade out towards the top and bottom window edges, so the text never competes
// with the totem while it changes sides (handoff §5, ASSUMPTION: opacity 1 → 0 over the outer 22 % of the window
// height, at most 120 px – on low windows 22 % would leave too little room for a chapter's text to stand fully opaque
// at rest, WCAG 1.4.3; fully opaque in between). Per line, not per block: a CSS mask whose gradient is pinned to the window. The
// scroll listener only writes two custom properties per block (no React render per frame); the gradient itself is
// static CSS (`edgeFadeStyle`). Off under reduced motion – then the blocks simply have no mask.
import { CSSProperties, RefObject, useLayoutEffect } from "react";

/** Share of the window height over which the text fades out at each edge … */
export const EDGE_FADE_SHARE = 0.22;
/** … but never more than this (px). */
export const EDGE_FADE_MAX_PX = 120;

/** Marks a block that fades; the hook looks for it inside the root. */
export const EDGE_FADE_ATTR = "data-edge-fade";

// --fade-top: the window's top edge in the block's own coordinates (px); --fade-vh: the window height (px).
// Until the hook has run both are unset, the gradient is invalid and the block shows without a mask.
const band = `min(var(--fade-vh) * ${EDGE_FADE_SHARE}, ${EDGE_FADE_MAX_PX}px)`;
const mask =
  "linear-gradient(to bottom, transparent var(--fade-top), " +
  `#000 calc(var(--fade-top) + ${band}), #000 calc(var(--fade-top) + var(--fade-vh) - ${band}), ` +
  "transparent calc(var(--fade-top) + var(--fade-vh)))";

/** Inline style of a fading block. Declared on the block itself, so var() resolves with the block's own values. */
export const edgeFadeStyle = { "--edge-mask": mask } as CSSProperties;

/**
 * The first chapter fades at the top edge only. Its lower lines reach the bottom band only at the page top, at rest
 * (on a low window the intro's prototype link sits there); by the time the first change of sides begins they have
 * scrolled far above it.
 */
export const edgeFadeTopOnlyStyle = {
  "--edge-mask": `linear-gradient(to bottom, transparent var(--fade-top), #000 calc(var(--fade-top) + ${band}))`,
} as CSSProperties;

/** Classes of a fading block. No mask while it holds keyboard focus: a focused control is never faded. */
export const edgeFadeClass =
  "[mask-image:var(--edge-mask)] [-webkit-mask-image:var(--edge-mask)] focus-within:[mask-image:none] focus-within:[-webkit-mask-image:none]";

export function useEdgeFade(rootRef: RefObject<HTMLElement | null>, enabled: boolean, layoutKey: string) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root || !enabled) return;
    const blocks = Array.from(root.querySelectorAll<HTMLElement>(`[${EDGE_FADE_ATTR}]`));
    if (blocks.length === 0) return;

    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      // All reads first, then all writes: one layout per frame.
      const tops = blocks.map((block) => block.getBoundingClientRect().top);
      blocks.forEach((block, i) => {
        block.style.setProperty("--fade-top", `${-tops[i]}px`);
        block.style.setProperty("--fade-vh", `${vh}px`);
      });
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    // Text height changes (language switch, fonts loading) move the blocks without a scroll event.
    const observer = new ResizeObserver(schedule);
    observer.observe(root);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer.disconnect();
      blocks.forEach((block) => {
        block.style.removeProperty("--fade-top");
        block.style.removeProperty("--fade-vh");
      });
    };
  }, [rootRef, enabled, layoutKey]);
}
