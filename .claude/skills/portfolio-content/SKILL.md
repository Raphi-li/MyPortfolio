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

The folder name equals `meta.id`, which is also the URL `/#/projects/<id>`. Use a short lowercase slug (`sgkb`, `lakers`).

## Files of a project

- **`meta.ts`** – `id`, `title` (brand spelling), `tagline` {de,en}, `description` {de,en} (one sentence for the card), `category` {de,en}, `tags` (lowercase, reuse existing ones like `ui`, `ux`, `ecommerce`), `year` ("2025"), `color` (accent hex, from the project's brand), `stats` (2–3 short {de,en} badges, e.g. "High-Fidelity Prototyp").
- **`content.ts`** – `title`, `subtitle`, `charter` (what and for whom, the brief), optional `goal`, `process` / `result` / `testing` (string or a list of `{ title, desc }` – e.g. Discover/Define/Develop/Deliver), `highlight`, `reflection`. Sections left out are not rendered – leave them out rather than padding.
- **`links.ts`** – optional `prototype` (Figma proto link with `hide-ui=1`), `website`, `repo`.
- **`awards.ts`** – `Award[]` (`status: "won" | "nominated"`, title/result/date/description {de,en}, optional image, link); `[]` with the comment `// No awards yet.` if none.
- **`images/index.ts`** – imports the image files and exports `images: ProjectImages`: `card` (overview card), optional `logo` (the app icon in the home Projects grid; `logoFill: true` when it is a full-bleed icon that fills its circle; `logoInset` (% per side, default 14) when a mark needs more room, e.g. SGKB's square logo at 20), `hero` (one = full width, several = grid), optional `processFigures` (Figure[]), optional `highlightFigure`, `gallery` (home carousel). `Figure = { src, alt, caption?: {de,en}, blend? }`.
- **`index.ts`** – `export const <id>: Project = { meta, content, links, images, awards };`

### Optional: 3D device page

A project gets the scroll story with a 3D device only when all three are set; without them (or with a device that isn't built yet) it keeps the standard detail page. Reference: `spryte`.

- **`meta.device`** – built: `"signage"` (the digital-signage totem), `"iphone-orange"` (iPhone 18 Pro Max in Cosmic Orange – a recoloured third-party model), `"iphone-burgundy"` (the same model in its original colour) and `"macbook"` (MacBook Pro 16 – third-party model "MacBook Pro M3 16 inch 2024" by jackbaeten, CC BY 4.0, modified; landscape, with a lid that opens and closes). Third-party models are credited in `ATTRIBUTIONS.md` and, where the licence asks for a visible credit, on the page (`content.credits`). `imac`, `iphone-black` are reserved. Each device is one entry of the device registry (`src/app/components/device/devices.ts`).
- **`meta.crossing`** – optional, how the device changes sides between chapters: `"turn-front"` (default, SPRYTE: turns through the front, screens cross-fade), `"spin-360"` (Migros: a full turn, the screen changes while the back faces the viewer), `"puck-slide"` (SCRJ Lakers: tips back flat and slides across) or `"lid-close"` (SGKB, laptop only: closes its lid while it changes sides, hard screen cut while shut). Each project page gets its own move.
- **`images.screens`** – `DeviceScreen[]`, the pictures for the display: `src` (signage: 1080 × 1920 WebP, 9:16; iPhone: 1206 × 2622 WebP), `alt` {de,en} (describes what is on the screen – read out in place of the 3D layer), `stills` (pre-rendered device pictures for loading / no WebGL), by side: `{ right?: { desktop, phone }, left?: {…} }`. Files in `images/device/<totem|phone>-<screen>-<right|left>-<desktop|phone>.webp`, transparent, no shadow: totem desktop 698 × 1400, phone 504 × 1011; iPhone desktop 648 × 1324, phone 486 × 990 (desktop ±28°, phones ±14°). `right` for every screen (also used under reduced motion), `left` only for screens shown on a left step.
- **`content.story`** – `StoryStep[]`, `{ chapter, screen: <index into images.screens> }`, in page order; chapters `"intro" | "charter" | "goal" | "result" | "reflection"` (SPRYTE) or, on a chapter-block page, `"intro" | "charter" | <two chapters> | "result"` with `"reserve"` / `"pickup"` (Migros), `"commentator"` / `"tuning"` (Lakers) or `"after"` / `"handout"` (SGKB). Swapping a screen is a one-line change here. Sides are not data: they alternate per step, starting right (intro R, charter L, goal R, …).

#### Chapter-block page (reference: `migros`)

Setting `content.chapters` switches a device page to the chapter-block layout (`DeviceStoryPage`): device chapters with sections in between (process, store concept, film + highlight, reflection ending). SPRYTE leaves it out and keeps its own layout.

- **`content.chapters`** – per device chapter after the intro: `{ eyebrow, title?, body: { de: string[], en: string[] } }` (body = paragraphs). Without `title` the eyebrow is the chapter's heading (the charter: eyebrow "Project Charter"; the lead statement above it is `content.charter`).
- **`content.headings`** – the section h2s that are project copy: `process`, `concept`, `film`, `awards` (e.g. "From problem to idea." – headings end with a full stop). The eyebrow words come from `translations.ts` (override with `content.eyebrows`).
- **`content.process`** – the numbered process tiles (01–04); **`content.testing`** becomes the last tile "Test": item 0 is the intro with an empty `title`, the other items are findings; an item with an empty `desc` is shown as a statement on its own (never repeat the title).
- **`content.concept`** – `Localized<TitledText[]>`, the store / service concept tiles, numbered 01… by the page.
- **`content.video`** – a film, poster only until the visitor clicks play: `title` (accessible name), `caption`, `duration` (ISO, "PT2M36S"), `durationLabel` ("2:36"), `poster` (import, 16:9 WebP) + `posterAlt` {de,en}, `src` (self-hosted MP4 under `public/media/<id>/`, URL "/media/<id>/…") or `embed` (youtube-nocookie fallback), `captions` (WebVTT tracks `{ lang, src, label }`; empty = no captions), optional `transcript` (`Localized<string[]>`, from the same tracks), `generated: true` while subtitles/transcript are machine-made and not yet reviewed by Raphi. On the chapter-block page the film sits in the dark highlight card next to `content.highlight`; `images.highlightFigure` is not used there.
- **`images.reflectionFigure`** – `Figure` beside the reflection at the page end (e.g. a film still with a caption). The page sets the reflection's first sentence as the lead; separate paragraphs with `"\n\n"`.
- **`content.eyebrows`** – project copy that replaces a section's default eyebrow word, e.g. `concept: { de: "Konzept", en: "Concept" }` instead of "Filialkonzept"; `test` renames the process row's test tile (SGKB: `{ de: "Test", en: "Testing" }`). **`content.wideTestTile`** – `true` makes the Test tile wider than steps 01–04 (long test text; Lakers, SGKB). **`content.showAwards`** – the project's awards as a block after the result chapter (Lakers).
- **`images.crops`** – detail crops under a device chapter's text, by chapter (`{ charter, after, handout, result }` on SGKB): `DetailCrop = { src, alt {de,en}, width, height }`, the UI area the text talks about at readable size where the device's display is too small (laptop). 2× WebP, 960 × 420 (box 480 × 210 desktop, 342 × 150 phone). The alt names the UI words it shows.
- **`images.comparison`** – before/after pairs in one tinted panel under the process tiles: `{ figures: ComparisonFigure[], caption {de,en} }`, two per row, before left. `ComparisonFigure = { src, alt {de,en}, label: "before" | "after"` (the pill; words from `translations.ts`)`, term` (the screen's name as the UI shows it, German in both languages, rendered in quotes with `lang="de"`)`, caption {de,en}, width, height }`. 944 × 590 WebP (box 472 × 295). The panel caption says when the change happened (and, for invented case data, that it is invented).
- **`images.mascot`** – `{ src, width, height }`, a decorative still (transparent WebP, trimmed to the figure: the page sizes it by its height) the page places itself and shows with `alt=""` (SGKB: on the handout heading and the concept tile row).
- **`content.credits`** – `Credit[]` = `{ text {de,en}, href? }`, small credit lines at the end of the page (e.g. a CC BY 4.0 3D model: "3D model: <title> by <author> (CC BY 4.0), modified." with a link to the work).
- On SGKB, alt texts and captions live in `images/texts.ts` (content-autor), imported by `images/index.ts` (media), so text and image files have separate owners. For German UI in screenshots the English alt says "labelled in German" and quotes the German terms, with a translation in brackets where it helps.

Reference projects (in display order): `migros` (chapter-block device page with film), `lakers` (chapter-block page with process stages, film and awards block), `sgkb` (chapter-block page on the laptop: detail crops, before/after comparison, mascot, page credits; no highlight, no film), `spryte` (long case study with process/testing/result lists, device page with its own layout). `fishing` is archived: still in the repo (short one, process figures with `blend`), not in the projects list.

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
