// One chapter of a device page (handoff §5, §6): the text of the chapter and the empty "device spot" the 3D totem
// (device/DeviceStage) stands in. The spot also holds the chapter's still picture – the real <img> with the alt text,
// shown while the 3D layer loads or when it cannot run, visually hidden (but still read) once the 3D totem covers it.
//
// Desktop (from `lg`): a section one window high (or higher when the text needs it), two columns in the page's
// content box: the 520 px text column, vertically centred, on the side away from the device; the sticky spot in the
// other column. Phone: a stage (spot + head column with eyebrow / heading and the progress dots) at the start of the
// chapter, the text below it, scrolling under the stage where the window is high enough for it to be sticky.
// A wide device (the laptop, devices.ts `windowEdge` / `phoneLayout: "above"`): on the desktop its box stands a fixed
// distance from the WINDOW edge, outside the content column, and the text column narrows to keep clear of it; on phones
// it stands centred at the top of the stage with the head under it.
//
// The DOM order is the same for both sides (head, body, picture); left / right is CSS only.
import { useLayoutEffect, useRef } from "react";
import type { CSSProperties, ReactNode, RefObject } from "react";
import type { DeviceId, DeviceScreen, DeviceSide, StoryChapter } from "../../../content/projects";
import { useLanguage } from "../../context/LanguageContext";
import { deviceProfile } from "../device/devices";
import type { DeviceProfile } from "../device/devices";
import {
  DESKTOP_SPOT,
  DEVICE_ATTR,
  GLOW_COLOR_CLASS,
  GLOW_GRADIENT,
  GLOW_HIDDEN_CLASS,
  PHONE_STAGE,
  PHONE_STAGE_CLASS,
  shadowPaint,
} from "../device/layout";
import { ProgressDots } from "../device/ProgressDots";
import { EDGE_FADE_ATTR, edgeFadeClass, edgeFadeStyle, edgeFadeTopOnlyStyle } from "./useEdgeFade";

interface SpotProps {
  profile: DeviceProfile;
  side: DeviceSide;
  screenIndex: number;
  screen: DeviceScreen;
  form: "desktop" | "phone";
  /** The 3D totem covers the spot: the still is only read, not shown. */
  ready: boolean;
  /** First chapter: load the still right away. */
  eager: boolean;
  className?: string;
  style?: CSSProperties;
}

