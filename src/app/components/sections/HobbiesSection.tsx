// Hobbies (variant HA – photo prints): a pile of prints, one per hobby. A click, tap or Enter / Space on a print
// brings it to the front and the print that was in front takes the freed place; on touch a sideways swipe on the front
// print sends it to the back and brings the next hobby forward. Nothing moves by itself.
// Outer spacing, glow and heading style come from Section / SectionHeading.
import { useRef, useState } from "react";
import type { CSSProperties, PointerEvent as ReactPointerEvent } from "react";
import { hobbies } from "../../../content/hobbies";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../translations";
import { Section, SectionHeading } from "../onepager/Section";

/** Place of a print on the stage, in stage pixels: width, top-left corner, rotation about that corner (clockwise). */
interface Slot {
  w: number;
  x: number;
  y: number;
  r: number;
}

/** Stage 800 × 590 (from `md` up). Back slots are listed back to front. */
const DESKTOP: { front: Slot; back: Slot[] } = {
  front: { w: 330, x: 228, y: 20, r: 2 },
  back: [
    { w: 220, x: 23, y: 50, r: -7 },
    { w: 220, x: 48, y: 265, r: 6 },
    { w: 220, x: 528, y: 15, r: 8 },
    { w: 220, x: 543, y: 255, r: -5 },
    { w: 220, x: 278, y: 270, r: -3 },
  ],
};

/** Stage 342 × 520 (below `md`). The lowest print reaches about 18 px below the stage, as in the design. */
const PHONE: { front: Slot; back: Slot[] } = {
  front: { w: 250, x: 46, y: 30, r: 2 },
  back: [
    { w: 170, x: -10, y: 10, r: -8 },
    { w: 170, x: 176, y: 5, r: 7 },
    { w: 170, x: -8, y: 240, r: 5 },
    { w: 170, x: 181, y: 250, r: -6 },
    { w: 170, x: 86, y: 300, r: -2 },
  ],
};

/** Sideways distance in px after which a touch on the front print counts as a swipe. */
const SWIPE_DISTANCE = 48;

// `--u` is one stage pixel: the stage is a size container, so everything inside scales with its width (1 px at full
// size, smaller when the content column is narrower than the stage).
const stageClass =
  "relative mx-auto aspect-[342/520] w-full max-w-[342px] [container-type:inline-size] [--u:calc(100cqw/342)] md:mx-0 md:aspect-[800/590] md:max-w-[800px] md:[--u:calc(100cqw/800)]";

const printClass =
  "absolute left-[calc(var(--px)*var(--u))] top-[calc(var(--py)*var(--u))] w-[calc(var(--pw)*var(--u))] origin-top-left rotate-(--pr) transition-[left,top,width,rotate,translate] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none md:left-[calc(var(--dx)*var(--u))] md:top-[calc(var(--dy)*var(--u))] md:w-[calc(var(--dw)*var(--u))] md:rotate-(--dr)";

const cardClass =
  "flex w-full touch-pan-y select-none flex-col gap-[calc(10*var(--u))] rounded-[6px] border border-border bg-white p-[calc(11*var(--u))] text-left shadow-[var(--shadow-lg)] [-webkit-tap-highlight-color:transparent] dark:bg-black";

const labelClass =
  "block font-medium leading-[1.5] text-[#1d1d1f] transition-[font-size] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none dark:text-[#f5f5f7]";

interface Pile {
  /** Index (in `hobbies`) of the print in front. */
  front: number;
  /** Index of the print in each back slot. */
  back: number[];
}

interface Drag {
  pointerId: number;
  startX: number;
  dx: number;
  /** The positioned list item of the print being dragged. */
  print: HTMLElement | null;
}

