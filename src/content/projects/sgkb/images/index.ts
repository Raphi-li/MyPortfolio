import card from "./card.webp";
import logo from "./logo.svg";
import mascot from "./mascot.webp";
import screen1 from "./screens/s1.webp";
import screen2 from "./screens/s2.webp";
import screen3 from "./screens/s3.webp";
import screen4 from "./screens/s4.webp";
import screen5 from "./screens/s5.webp";
import s1RightDesktop from "./stills/s1-right-desktop.webp";
import s1Phone from "./stills/s1-front-phone.webp";
import s2RightDesktop from "./stills/s2-right-desktop.webp";
import s2LeftDesktop from "./stills/s2-left-desktop.webp";
import s2Phone from "./stills/s2-front-phone.webp";
import s3RightDesktop from "./stills/s3-right-desktop.webp";
import s3Phone from "./stills/s3-front-phone.webp";
import s4RightDesktop from "./stills/s4-right-desktop.webp";
import s4LeftDesktop from "./stills/s4-left-desktop.webp";
import s4Phone from "./stills/s4-front-phone.webp";
import s5RightDesktop from "./stills/s5-right-desktop.webp";
import s5Phone from "./stills/s5-front-phone.webp";
import cropCharter from "./crops/charter.webp";
import cropAfter from "./crops/after.webp";
import cropHandout from "./crops/handout.webp";
import cropResult from "./crops/result.webp";
import beforePrepare from "./compare/before-prepare.webp";
import afterPrepare from "./compare/after-prepare.webp";
import beforeClarify from "./compare/before-clarify.webp";
import afterFollowUp from "./compare/after-followup.webp";
import { comparisonText, cropAlt, screenAlt } from "./texts";
import type { ProjectImages } from "../../types";

// Prototype screens of the team's coded Beratungsassistenz for St.Galler Kantonalbank (SGKB), cleared for publication by
// Raphi on 2026-12-10: prototype screens, bank branding, mascot, handout and folder pages. All case data is invented
// (Familie Meier, adviser "Lea"); the handout's photos are AI-generated placeholders from the prototype.
// screens/: laptop display textures, 1440 x 932 (the 2880 x 1864 originals are 2x the weight for no visible gain: the
//   display is drawn about 500 px wide). Top 64 px = black strip beside the notch, the aspect 1.545 matches the GLB UVs.
// stills/: Blender renders of the MacBook Pro 16 with each screen, transparent, 1368 x 1042 desktop (right = yaw -18,
//   left = yaw +18); phone = front view, 600 x 458, the same file for both sides.
// crops/: detail crops of the screens at 2x, 960 x 420 (box 480 x 210; chapters 4 and 5 show the UI at 77 %).
// compare/: before (first prototype, Nov 2026) and after (current build), 944 x 590 (box 472 x 295).
// card.webp: the laptop with screen 1 on a soft #008751 glow (transparent). logo.svg: the St.Galler Kantonalbank logo
//   (square outline, chevron), traced as a vector from Raphi's 155 x 161 px file (2026-12-11), green #00914A as measured
//   there; the white inside the square is part of the file. mascot.webp: the prototype's mascot still, transparent, trimmed to
//   the figure (268 x 393 of the 480 x 600 still) so that its box height is the figure's height (handoff §5: 72 / 130 / 87 px).
// Alt texts, captions and terms: content-autor (texts.ts).

export const images: ProjectImages = {
  card,
  logo,
  // the bank's square mark on white: inset so that the square's corners stay clear of the circle in the home grid
  logoInset: 20,
  // no hero photo: the page's device story is the cover
  hero: [],
  gallery: [card],
  screens: [
    { src: screen1, alt: screenAlt[0], stills: { right: { desktop: s1RightDesktop, phone: s1Phone } } },
    {
      src: screen2,
      alt: screenAlt[1],
      stills: {
        right: { desktop: s2RightDesktop, phone: s2Phone },
        left: { desktop: s2LeftDesktop, phone: s2Phone },
      },
    },
    { src: screen3, alt: screenAlt[2], stills: { right: { desktop: s3RightDesktop, phone: s3Phone } } },
    {
      src: screen4,
      alt: screenAlt[3],
      stills: {
        right: { desktop: s4RightDesktop, phone: s4Phone },
        left: { desktop: s4LeftDesktop, phone: s4Phone },
      },
    },
    { src: screen5, alt: screenAlt[4], stills: { right: { desktop: s5RightDesktop, phone: s5Phone } } },
  ],
  crops: {
    charter: { src: cropCharter, alt: cropAlt.charter, width: 960, height: 420 },
    after: { src: cropAfter, alt: cropAlt.after, width: 960, height: 420 },
    handout: { src: cropHandout, alt: cropAlt.handout, width: 960, height: 420 },
    result: { src: cropResult, alt: cropAlt.result, width: 960, height: 420 },
  },
  comparison: {
    figures: [
      { src: beforePrepare, label: "before", term: "Gespräch vorbereiten", width: 944, height: 590, ...comparisonText.figures[0] },
      { src: afterPrepare, label: "after", term: "Gespräch vorbereiten", width: 944, height: 590, ...comparisonText.figures[1] },
      { src: beforeClarify, label: "before", term: "Gemeinsam klären", width: 944, height: 590, ...comparisonText.figures[2] },
      { src: afterFollowUp, label: "after", term: "Gespräch nachbereiten", width: 944, height: 590, ...comparisonText.figures[3] },
    ],
    caption: comparisonText.caption,
  },
  mascot: { src: mascot, width: 268, height: 393 },
};
