# raphi.li — Portfolio

Personal portfolio of Raphaël Seiler, BSc Digital Design student at the OST (Ostschweizer Fachhochschule). It shows projects, awards and a CV. Live at [raphi.li](https://raphi.li).

## Features

- **One page** (`/#/`) with the sections Hero (with the 3D character), Projects (app grid), About me, Awards, Experience (CV timeline: education, work and awards), Hobbies and Contact — a chat-style form that sends via [Formspree](https://formspree.io) (no email address on the site) and social links
- Floating navigation: logo, language / theme switch and a glass menu pill; `/#/projects`, `/#/experience`, `/#/contact` (and `/#/me`, `/#/awards`, `/#/hobbies`) open the page at that section
- **Case-study page** per project (`/#/projects/<id>`)
- **Accessibility** statement page
- German / English toggle and light / dark mode (both remembered per visitor)

## Tech stack

React 18 · TypeScript · Vite · Tailwind CSS 4 · React Router (hash router) · Motion / GSAP for animation · three.js for the 3D character · shadcn/ui + Radix primitives

## Getting started

```bash
npm install
npm run dev        # dev server
npm run typecheck  # TypeScript check (run before deploying)
npm run build      # production build into dist/
```

## Project structure

```
src/
├── app/
│   ├── pages/          Home (the one-pager), ProjectDetail, Accessibility
│   ├── components/     Layout, sections/ (one file per section of the one-pager), onepager/ (section wrapper),
│   │                   shell/ (logo, pills, section routing), character/ (3D character), ui/ (shadcn)
│   ├── context/        LanguageContext (DE/EN)
│   ├── translations.ts UI texts in German and English
│   └── routes.ts
├── content/            all content, independent of the design
│   ├── projects/       one folder per project (see below)
│   ├── experience.ts   CV entries
│   └── timeline.ts     CV entries + awards, as shown in the Experience section
├── assets/             images that are not tied to a project (home photo, logo)
└── styles/
```

### Project content

Every project lives in `src/content/projects/<id>/` and has the same files:

| File | Purpose |
|---|---|
| `meta.ts` | overview card: title, tagline, category, year, colors, stats |
| `content.ts` | case-study text (charter, goal, process, result, testing, highlight, reflection), German and English |
| `links.ts` | Figma prototype, website, repo — all optional |
| `awards.ts` | awards won with this project (an empty list if none) |
| `images/` | image files, plus `index.ts` that says what each image is for (card, logo, hero, figures, carousel) |
| `index.ts` | puts the files together into one `Project` |

The shape is defined in `src/content/projects/types.ts`. Optional sections left out of `content.ts` are simply not shown on the page.

**Add a project**

1. Copy an existing project folder and rename it (the folder name should match `meta.id`; it becomes the URL `/#/projects/<id>`).
2. Edit `meta.ts`, `content.ts`, `links.ts`, `awards.ts` and replace the images.
3. Import it and add it to the `projects` array in `src/content/projects/index.ts`. The first entry is the featured project.

Awards appear automatically in the Awards section and in the Experience timeline of the home page.

**Archive a project:** remove its import and its entry from the `projects` array and keep the folder. It then leaves the Projects grid, the "Next project" chain and the awards; its address shows "Project not found." (Helvetic Fishing Co. is archived this way, `src/content/projects/fishing/`.)

**Images:** use WebP where possible and keep photos under about 2000 px wide (`cwebp -q 82 -resize 2000 0 in.png -o out.webp`).

## Deployment

The site is hosted on **GitHub Pages** at the custom domain raphi.li (`public/CNAME`, DNS at Hostpoint). Every merge to `main` is deployed by GitHub Actions (`.github/workflows/deploy.yml`: typecheck → build → Pages); pull requests run the same checks without deploying (`ci.yml`). `npm run deploy` (gh-pages branch) is no longer used.

Earlier design versions (Apple, Google, own look) are kept as git tags `archive/<branch-name>`; `main` is the base branch for pull requests.

## Working with the agents

The repo carries its own Claude Code agent team (`.claude/`), so it works the same on every device. Open the project in Orca (or run `claude` in the repo) and talk to **Portfolio-Lead**:

- `/projekt-aufnehmen <name> <sources>` – add a project from OneDrive files, Figma/FigJam, Miro, GitHub repos or websites.
- `/aufgabe <change>` – any other change: design, feature, fix, text, CV.

Each task runs in its own Orca worktree with a Task-Lead and the specialists `projekt-kurator`, `content-autor`, `media`, `design`, `frontend`, `a11y`, `qa` and `release`; it ends as a pull request with checks, and goes live when Raphi says "merge". Models: Fable where the provider has it, otherwise Opus (`.claude/settings.json`); `media`/`qa` on Sonnet, `release` on Haiku. Details: `.claude/CLAUDE.md`.

First time on a device: accept the trust dialog, approve the project MCP servers (Miro, Playwright), run `/mcp` and sign in to Miro, make sure the Figma plugin is connected, and install `ffmpeg` (`brew install ffmpeg`) for video stills.

## Licenses

UI primitives from [shadcn/ui](https://ui.shadcn.com/) under the [MIT license](https://github.com/shadcn-ui/ui/blob/main/LICENSE.md). See `ATTRIBUTIONS.md`.
