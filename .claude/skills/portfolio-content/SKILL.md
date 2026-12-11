---
name: portfolio-content
description: Content model and house style of raphi.li – project folder layout (meta, content, links, awards, images, index), the Project types, how to add a project to the list, German/English writing style, image rules and the public-site privacy rules. Load before writing or checking any portfolio content or project images.
user-invocable: false
---

# Portfolio content (raphi.li)

## Where content lives

| Path | What |
| --- | --- |
| `src/content/projects/types.ts` | The shape of a project: `ProjectMeta`, `ProjectContent`, `ProjectLinks`, `ProjectImages`, `Figure`, `Award`, `Localized<T> = { de; en }`, `TitledText = { title; desc }` |
| `src/content/projects/<id>/` | One folder per project: `meta.ts`, `content.ts`, `links.ts`, `awards.ts`, `images/` (+ `images/index.ts`), `index.ts` |
| `src/content/projects/index.ts` | `projects: Project[]` in display order – **first = featured**; import the new project and add it |
| `src/content/experience.ts`, `timeline.ts` | CV entries and the Experience timeline (awards appear there automatically) |
| `src/app/translations.ts` | UI strings DE + EN (not project content) |

The folder name equals `meta.id`, which is also the URL `/#/projects/<id>`. Use a short lowercase slug (`fishing`, `lakers`).

## Files of a project

