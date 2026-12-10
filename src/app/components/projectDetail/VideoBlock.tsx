// The film on a project page (handoff §6, Figma "Video block" 222:9812): a poster with a play button until the visitor
// clicks it. Nothing of the video – no <video>, no <iframe>, no request to the file or a video host – exists before
// the click. The click mounts the native player (self-hosted MP4 with WebVTT subtitles, the page language as the
// default track) or, as the fallback, the privacy-enhanced YouTube player, starts it (the click is the user gesture,
// sound on) and moves the focus to it. Below: the caption and, where there are subtitles, the transcript.
import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Captions, ChevronDown, Play } from "lucide-react";
import type { ProjectVideo } from "../../../content/projects";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../translations";
import { muted, strong } from "./shared";

export interface VideoBlockProps {
  video: ProjectVideo;
  /**
   * "page": on the page – full column width (1056 × 594 on desktop, radius 28; 342 × 192 on a phone, radius 18).
   * "card": the figure of the dark highlight card (560 × 315, radius 20); caption and transcript in the card's colours.
   */
  variant?: "page" | "card";
  className?: string;
}

/** An ISO 8601 duration ("PT2M36S") spoken out ("2 minutes 36 seconds"); undefined if it can't be read. */
function spokenDuration(iso: string, words: Record<"h" | "m" | "s", [one: string, other: string]>) {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)(?:\.\d+)?S)?$/.exec(iso.trim());
  if (!match) return undefined;
  const parts = (["h", "m", "s"] as const).flatMap((unit, i) => {
    const n = Number(match[i + 1] ?? 0);
    return n > 0 ? [`${n} ${n === 1 ? words[unit][0] : words[unit][1]}`] : [];
  });
  return parts.length > 0 ? parts.join(" ") : undefined;
}

const chip = "pointer-events-none absolute rounded-full bg-black/60 px-2.5 py-1 text-xs lg:text-sm font-medium text-white tabular-nums";