/** The device's box. Its rectangle is where DeviceStage draws the device; the still fills it exactly. */
function Spot({ profile, side, screenIndex, screen, form, ready, eager, className = "", style }: SpotProps) {
  const { lang } = useLanguage();
  const still = screen.stills[side] ?? screen.stills.right ?? screen.stills.left;
  const size = profile.stills[form];
  const shadow = profile.shadow;
  const markers = {
    [DEVICE_ATTR.spot]: "",
    [DEVICE_ATTR.side]: side,
    [DEVICE_ATTR.screen]: String(screenIndex),
  };
  return (
    <div {...markers} className={`relative ${className}`} style={style}>
      {!ready && (
        // Contact shadow under the base of the still: the same paint and place as the 3D layer's, so it does not
        // change at the hand-over. Drawn before the picture, so the picture covers it.
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute ${shadow.strengthClass}`}
          style={{
            left: `${(1 - shadow.width) * 50}%`,
            width: `${shadow.width * 100}%`,
            top: `${(shadow.centerY - shadow.height / 2) * 100}%`,
            height: `${shadow.height * 100}%`,
            ...shadowPaint(shadow.paint),
          }}
        />
      )}
      {/* `loading` before `src`: React 18 sets the attributes in this order, and an <img> starts loading as soon as
          it has a src – a `loading="lazy"` that comes after it is too late. The first chapter's still is the first
          picture of the page (eager); the others load when they come near the window. They are the stills shown
          while the 3D layer loads or when it fails: a still that is near the window has loaded by then. */}
      <img
        loading={eager ? "eager" : "lazy"}
        decoding={eager ? undefined : "async"}
        src={still ? still[form] : screen.src}
        alt={screen.alt[lang]}
        width={size.width}
        height={size.height}
        className={ready ? "sr-only" : "relative block h-full w-full object-contain"}
      />
    </div>
  );
}

export interface DeviceChapterProps {
  /** The 3D prop (devices.ts): its spot sizes, stills, shadow and glow. Default: SPRYTE's totem. */
  device?: DeviceId;
  chapter: StoryChapter;
  side: DeviceSide;
  screenIndex: number;
  screen: DeviceScreen;
  screenCount: number;
  desktop: boolean;
  ready: boolean;
  /** Fade the text at the window edges (off under reduced motion). */
  edgeFade: boolean;
  /** Before the chapter (the intro's back link): top of the text column on desktop, above the stage on phones. */
  before?: ReactNode;
  /** Eyebrow and heading (intro: logo, category · year, title, tagline). Phone: in the stage beside the device. */
  head: ReactNode;
  /** The chapter's text. Phone: below the stage. */
  body: ReactNode;
  /**
   * Phone: where the progress dots sit in the head column – "end": at its foot (SPRYTE); "head": 20 px under the
   * heading, centred with it (Migros, M1/M2).
   */
  phoneDots?: "end" | "head";
  /** Desktop: the text column's vertical padding (default: intro `pt-[10.5rem] pb-[9.5rem]`, others `py-[120px]`). */
  desktopPadding?: string;
  /**
   * Desktop: how far the text block may reach past its 520 px column towards the device (px) – a long h1 sized to the
   * room before the device box (FitTitle). The fading block's box is widened by this much on that side (its mask
   * would cut off what overflows it); its text keeps the 520 px measure. Left out: the block is the column.
   */
  headOverflowPx?: number;
  /**
   * Desktop: room above the text block's first line for a decoration that stands above it (the mascot on the handout
   * heading, px). The fading block's box reaches up this much – its mask would cut off what stands above it – while
   * the text stays where it is (the block is centred by its text alone).
   */
  headRoomPx?: number;
}

/** CSS variable on the section: the distance from its edge on the device's side to the window edge (px). */
const PAGE_EDGE_VAR = "--page-edge";

/**
 * Keeps PAGE_EDGE_VAR on the section up to date (a wide device's box is placed from the window edge, not from the
 * content column). Measured before paint, again when the section or the window changes size. Rounded down, so the
 * spot's cell, which reaches out to the window edge by this much, never makes the page scroll sideways.
 */
function usePageEdge(ref: RefObject<HTMLElement | null>, enabled: boolean, side: DeviceSide) {
  useLayoutEffect(() => {
    const section = ref.current;
    if (!enabled || !section) return;
    const sync = () => {
      const box = section.getBoundingClientRect();
      const edge = side === "right" ? document.documentElement.clientWidth - box.right : box.left;
      section.style.setProperty(PAGE_EDGE_VAR, `${Math.max(0, Math.floor(edge))}px`);
    };
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(section);
    window.addEventListener("resize", sync);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", sync);
      section.style.removeProperty(PAGE_EDGE_VAR);
    };
  }, [ref, enabled, side]);
}

export function DeviceChapter(props: DeviceChapterProps) {
  const { chapter, side, desktop } = props;
  const chapterAttr = { [DEVICE_ATTR.chapter]: chapter };
  const intro = chapter === "intro";
  const profile = deviceProfile(props.device);
  const windowEdge = profile.desktopSpot.windowEdge;
  const sectionRef = useRef<HTMLElement>(null);
  usePageEdge(sectionRef, desktop && !!windowEdge, side);

  if (desktop) {
    const right = side === "right";
    const { heightCss: spotHeight, stickyTopCss: spotTop, widthCss: spotWidth, edgeInsetPx } = profile.desktopSpot;
    const edge = `var(${PAGE_EDGE_VAR}, 0px)`;
    // A wide device: the text column (520 px, at least `textMinPx`) ends `gapPx` before the box, which stands
    // `insetPx` from the window edge – in the grid's columns 100 % is the content column.
    const textColumn = windowEdge
      ? `clamp(${windowEdge.textMinPx}px, calc(100% + ${edge} - ${windowEdge.insetPx + windowEdge.gapPx}px - ${spotWidth}), ${DESKTOP_SPOT.textColumnPx}px)`
      : null;
    const fadeAttr = props.edgeFade ? { [EDGE_FADE_ATTR]: "" } : {};
    const fadeClass = props.edgeFade ? edgeFadeClass : "";
    const fadeStyle = props.edgeFade ? (intro ? edgeFadeTopOnlyStyle : edgeFadeStyle) : undefined;
    const blockStyle: CSSProperties | undefined = props.headOverflowPx
      ? {
          ...fadeStyle,
          // The text column is on the side away from the device: widen towards the device.
          [right ? "marginRight" : "marginLeft"]: -props.headOverflowPx,
          [right ? "paddingRight" : "paddingLeft"]: props.headOverflowPx,
        }
      : fadeStyle;
    return (
      <section
        ref={sectionRef}
        {...chapterAttr}
        className={`grid min-h-screen ${
          textColumn
            ? ""
            : right
              ? "grid-cols-[minmax(0,520px)_minmax(0,1fr)]"
              : "grid-cols-[minmax(0,1fr)_minmax(0,520px)]"
        }`}
        style={
          textColumn
            ? { gridTemplateColumns: right ? `minmax(0, ${textColumn}) minmax(0, 1fr)` : `minmax(0, 1fr) minmax(0, ${textColumn})` }
            : undefined
        }
      >
        <div
          className={`row-start-1 flex flex-col ${right ? "col-start-1" : "col-start-2"} ${
            props.desktopPadding ?? (intro ? "pt-[10.5rem] pb-[9.5rem]" : props.headRoomPx ? "" : "py-[120px]")
          }`}
          // headRoomPx: the room above the text is added to the padding on both sides – a centred block stays where it
          // is; a block taller than the window starts that much lower, so what stands above it keeps to the 120 px line.
          style={
            props.headRoomPx && !props.desktopPadding && !intro
              ? { paddingTop: 120 + props.headRoomPx, paddingBottom: 120 + props.headRoomPx }
              : undefined
          }
        >
          {props.before}
          {props.headRoomPx ? (
            // An unmasked wrapper is centred (my-auto) with the text's height; the fading block inside it reaches up
            // by the room (negative margin, the same padding), so its text stays where it is.
            <div className={`my-auto ${props.before ? "pt-8" : ""}`}>
              <div
                {...fadeAttr}
                className={fadeClass}
                style={{ ...blockStyle, marginTop: -props.headRoomPx, paddingTop: props.headRoomPx }}
              >
                {props.head}
                {props.body}
              </div>
            </div>
          ) : (
            <div {...fadeAttr} className={`my-auto ${props.before ? "pt-8" : ""} ${fadeClass}`} style={blockStyle}>
              {props.head}
              {props.body}
            </div>
          )}
        </div>
        {/* The spot rests where it stands when the chapter's top is at the window top (the frames' position) and
            stays there (sticky) while a taller chapter scrolls past. */}
        <div
          className={`row-start-1 flex ${right ? "col-start-2 justify-end" : "col-start-1 justify-start"}`}
          style={{
            paddingTop: spotTop,
            paddingBottom: `calc(100vh - ${spotHeight} - ${spotTop})`,
            // A wide device: the cell reaches out to the window edge and clips what of the still runs past it.
            ...(windowEdge && {
              [right ? "marginRight" : "marginLeft"]: `calc(-1 * ${edge})`,
              [right ? "paddingRight" : "paddingLeft"]: edge,
              overflowX: "clip",
            }),
          }}
        >
          <Spot
            profile={profile}
            side={side}
            screenIndex={props.screenIndex}
            screen={props.screen}
            form="desktop"
            ready={props.ready}
            eager={intro}
            className="shrink-0"
            style={{
              width: spotWidth,
              height: spotHeight,
              position: "sticky",
              top: spotTop,
              // The device's centre at its place in a 1440 px window (SPRYTE 71.5 % / 28.5 %: 44 px inside the content
              // edge; Migros x 1030 / 410: 56 px). A wide device: `gapPx` from the text column at every width (100 % =
              // the cell inside its padding, i.e. the room between the text column and the content edge) – `insetPx`
              // from the window edge at 1440, further in on wider windows (the box hugs the text; ASSUMPTION, Wave 2:
              // a fixed 24 px opened a 184 px gap at 1920); on narrow ones the text column gives first (textColumn),
              // then the box runs past the window edge by up to `bleed` of its width.
              [right ? "marginRight" : "marginLeft"]: windowEdge
                ? `calc(max(calc(-${windowEdge.bleed} * ${spotWidth}), calc(100% - ${windowEdge.gapPx}px - ${spotWidth} + ${edge})) - ${edge})`
                : `clamp(0px, calc(100% - ${spotWidth}), ${edgeInsetPx}px)`,
            }}
          />
        </div>
      </section>
    );
  }

  return <PhoneChapter {...props} profile={profile} />;
}

/**
 * Phone: the stage at the start of the chapter, the text below it. Where the window is high enough
 * (PHONE_STAGE.stickyQuery) the stage is sticky under the logo row, the text scrolls under it and the next chapter's
 * stage pushes it out; on low windows (landscape phone, 200 % zoom) it scrolls with the page.
 *
 * The stage is two boxes of the same size on top of each other (the second pulled up by the first one's height), so
 * that the 3D totem, while changing sides, passes between them (DeviceStage, layout.ts DEVICE_Z): the backdrop (page
 * colour, glow, soft lower edge; the text scrolls under it) and the stage (heading column + spot), which has no fill.
 * The stage is at least PHONE_STAGE.heightPx high and grows with its text (WCAG 1.4.12); the backdrop follows its
 * height (`--stage-h`).
 */
function PhoneChapter(props: DeviceChapterProps & { profile: DeviceProfile }) {
  const { chapter, side, profile } = props;
  const chapterAttr = { [DEVICE_ATTR.chapter]: chapter };
  const intro = chapter === "intro";
  const spot = profile.phoneSpot;
  // Centre of the spot from the stage's side edge (the stage spans the window width: -mx-6 undoes the page padding).
  const spotCentrePx = spot.sideInsetPx + spot.widthPx / 2;
  /** A wide device: the spot centred at the top of the stage, the head under it. */
  const above = profile.phoneLayout === "above";

  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const sync = () => section.style.setProperty("--stage-h", `${stage.offsetHeight}px`);
    sync();
    const observer = new ResizeObserver(sync);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={sectionRef}
      {...chapterAttr}
      className="relative"
      style={
        {
          "--stage-top": `${PHONE_STAGE.stickyTopPx}px`,
          // Window space a focused control in the text keeps clear of while the stage is pinned: the stage and 16 px.
          // (--stage-h: the stage's measured height, set by the effect above.)
          "--stage-clearance": `calc(var(--stage-top) + var(--stage-h, ${PHONE_STAGE.heightPx}px) + 16px)`,
        } as CSSProperties
      }
    >
      {props.before && <div className="pb-1">{props.before}</div>}
      {/* The backdrop: the page colour the text scrolls under. */}
      <div
        aria-hidden="true"
        className={`pointer-events-none -mx-6 bg-background ${PHONE_STAGE_CLASS.backdrop}`}
        style={{ height: `var(--stage-h, ${PHONE_STAGE.heightPx}px)` }}
      >
        {/* The glow behind the device, painted by the backdrop (the page-wide glow would be hidden by its fill and
            show an edge below it). As high as the stage, so it has faded out at both edges. */}
        <div className={`absolute inset-0 overflow-hidden ${GLOW_HIDDEN_CLASS}`}>
          <div
            className={`absolute inset-y-0 ${GLOW_COLOR_CLASS}`}
            style={
              {
                ...profile.glowVars("var(--accent)"),
                "--glow-falloff-mid-stop": PHONE_STAGE.glow.midStop,
                "--glow-falloff-far-stop": PHONE_STAGE.glow.farStop,
                width: PHONE_STAGE.glow.widthCss,
                // Centred on the spot ("above": the middle of the stage).
                [above || side === "left" ? "left" : "right"]: above
                  ? `calc(50% - ${PHONE_STAGE.glow.widthCss} / 2)`
                  : `calc(${spotCentrePx}px - ${PHONE_STAGE.glow.widthCss} / 2)`,
                background: GLOW_GRADIENT,
              } as CSSProperties
            }
          />
        </div>
        {/* Soft lower edge: the page colour fades out over the text scrolling under the stage. */}
        <div
          className="absolute inset-x-0 top-full bg-linear-to-b from-background to-transparent"
          style={{ height: PHONE_STAGE.edgePx }}
        />
      </div>
      {/* The stage: heading column and spot, no fill. */}
      {above ? (
        <div
          ref={stageRef}
          className={`-mx-6 flex flex-col px-6 ${PHONE_STAGE_CLASS.stage}`}
          style={{ minHeight: PHONE_STAGE.heightPx, marginTop: `calc(-1 * var(--stage-h, ${PHONE_STAGE.heightPx}px))` }}
        >
          {/* The head first in the DOM (as everywhere: heading, then the picture), drawn under the spot. Its children
              are the grid's items: the first (eyebrow or pill) shares the first row with the dots on the right, the
              rest (the heading) spans the row under it. */}
          <div className="order-2 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 pt-2 pb-4 [&>*]:col-start-1 [&>*:not(:first-child)]:col-span-2">
            {props.head}
            <ProgressDots
              count={props.screenCount}
              active={props.screenIndex}
              className="justify-end"
              style={{ gridColumn: 2, gridRow: 1 }}
            />
          </div>
          <Spot
            profile={profile}
            side={side}
            screenIndex={props.screenIndex}
            screen={props.screen}
            form="phone"
            ready={props.ready}
            eager={intro}
            className="order-1 shrink-0 self-center"
            style={{ width: spot.widthPx, height: spot.heightPx, marginTop: profile.phoneSpotTopPx ?? 0 }}
          />
        </div>
      ) : (
        <div
          ref={stageRef}
          className={`-mx-6 flex items-stretch justify-between gap-4 px-6 ${side === "left" ? "flex-row-reverse" : ""} ${PHONE_STAGE_CLASS.stage}`}
          style={{ minHeight: PHONE_STAGE.heightPx, marginTop: `calc(-1 * var(--stage-h, ${PHONE_STAGE.heightPx}px))` }}
        >
          <div className="flex min-w-0 flex-1 flex-col" style={{ maxWidth: PHONE_STAGE.headColumnPx }}>
            {props.phoneDots === "head" ? (
              <div className="my-auto py-4">
                {props.head}
                <ProgressDots count={props.screenCount} active={props.screenIndex} className="mt-5" />
              </div>
            ) : (
              <>
                <div className="my-auto pt-4">{props.head}</div>
                <ProgressDots count={props.screenCount} active={props.screenIndex} className="pb-5" />
              </>
            )}
          </div>
          <Spot
            profile={profile}
            side={side}
            screenIndex={props.screenIndex}
            screen={props.screen}
            form="phone"
            ready={props.ready}
            eager={intro}
            className="shrink-0 self-center"
            style={{ width: spot.widthPx, height: spot.heightPx }}
          />
        </div>
      )}
      <div className={`relative pt-4 pb-20 ${PHONE_STAGE_CLASS.textClearance}`}>{props.body}</div>
    </section>
  );
}
