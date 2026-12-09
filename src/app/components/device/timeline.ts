// Reads the page's device spots and gaps (DOM markers in layout.ts DEVICE_ATTR) into the input of choreography.place().
// The structure (which elements, which sticky holder, the sticky lines) is collected once per layout change; the
// boxes are read per frame – a handful of getBoundingClientRect calls, no style reads.
import type { DeviceSide } from "../../../content/projects";
import { DEVICE_ATTR } from "./layout";
import type { TimelineItem } from "./choreography";

interface SpotEntry {
  kind: "spot";
  el: HTMLElement;
  side: DeviceSide;
  screen: number;
  section: HTMLElement;
  heading: HTMLElement | null;
  /** The sticky element holding the spot (the spot itself on desktop, its stage on phones) and the line it sticks at. */
  pin: { el: HTMLElement; top: number } | null;
}
interface GapEntry {
  kind: "gap";
  el: HTMLElement;
}
type Entry = SpotEntry | GapEntry;

const selector = `[${DEVICE_ATTR.spot}], [${DEVICE_ATTR.gap}]`;

/** The nearest element from `el` up to `stop` (inclusive) with `position: sticky`, and its `top` in px. */
function stickyHolder(el: HTMLElement, stop: HTMLElement | null): { el: HTMLElement; top: number } | null {
  for (let node: HTMLElement | null = el; node; node = node.parentElement) {
    const style = getComputedStyle(node);
    if (style.position === "sticky") {
      const top = parseFloat(style.top);
      return Number.isFinite(top) ? { el: node, top } : null;
    }
    if (node === stop) break;
  }
  return null;
}

export class Timeline {
  private entries: Entry[] = [];

  constructor(private readonly root: HTMLElement) {
    this.collect();
  }

  /** Collect the structure again (after a resize, a layout switch or a change of the page's DOM). */
  collect() {
    const entries: Entry[] = [];
    for (const el of this.root.querySelectorAll<HTMLElement>(selector)) {
      if (el.hasAttribute(DEVICE_ATTR.gap)) {
        entries.push({ kind: "gap", el });
        continue;
      }
      // Spots of the layout that is not active are display:none (or not rendered at all).
      if (el.offsetWidth === 0 || el.offsetHeight === 0) continue;
      const side: DeviceSide = el.getAttribute(DEVICE_ATTR.side) === "left" ? "left" : "right";
      const screen = Number(el.getAttribute(DEVICE_ATTR.screen) ?? 0);
      const section = el.closest<HTMLElement>(`[${DEVICE_ATTR.chapter}]`) ?? el.parentElement ?? el;
      entries.push({
        kind: "spot",
        el,
        side,
        screen: Number.isFinite(screen) ? screen : 0,
        section,
        heading: section.querySelector<HTMLElement>("h1, h2, h3"),
        pin: stickyHolder(el, section),
      });
    }
    this.entries = entries;
  }

  /** The element of timeline item `i` (the spot or the gap section), as read by the last `read()`. */
  elementAt(i: number): HTMLElement | null {
    return this.entries[i]?.el ?? null;
  }

  /** The current boxes, in window coordinates. */
  read(): TimelineItem[] {
    return this.entries.map((entry): TimelineItem => {
      const box = entry.el.getBoundingClientRect();
      if (entry.kind === "gap") return { kind: "gap", top: box.top, bottom: box.bottom };
      const section = entry.section.getBoundingClientRect();
      const heading = entry.heading?.getBoundingClientRect();
      const pinBox = entry.pin ? (entry.pin.el === entry.el ? box : entry.pin.el.getBoundingClientRect()) : null;
      return {
        kind: "spot",
        side: entry.side,
        screen: entry.screen,
        left: box.left,
        top: box.top,
        width: box.width,
        height: box.height,
        pin: entry.pin && pinBox ? { liveTop: pinBox.top, pinnedTop: entry.pin.top, height: pinBox.height } : null,
        sectionTop: section.top,
        headingY: heading ? heading.top + heading.height / 2 : section.top,
      };
    });
  }
}