- **`meta.ts`** – `id`, `title` (brand spelling), `tagline` {de,en}, `description` {de,en} (one sentence for the card), `category` {de,en}, `tags` (lowercase, reuse existing ones like `ui`, `ux`, `ecommerce`), `year` ("2025"), `color` (accent hex, from the project's brand), `stats` (2–3 short {de,en} badges, e.g. "High-Fidelity Prototyp").
- **`content.ts`** – `title`, `subtitle`, `charter` (what and for whom, the brief), optional `goal`, `process` / `result` / `testing` (string or a list of `{ title, desc }` – e.g. Discover/Define/Develop/Deliver), `highlight`, `reflection`. Sections left out are not rendered – leave them out rather than padding.
- **`links.ts`** – optional `prototype` (Figma proto link with `hide-ui=1`), `website`, `repo`.
- **`awards.ts`** – `Award[]` (`status: "won" | "nominated"`, title/result/date/description {de,en}, optional image, link); `[]` with the comment `// No awards yet.` if none.
- **`images/index.ts`** – imports the image files and exports `images: ProjectImages`: `card` (overview card), optional `logo`, `hero` (one = full width, several = grid), optional `processFigures` (Figure[]), optional `highlightFigure`, `gallery` (home carousel). `Figure = { src, alt, caption?: {de,en}, blend? }`.
- **`index.ts`** – `export const <id>: Project = { meta, content, links, images, awards };`

### Optional: 3D device page

A project gets the scroll story with a 3D device only when all three are set; without them (or with a device that isn't built yet) it keeps the standard detail page. Reference: `spryte`.

- **`meta.device`** – built: `"signage"` (the digital-signage totem) and `"iphone-orange"` (iPhone 18 Pro Max in Cosmic Orange – a recoloured third-party model, credited in `ATTRIBUTIONS.md`). `imac`, `macbook`, `iphone-black`, `iphone-burgundy` are reserved. Each device is one entry of the device registry (`src/app/components/device/devices.ts`).
- **`meta.crossing`** – optional, how the device changes sides between chapters: `"turn-front"` (default, SPRYTE: turns through the front, screens cross-fade) or `"spin-360"` (Migros: a full turn, the screen changes while the back faces the viewer). Each project page gets its own move.
- **`images.screens`** – `DeviceScreen[]`, the pictures for the display: `src` (signage: 1080 × 1920 WebP, 9:16; iPhone: 1206 × 2622 WebP), `alt` {de,en} (describes what is on the screen – read out in place of the 3D layer), `stills` (pre-rendered device pictures for loading / no WebGL), by side: `{ right?: { desktop, phone }, left?: {…} }`. Files in `images/device/<totem|phone>-<screen>-<right|left>-<desktop|phone>.webp`, transparent, no shadow: totem desktop 698 × 1400, phone 504 × 1011; iPhone desktop 648 × 1324, phone 486 × 990 (desktop ±28°, phones ±14°). `right` for every screen (also used under reduced motion), `left` only for screens shown on a left step.
- **`content.story`** – `StoryStep[]`, `{ chapter, screen: <index into images.screens> }`, in page order; chapters `"intro" | "charter" | "goal" | "result" | "reflection"` (SPRYTE) or `"intro" | "charter" | "reserve" | "pickup" | "result"` (chapter-block page). Swapping a screen is a one-line change here. Sides are not data: they alternate per step, starting right (intro R, charter L, goal R, …).

#### Chapter-block page (reference: `migros`)

Setting `content.chapters` switches a device page to the chapter-block layout (`DeviceStoryPage`): device chapters with sections in between (process, store concept, film + highlight, reflection ending). SPRYTE leaves it out and keeps its own layout.

- **`content.chapters`** – per device chapter after the intro: `{ eyebrow, title?, body: { de: string[], en: string[] } }` (body = paragraphs). Without `title` the eyebrow is the chapter's heading (the charter: eyebrow "Project Charter"; the lead statement above it is `content.charter`).
- **`content.headings`** – the section h2s that are project copy: `process`, `concept`, `film` (e.g. "From problem to idea."). The eyebrow words come from `translations.ts`.
- **`content.process`** – the numbered process tiles (01–04); **`content.testing`** becomes the last tile "Test": item 0 is the intro with an empty `title`, the other items are findings; an item with an empty `desc` is shown as a statement on its own (never repeat the title).
- **`content.concept`** – `Localized<TitledText[]>`, the store / service concept tiles, numbered 01… by the page.
- **`content.video`** – a film, poster only until the visitor clicks play: `title` (accessible name), `caption`, `duration` (ISO, "PT2M36S"), `durationLabel` ("2:36"), `poster` (import, 16:9 WebP) + `posterAlt` {de,en}, `src` (self-hosted MP4 under `public/media/<id>/`, URL "/media/<id>/…") or `embed` (youtube-nocookie fallback), `captions` (WebVTT tracks `{ lang, src, label }`; empty = no captions), optional `transcript` (`Localized<string[]>`, from the same tracks), `generated: true` while subtitles/transcript are machine-made and not yet reviewed by Raphi. On the chapter-block page the film sits in the dark highlight card next to `content.highlight`; `images.highlightFigure` is not used there.
- **`images.reflectionFigure`** – `Figure` beside the reflection at the page end (e.g. a film still with a caption). The page sets the reflection's first sentence as the lead; separate paragraphs with `"\n\n"`.

Reference projects: `spryte` (long case study with process/testing/result lists, device page), `migros` (chapter-block device page with film), `fishing` (short one, process figures with `blend`).

## House style

- **German first**, Swiss spelling: «ss» never «ß», quotation marks «…», inclusive forms where natural. Then **English** with the same meaning and structure (English uses ‘…’ or "…"), natural not literal.
- Voice: charter/goal/process in "wir" for team projects, "ich" for solo work; **highlight and reflection always first person, Raphi's own voice** – from his statements only.
- Concrete over generic: methods, numbers, decisions, what changed after testing. No marketing filler, no superlatives without evidence.
- Lengths like the existing projects: charter 3–5 sentences, each process step 1–3 sentences, highlight/reflection one paragraph.
- Brand and client names in their official spelling.

## Images

- WebP, quality ~82, max 2000 px wide (`cwebp -q 82 -resize 2000 0 in.png -o out.webp`, or the `quellen` script `to-webp.sh`). Logos may stay PNG/SVG.
- File names lowercase, hyphens, no spaces or umlauts (older projects have exceptions – don't rename them).
- Alt text (English, describes the content); captions DE + EN. `blend: true` only for cut-outs on white.

## Public-site rules

The site and the repo are public. No personal data of others (teammates by first name only, and only with their agreement), no e-mail addresses, no grades or lecturer feedback, no confidential client material without Raphi's explicit OK, credits for third-party images, every fact traceable to a source in the brief.

## Checklist (new project)

1. Folder `src/content/projects/<id>/` with the six parts; `meta.id` = folder name.
2. Import + entry in `src/content/projects/index.ts` at the agreed position.
3. Every `Localized` field has `de` and `en`.
4. Images exist, imported in `images/index.ts`, sizes OK.
5. `npm run typecheck` and `npm run build` pass; page `/#/projects/<id>` renders in DE/EN, light/dark, desktop/mobile.