export function HobbiesSection() {
  const { lang } = useLanguage();
  const t = translations[lang];

  // On load the first hobby is in front; the others take the back slots in data order.
  const [pile, setPile] = useState<Pile>(() => ({ front: 0, back: hobbies.slice(1).map((_, i) => i + 1) }));
  const drag = useRef<Drag | null>(null);
  const swiped = useRef(false);

  const bringToFront = (index: number) =>
    setPile((p) => (p.front === index ? p : { front: index, back: p.back.map((h) => (h === index ? p.front : h)) }));

  const endDrag = (e: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    drag.current = null;
    if (d.print) {
      // Back to the stylesheet: the print moves from where the finger left it to its place.
      d.print.style.transition = "";
      d.print.style.translate = "";
    }
    if (!cancelled && Math.abs(d.dx) >= SWIPE_DISTANCE) {
      swiped.current = true;
      bringToFront((pile.front + 1) % hobbies.length);
    }
  };

  return (
    <Section id="hobbies">
      <SectionHeading id="hobbies">{`${t.home.hobbies}.`}</SectionHeading>

      {/* Below `md` some prints reach past the content column (as designed): this box spans the window width
          (the column's side padding is px-6) and cuts them at the window edges, so the page never scrolls sideways. */}
      <div className="-mx-6 overflow-x-clip px-6 md:mx-0 md:overflow-x-visible md:px-0">
        <ul data-character-duck className={stageClass}>
          {hobbies.map((hobby, index) => {
            const isFront = index === pile.front;
            const slotIndex = pile.back.indexOf(index);
            // Six hobbies fill the six places; further hobbies would share the back slots.
            const desktop = isFront ? DESKTOP.front : DESKTOP.back[slotIndex % DESKTOP.back.length];
            const phone = isFront ? PHONE.front : PHONE.back[slotIndex % PHONE.back.length];
            const labelId = `hobby-print-${hobby.id}-label`;
            const photoId = `hobby-print-${hobby.id}-photo`;

            return (
              <li
                key={hobby.id}
                className={printClass}
                style={
                  {
                    zIndex: isFront ? hobbies.length : slotIndex + 1,
                    "--pw": phone.w,
                    "--px": phone.x,
                    "--py": phone.y,
                    "--pr": `${phone.r}deg`,
                    "--dw": desktop.w,
                    "--dx": desktop.x,
                    "--dy": desktop.y,
                    "--dr": `${desktop.r}deg`,
                  } as CSSProperties
                }
              >
                {/* Name = the hobby title (the visible label). The photo's alt text is the button's description
                    (aria-describedby also reads hidden elements); the image itself is hidden from assistive
                    technology so that the alt is not announced twice. aria-pressed marks the print in front. */}
                <button
                  type="button"
                  aria-pressed={isFront}
                  aria-labelledby={labelId}
                  aria-describedby={photoId}
                  className={`${cardClass} ${isFront ? "cursor-default" : "cursor-pointer"}`}
                  onClick={(e) => {
                    // A click that the browser sends after a swipe is not a second command (keyboard clicks
                    // have detail 0 and always count).
                    const afterSwipe = swiped.current && e.detail !== 0;
                    swiped.current = false;
                    if (!afterSwipe) bringToFront(index);
                  }}
                  onPointerDown={(e) => {
                    swiped.current = false;
                    if (!isFront || e.pointerType === "mouse") return;
                    drag.current = {
                      pointerId: e.pointerId,
                      startX: e.clientX,
                      dx: 0,
                      print: e.currentTarget.parentElement,
                    };
                  }}
                  onPointerMove={(e) => {
                    const d = drag.current;
                    if (!d || d.pointerId !== e.pointerId) return;
                    d.dx = e.clientX - d.startX;
                    // The print follows the finger – not under reduced motion.
                    if (d.print && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                      d.print.style.transition = "none";
                      d.print.style.translate = `${d.dx}px 0`;
                    }
                  }}
                  onPointerUp={(e) => endDrag(e, false)}
                  onPointerCancel={(e) => endDrag(e, true)}
                >
                  <img
                    id={photoId}
                    src={hobby.image}
                    alt={hobby.alt[lang]}
                    aria-hidden="true"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="pointer-events-none aspect-[4/5] w-full rounded-[2px] bg-[#f5f5f7] object-cover dark:bg-[#1d1d1f]"
                  />
                  <span
                    id={labelId}
                    className={`${labelClass} ${
                      isFront ? "text-[length:max(12px,calc(18*var(--u)))]" : "text-[length:max(12px,calc(14*var(--u)))]"
                    }`}
                  >
                    {hobby.title[lang]}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
