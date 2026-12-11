// A project's mascot as a small accent on a chapter-block page (Beratungsassistenz – SGKB, handoff §5 "Mascot"). It is
// decoration only: alt="", hidden from assistive technology, no pointer events. The page places it where the project
// has a mascot (`images.mascot`):
//
// - MascotOnHeading: desktop, on the heading of the chapter before the concept section – 72 px tall, at the right end
//   of the eyebrow row, right-aligned with the text column, its feet 4 px above the heading's line box. It stands on
//   the heading, so a longer heading never runs under it; the eyebrow keeps clear of it (mascotClearance).
// - MascotOnRow: desktop, on the concept tile row above the last tile – 130 px tall, 28 px from the row's right edge.
//   Hidden when the section's heading comes within 32 px of it (a longer heading, a narrower window).
// - MascotInTile: phones and tablets, inside the last concept tile under its text – 87 px tall.
import { useLayoutEffect, useRef } from "react";
import type { CSSProperties, Ref } from "react";
import type { ProjectImages } from "../../../content/projects/types";

/** The still, trimmed to the figure: the heights below are the figure's (handoff §5). */
export type MascotData = NonNullable<ProjectImages["mascot"]>;

const HEADING_HEIGHT_PX = 72;
const ROW_HEIGHT_PX = 130;
const TILE_HEIGHT_PX = 87;
/** Distance to the section heading under which the mascot on the tile row hides (px). */
const ROW_HEADING_GAP_PX = 32;

const widthAt = (mascot: MascotData, height: number) => Math.round((height * mascot.width) / mascot.height);

function MascotImage({
  mascot,
  height,
  className = "",
  style,
  imgRef,
}: {
  mascot: MascotData;
  height: number;
  className?: string;
  style?: CSSProperties;
  imgRef?: Ref<HTMLImageElement>;
}) {
  return (
    <img
      ref={imgRef}
      loading="lazy"
      decoding="async"
      src={mascot.src}
      alt=""
      aria-hidden="true"
      draggable={false}
      width={mascot.width}
      height={mascot.height}
      className={`pointer-events-none select-none max-w-none ${className}`}
      style={{ height, width: widthAt(mascot, height), ...style }}
    />
  );
}

/**
 * Room the eyebrow row keeps free for the mascot on the heading: at its right end (the eyebrow text wraps before it).
 */
export const mascotClearance = (mascot: MascotData) => ({
  paddingRight: widthAt(mascot, HEADING_HEIGHT_PX) + 12,
});

/**
 * How far the mascot on the heading reaches above the chapter's text block (px): it is 72 px tall with its feet 4 px
 * above the heading, the eyebrow row and the heading's top margin are 20 + 12 px. The block's edge-fade mask would cut
 * that off, so the block's box reaches up this much (DeviceChapter `headRoomPx`) – the text does not move.
 */
export const MASCOT_HEAD_ROOM_PX = HEADING_HEIGHT_PX + 4 - (20 + 12);

/** On the heading: put it into a `relative` wrapper that holds only the heading (h2). */
export function MascotOnHeading({ mascot }: { mascot: MascotData }) {
  return <MascotImage mascot={mascot} height={HEADING_HEIGHT_PX} className="absolute right-0 bottom-full mb-1" />;
}

/** On the tile row: put it into the row (which must be `relative`). */
export function MascotOnRow({ mascot }: { mascot: MascotData }) {
  const ref = useRef<HTMLImageElement>(null);
  useLayoutEffect(() => {
    const img = ref.current;
    const section = img?.closest("section");
    const heading = section?.querySelector("h2");
    if (!img || !section || !heading) return;
    const run = () => {
      const m = img.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(heading);
      const g = ROW_HEADING_GAP_PX;
      const near = Array.from(range.getClientRects()).some(
        (r) => r.width > 0 && r.left < m.right + g && r.right > m.left - g && r.top < m.bottom + g && r.bottom > m.top - g,
      );
      img.style.visibility = near ? "hidden" : "";
    };
    run();
    let cancelled = false;
    document.fonts?.ready.then(() => !cancelled && run());
    // The heading wraps differently with the window width and the text spacing (WCAG 1.4.12).
    const observer = new ResizeObserver(run);
    observer.observe(section);
    observer.observe(heading);
    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, []);
  return (
    <MascotImage
      imgRef={ref}
      mascot={mascot}
      height={ROW_HEIGHT_PX}
      className="absolute bottom-full right-[28px]"
    />
  );
}

/** In the tile, under its text. */
export function MascotInTile({ mascot }: { mascot: MascotData }) {
  return <MascotImage mascot={mascot} height={TILE_HEIGHT_PX} className="mt-6 block" />;
}
