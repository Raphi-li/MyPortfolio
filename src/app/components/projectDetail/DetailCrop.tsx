// A detail crop at the end of a device chapter's text (Beratungsassistenz – SGKB, Figma 372:24095, handoff §5): the UI
// area the text talks about, at a size that can be read where the device's own display is too small to read. Desktop
// 480 × 210 (radius 16), phones the text width (342 × 150 at 390 px, radius 12); a 1 px hairline against the page.
// The crop is content (`images.crops[chapter]`), its alt text says what the German UI shows.
import { useLanguage } from "../../context/LanguageContext";
import type { DetailCrop as DetailCropData } from "../../../content/projects";

export function DetailCrop({ crop }: { crop: DetailCropData }) {
  const { lang } = useLanguage();
  return (
    <figure className="mt-5 lg:mt-7">
      <img
        loading="lazy"
        decoding="async"
        src={crop.src}
        alt={crop.alt[lang]}
        width={crop.width}
        height={crop.height}
        className="block w-full max-w-[480px] aspect-[480/210] object-cover rounded-[12px] lg:rounded-[16px] border border-black/10 dark:border-white/15"
      />
    </figure>
  );
}
