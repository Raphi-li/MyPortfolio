import { Link } from "react-router";
import logoImg from "../../../assets/shared/RS_Logo.png";

// The logo file is a 512 × 512 px square with the mark at x 87–425, y 110–402 (338 × 292 px, the 40 : 35 of the
// design). The image is scaled and shifted so that exactly the mark fills the link box.
const MARK = { left: 87, top: 110, width: 338, height: 292, file: 512 };
const markStyle = {
  width: `${(MARK.file / MARK.width) * 100}%`,
  left: `${(-MARK.left / MARK.width) * 100}%`,
  top: `${(-MARK.top / MARK.height) * 100}%`,
};

/**
 * The RS mark, fixed at the top centre of the window on every page; the topmost layer (z-50). Links to the top of the
 * home page. 40 × 35 px at top 56 px from `lg` up, 32 × 28 px at top 20 px (plus the safe area) below – sizes from
 * the `--logo-*` tokens. The drawn mark is smaller than a comfortable target, so a pseudo-element widens the hit
 * area to at least 44 px; the focus ring is drawn around the mark.
 */
export function FloatingLogo({ label }: { label: string }) {
  return (
    <Link
      to="/"
      aria-label={label}
      className="fixed left-1/2 top-[var(--logo-top-mobile)] z-50 block h-[var(--logo-height-mobile)] w-[var(--logo-width-mobile)] min-h-0 min-w-0 -translate-x-1/2 rounded-md transition-opacity before:absolute before:-inset-2 before:content-[''] hover:opacity-60 lg:top-[var(--logo-top)] lg:h-[var(--logo-height)] lg:w-[var(--logo-width)]"
    >
      <span className="pointer-events-none absolute inset-0 block overflow-hidden">
        <img
          src={logoImg}
          alt=""
          draggable={false}
          className="absolute block h-auto max-w-none dark:invert"
          style={markStyle}
        />
      </span>
    </Link>
  );
}