export function VideoBlock({ video, variant = "page", className = "" }: VideoBlockProps) {
  const { lang } = useLanguage();
  const t = translations[lang].projectDetail;
  const [playing, setPlaying] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);

  const card = variant === "card";
  const title = video.title[lang];
  const canPlay = !!(video.src || video.embed);
  const captions = video.captions;
  const transcript = captions.length > 0 ? video.transcript?.[lang] : undefined;
  const duration =
    spokenDuration(video.duration, {
      h: [t.durationHour, t.durationHours],
      m: [t.durationMinute, t.durationMinutes],
      s: [t.durationSecond, t.durationSeconds],
    }) ?? video.durationLabel;
  // Keyboard focus on the poster button or the player: an outline around the frame (outside its clipping, kept in
  // forced colours). #4da6ff on the dark card (6.6:1 against #1D1D1F), #0066cc on the page.
  const frameFocus = card
    ? "has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#4da6ff]"
    : "has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-[#0066cc]";

  // WebKit ignores the `default` attribute of <track>: once the tracks are known, show the page language's subtitles
  // unless a track is already showing (the visitor's own choice or the browser's default).
  const showPageSubtitles = () => {
    const tracks = videoRef.current ? Array.from(videoRef.current.textTracks) : [];
    if (tracks.some((track) => track.mode === "showing")) return;
    const own = tracks.find((track) => track.language === lang);
    if (own) own.mode = "showing";
  };

  // Mount the player inside the click handler (flushSync) so that play() runs within the user gesture: browsers allow
  // playback with sound only then. The poster button is gone afterwards, so the focus moves to the player.
  const start = () => {
    flushSync(() => setPlaying(true));
    const player = videoRef.current;
    if (player) {
      player.focus();
      void player.play().catch(() => {
        // Playback refused (e.g. no supported format): the native controls stay, the visitor can retry there.
      });
    } else {
      frameRef.current?.focus();
    }
  };

  const radius = card ? "rounded-[20px]" : "rounded-[18px] lg:rounded-[28px]";
  const inset = card ? "bottom-3 lg:bottom-4" : "bottom-3 lg:bottom-6";
  const left = card ? "left-3 lg:left-4" : "left-3 lg:left-6";
  const right = card ? "right-3 lg:right-4" : "right-3 lg:right-6";
  const playSize = card ? "size-14 lg:size-[72px]" : "size-14 lg:size-[88px]";
  const iconSize = card ? "size-5 lg:size-6" : "size-5 lg:size-7";

  return (
    <div className={className}>
      <figure>
        <div className={`relative aspect-video w-full overflow-hidden bg-black ${radius} ${frameFocus}`}>
          {playing && video.src ? (
            <video
              ref={videoRef}
              controls
              playsInline
              preload="metadata"
              poster={video.poster}
              src={video.src}
              aria-label={title}
              onLoadedMetadata={showPageSubtitles}
              className="absolute inset-0 h-full w-full bg-black focus:outline-hidden"
            >
              {captions.map((track) => (
                <track
                  key={track.lang}
                  kind="subtitles"
                  srcLang={track.lang}
                  label={track.label[lang]}
                  src={track.src}
                  default={track.lang === lang}
                />
              ))}
            </video>
          ) : playing && video.embed ? (
            <iframe
              ref={frameRef}
              src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(video.embed.id)}?autoplay=1&rel=0&hl=${lang}&cc_lang_pref=${lang}${
                captions.length > 0 ? "&cc_load_policy=1" : ""
              }`}
              title={title}
              // autoplay: the iframe is created by the visitor's click, which starts the film there too.
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
          ) : (
            <>
              <img
                src={video.poster}
                alt={video.posterAlt[lang]}
                width={1600}
                height={900}
                loading="lazy"
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover"
              />
              {canPlay && (
                <button
                  type="button"
                  onClick={start}
                  aria-label={`${t.playFilm}: ${title}, ${duration}`}
                  className="group absolute inset-0 flex cursor-pointer items-center justify-center focus:outline-hidden"
                >
                  <span
                    className={`flex items-center justify-center rounded-full bg-white/94 text-[#1d1d1f] shadow-[var(--shadow-lg)] transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${playSize}`}
                  >
                    <Play className={`${iconSize} translate-x-[2px]`} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                  </span>
                </button>
              )}
              {/* The chips repeat what the caption says: decoration on the poster. The subtitles themselves are chosen
                  in the native player. */}
              <span aria-hidden="true" className={`${chip} ${inset} ${left}`}>
                {video.durationLabel}
              </span>
              {captions.length > 0 && (
                <span aria-hidden="true" className={`${chip} ${inset} ${right} inline-flex items-center gap-1.5`}>
                  <Captions className="size-3.5 lg:size-4" strokeWidth={2} />
                  {captions.map((track) => track.lang.toUpperCase()).join(" · ")}
                </span>
              )}
            </>
          )}
        </div>
        <figcaption className={card ? "mt-3 text-[13px] leading-[1.5] text-[#a1a1a6]" : `mt-3 text-sm leading-[1.5] ${muted}`}>
          {video.caption[lang]}
        </figcaption>
      </figure>
      {transcript && transcript.length > 0 && (
        <details className="group/transcript mt-3">
          <summary
            className={`inline-flex cursor-pointer list-none items-center [&::-webkit-details-marker]:hidden gap-1.5 rounded-lg px-2 py-1 -mx-2 text-sm font-medium focus:outline-hidden focus-visible:ring-2 ${
              card ? "text-[#f5f5f7] focus-visible:ring-[#4da6ff]" : `${strong} focus-visible:ring-[#0066cc]`
            }`}
          >
            {t.transcript}
            <ChevronDown
              className="size-4 transition-transform duration-200 group-open/transcript:rotate-180 motion-reduce:transition-none"
              aria-hidden="true"
            />
          </summary>
          {/* Size and colour on the <p> itself: the base style of <p> (theme.css) would override inherited ones. */}
          <div className="mt-2 space-y-3">
            {transcript.map((paragraph, i) => (
              <p key={i} className={`text-sm leading-relaxed ${card ? "text-[#d2d2d7]" : muted}`}>
                {paragraph}
              </p>
            ))}
          </div>
        </details>
      )}
    </div>
  );
}
