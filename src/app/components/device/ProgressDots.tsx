import type { CSSProperties } from "react";

/**
 * Which of the device's screens the display shows: one dot per screen, the active one a short bar (Figma "Mockup /
 * Screen progress", 195:6811). Decorative – the screen itself is described by the chapter's image – so it is hidden
 * from assistive technology. Used under the totem on desktop (DeviceStage) and at the foot of the head column of a
 * phone stage (ProjectDetail).
 */
export function ProgressDots({
  count,
  active,
  className = "",
  style,
}: {
  count: number;
  active: number;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <div aria-hidden="true" className={`flex items-center gap-1.5 ${className}`} style={style}>
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className={`h-1.5 rounded-full transition-[width,background-color] duration-300 motion-reduce:transition-none ${
            i === active ? "w-5 bg-[#1d1d1f] dark:bg-[#f5f5f7]" : "w-1.5 bg-[#6e6e73] dark:bg-[#98989d]"
          }`}
        />
      ))}
    </div>
  );
}
