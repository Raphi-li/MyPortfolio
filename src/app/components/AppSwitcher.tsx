import { PointerEvent, useEffect, useLayoutEffect, useRef, useState } from "react";
import { animate, motion, MotionValue, useMotionValue, useReducedMotion, useTransform } from "motion/react";
import { ArrowUpRight, Briefcase, GraduationCap, Medal, Star } from "lucide-react";
import { useLanguage } from "../context/LanguageContext";

export interface SwitcherItem {
  id: string;
  role: string;
  company: string;
  period: string;
  description: string;
  details?: string;
  award?: { status: "won" | "nominated"; link: string };
}

const isSchool = (company: string) => /schule|gymnasium|university|fachhochschule/i.test(company);

function iconFor(item: SwitcherItem) {
  if (item.award) return item.award.status === "won" ? Medal : Star;
  return isSchool(item.company) ? GraduationCap : Briefcase;
}

/**
 * One card of the switcher. Its position follows the continuous index `pos`:
 * newer cards (right) lie on top and slide away fully, older cards (left)
 * stay compressed underneath, like the iPhone app switcher.
 * A card has no gesture of its own: it cannot be closed or dragged, so a vertical swipe that starts on it scrolls
 * the page (the stage allows `pan-y`), and a sideways one browses (the stage's pointer handlers).
 */
function Card({
  item,
  index,
  pos,
  width,
  isActive,
}: {
  item: SwitcherItem;
  index: number;
  pos: MotionValue<number>;
  width: number;
  isActive: boolean;
}) {
  const { lang } = useLanguage();
  const x = useTransform(pos, (p) => {
    const d = index - p;
    return d >= 0 ? d * width * 0.92 : d * width * 0.32;
  });
  const scale = useTransform(pos, (p) => {
    const d = index - p;
    return d >= 0 ? 1 : Math.max(0.86, 1 + d * 0.04);
  });
  // Cards that are not in focus are slightly transparent
  // Cards further back fade out completely so their text doesn't shine through each other
  const cardOpacity = useTransform(pos, (p) => {
    const d = Math.abs(index - p);
    return d <= 1 ? 1 - d * 0.45 : Math.max(0, 0.55 - (d - 1) * 0.55);
  });
  // Only the card in focus shows its label, so the labels of stacked cards don't overlap
  const labelOpacity = useTransform(pos, (p) => Math.max(0, 1 - Math.abs(index - p) * 1.6));
  const Icon = iconFor(item);

  return (
    <motion.div
      className="absolute top-0 left-0 h-full"
      style={{ width, x, scale, opacity: cardOpacity, zIndex: index, transformOrigin: "50% 60%" }}
    >
      <div className="h-full flex flex-col">
        {/* App label above the card */}
        <motion.div className="flex items-center gap-2 mb-2 px-1 h-7" style={{ opacity: labelOpacity }}>
          <span
            className={`w-7 h-7 rounded-[8px] flex items-center justify-center text-white shrink-0 ${
              item.award ? "bg-gradient-to-b from-[#ffb340] to-[#ff9500]" : "bg-gradient-to-b from-[#5ac8fa] to-[#007aff]"
            }`}
          >
            <Icon size={15} aria-hidden="true" />
          </span>
          <span className="text-sm font-semibold text-[#1d1d1f] dark:text-[#f5f5f7] truncate">{item.company}</span>
        </motion.div>

        {/* Card */}
        <div className="relative flex-1 min-h-0 overflow-hidden rounded-[30px] bg-white dark:bg-[#1c1c1e] border border-black/5 dark:border-white/10 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.4)]">
          <div className="h-full flex flex-col p-6">
            <p className="text-xs font-semibold text-[#5e5e63] dark:text-[#b8b8b8] mb-3">{item.period}</p>
            <h3 className="text-2xl font-semibold tracking-tight leading-tight text-[#1d1d1f] dark:text-[#f5f5f7] mb-3">{item.role}</h3>
            <p className="text-[15px] leading-relaxed text-[#5e5e63] dark:text-[#b8b8b8] line-clamp-[9]">{item.details || item.description}</p>
            {item.award && (
              <a
                href={item.award.link}
                target="_blank"
                rel="noopener noreferrer"
                tabIndex={isActive ? 0 : -1}
                className="mt-auto self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#1d1d1f] dark:bg-[#f5f5f7] text-white dark:text-[#1d1d1f] text-sm font-medium"
              >
                {lang === "de" ? "Zur OST-Seite" : "View on OST website"}
                <ArrowUpRight size={15} aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Werdegang on phones: an iPhone-style app switcher. Swipe (or drag) sideways to browse the stations; all of them
 * stay in the stack – no card can be closed or removed. Vertical swipes belong to the page: they scroll it, also
 * when they start on a card.
 */
export function AppSwitcher({ items }: { items: SwitcherItem[] }) {
  const { lang } = useLanguage();
  const reduceMotion = useReducedMotion();
  const last = items.length - 1;

  const stageRef = useRef<HTMLDivElement>(null);
  const [stageWidth, setStageWidth] = useState(0);
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setStageWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const cardWidth = stageWidth * 0.8;

  // Continuous index of the card in focus; starts at the newest (rightmost)
  const pos = useMotionValue(items.length - 1);
  const [active, setActive] = useState(items.length - 1);
  useEffect(() => pos.on("change", (v) => setActive(Math.round(v))), [pos]);

  const snapTo = (target: number, velocity = 0) => {
    const clamped = Math.max(0, Math.min(last, target));
    animate(pos, clamped, reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 32, velocity });
  };

  // Horizontal drag through the cards (vertical gestures go to the page: `touch-pan-y` on the stage)
  const drag = useRef<{ x: number; y: number; start: number; axis: "x" | "y" | null; t: number; lastX: number } | null>(null);
  const onPointerDown = (e: PointerEvent) => {
    drag.current = { x: e.clientX, y: e.clientY, start: pos.get(), axis: null, t: performance.now(), lastX: e.clientX };
  };
  const onPointerMove = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.axis && Math.hypot(dx, dy) > 8) d.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
    if (d.axis !== "x") return;
    const p = d.start - dx / (cardWidth * 0.92);
    pos.set(Math.max(-0.3, Math.min(last + 0.3, p)));
    d.t = performance.now();
    d.lastX = e.clientX;
  };
  const onPointerUp = (e: PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.axis !== "x") return;
    const dt = Math.max(1, performance.now() - d.t + 16);
    const v = -((e.clientX - d.lastX) / dt) * 1000 / (cardWidth * 0.92); // cards per second
    const flick = Math.abs(v) > 0.6 ? Math.sign(v) : 0;
    snapTo(Math.round(pos.get() + flick * 0.5), v);
  };

  return (
    <div>
      <div
        ref={stageRef}
        role="region"
        aria-roledescription={lang === "de" ? "App-Übersicht" : "app switcher"}
        aria-label={lang === "de" ? "Werdegang" : "Experience"}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        className="relative h-[560px] touch-pan-y select-none"
      >
        <div className="absolute inset-y-0" style={{ left: (stageWidth - cardWidth) / 2, width: cardWidth }}>
          {stageWidth > 0 &&
            items.map((item, i) => (
              <Card key={item.id} item={item} index={i} pos={pos} width={cardWidth} isActive={i === active} />
            ))}
        </div>
      </div>

      <p className="mt-6 text-xs text-[#5e5e63] dark:text-[#b8b8b8]">
        {lang === "de" ? "Wische seitwärts zum Blättern." : "Swipe sideways to browse."}
      </p>
    </div>
  );
}
