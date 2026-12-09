import fruitDude from "./Fruit_Dude.png";
import grouppic from "./Grouppic.webp";
import screen1 from "./screen-1.webp";
import screen2 from "./screen-2.webp";
import screen3 from "./screen-3.webp";
import screen4 from "./screen-4.webp";
import logo from "./Spryte_Logo.png";
import userFlow from "./UserFlow.webp";
import archiveLeftDesktop from "./device/totem-archive-left-desktop.webp";
import archiveLeftPhone from "./device/totem-archive-left-phone.webp";
import archiveRightDesktop from "./device/totem-archive-right-desktop.webp";
import archiveRightPhone from "./device/totem-archive-right-phone.webp";
import gameLeftDesktop from "./device/totem-game-left-desktop.webp";
import gameLeftPhone from "./device/totem-game-left-phone.webp";
import gameRightDesktop from "./device/totem-game-right-desktop.webp";
import gameRightPhone from "./device/totem-game-right-phone.webp";
import startRightDesktop from "./device/totem-start-right-desktop.webp";
import startRightPhone from "./device/totem-start-right-phone.webp";
import statsRightDesktop from "./device/totem-stats-right-desktop.webp";
import statsRightPhone from "./device/totem-stats-right-phone.webp";
import type { ProjectImages } from "../../types";

export const images: ProjectImages = {
  card: fruitDude,
  logo,
  hero: [screen1, screen2, screen3, screen4],
  processFigures: [
    {
      src: userFlow,
      alt: {
        de: "User Flow von SPRYTE: «Scan» führt vom Standard-Bildschirm zum Start-Bildschirm, «Log out» zurück. «Start» führt zum Game-Bildschirm, «Done» dort zurück zum Standard-Bildschirm. «Info» öffnet den Info-Bildschirm von Standard, Start und Game aus, «Stats» den Statistik-Bildschirm von Start und Game aus; «Done» führt jeweils zurück.",
        en: "SPRYTE user flow: ‘Scan’ leads from the Standard screen to the Start screen, ‘Log out’ back. ‘Start’ leads to the Game screen; ‘Done’ there returns to the Standard screen. ‘Info’ opens the Info screen from Standard, Start and Game; ‘Stats’ opens the Stats screen from Start and Game; ‘Done’ returns from both.",
      },
    },
  ],
  highlightFigure: {
    src: grouppic,
    alt: { de: "Teampräsentation", en: "Team presentation" },
    caption: { de: "Präsentation vor UX-Experten", en: "Presentation to UX experts" },
  },
  gallery: [screen2, screen3, fruitDude],
  // The totem's display. Which chapter shows which screen lives in content.ts `story` – swapping a screen is a one-line change there.
  screens: [
    // 0 Start
    {
      src: screen1,
      alt: {
        de: "Startbildschirm von SPRYTE: der Schriftzug «SPRYTE», darunter «Place your pixels», ein grosser Start-Knopf zwischen Info- und Statistik-Knopf, «log out» und das Maskottchen Fruit Dude auf grün-gelbem Pixelhintergrund.",
        en: "SPRYTE start screen: the SPRYTE wordmark, ‘Place your pixels’ below it, a large Start button between the info and statistics buttons, ‘log out’ and the Fruit Dude mascot on a green and yellow pixel background.",
      },
      stills: {
        right: { desktop: startRightDesktop, phone: startRightPhone },
      },
    },
    // 1 Archive
    {
      src: screen4,
      alt: {
        de: "Archiv-Bildschirm von SPRYTE: unter dem Titel «Archive» ein grosses, gemeinsam gemaltes Pixelbild aus unzähligen kleinen Motiven; unten der Fruit Dude mit der Sprechblase «Scroll through our Art Archive!».",
        en: "SPRYTE archive screen: below the heading ‘Archive’, a large collective pixel picture made of countless small motifs; at the bottom, the Fruit Dude says ‘Scroll through our Art Archive!’.",
      },
      stills: {
        right: { desktop: archiveRightDesktop, phone: archiveRightPhone },
        left: { desktop: archiveLeftDesktop, phone: archiveLeftPhone },
      },
    },
    // 2 Statistics
    {
      src: screen3,
      alt: {
        de: "Statistik-Bildschirm von SPRYTE: «Your statistics» mit gesetzten Pixeln, Lieblingsfarbe, längster Serie, gespielten Tagen und Gesamtrang, darunter ein Podest der Rangliste mit den ersten drei, ein QR-Code zum Archiv, der Fruit Dude und ein Done-Knopf.",
        en: "SPRYTE statistics screen: ‘Your statistics’ with pixels placed, favorite color, longest streak, days played and overall rank; below, a leaderboard podium for the top three, a QR code to the archive, the Fruit Dude and a Done button.",
      },
      stills: {
        right: { desktop: statsRightDesktop, phone: statsRightPhone },
      },
    },
    // 3 Pixel canvas
    {
      src: screen2,
      alt: {
        de: "Spielbildschirm von SPRYTE: oben fünf Coins, darunter die gemeinsame Pixel-Leinwand mit farbigen Flächen rund um ein noch leeres weisses Feld, dann «28 days left» und ein Done-Knopf zwischen Info- und Statistik-Knopf.",
        en: "SPRYTE game screen: five coins at the top, the shared pixel canvas with colored areas around a still empty white field, then ‘28 days left’ and a Done button between the info and statistics buttons.",
      },
      stills: {
        right: { desktop: gameRightDesktop, phone: gameRightPhone },
        left: { desktop: gameLeftDesktop, phone: gameLeftPhone },
      },
    },
  ],
};
