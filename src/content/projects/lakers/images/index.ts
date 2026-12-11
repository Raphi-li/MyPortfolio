import festivalAward from "./digital-design-festival-2026.webp";
import youngInnovatorsAward from "./young-innovators-award-2026.webp";
import logo from "./logo.webp";
import screen1 from "./screens/s1-game.webp";
import screen2 from "./screens/s2-hub.webp";
import screen3 from "./screens/s3-style.webp";
import screen4 from "./screens/s4-fine.webp";
import screen5 from "./screens/s5-custom.webp";
import s1RightDesktop from "./stills/s1-right-desktop.webp";
import s1RightPhone from "./stills/s1-right-phone.webp";
import s2RightDesktop from "./stills/s2-right-desktop.webp";
import s2RightPhone from "./stills/s2-right-phone.webp";
import s2LeftDesktop from "./stills/s2-left-desktop.webp";
import s2LeftPhone from "./stills/s2-left-phone.webp";
import s3RightDesktop from "./stills/s3-right-desktop.webp";
import s3RightPhone from "./stills/s3-right-phone.webp";
import s4RightDesktop from "./stills/s4-right-desktop.webp";
import s4RightPhone from "./stills/s4-right-phone.webp";
import s4LeftDesktop from "./stills/s4-left-desktop.webp";
import s4LeftPhone from "./stills/s4-left-phone.webp";
import s5RightDesktop from "./stills/s5-right-desktop.webp";
import s5RightPhone from "./stills/s5-right-phone.webp";
import processWireframe from "./process-wireframe.webp";
import processLowfi from "./process-lowfi.webp";
import processPrototype from "./process-prototype.webp";
import type { ProjectImages } from "../../types";

// Screens: the team's coded prototype of the personal commentator in the Lakers app (cleared for publication by Raphi
// on 2026-12-10), 1206 x 2622, status bar 19:30. Stills: Blender renders of the burgundy iPhone with each screen
// (648 x 1324 desktop, 486 x 990 phone). Process stages: hand-drawn wireframe v2 (FigJam,
// cut to the screen inside the phone template: no bezel, status bar or home bar), low-fi screen in Figma, coded prototype.
// Alt texts and stage labels: content-autor (German written for Raphi's review).

export const images: ProjectImages = {
  card: logo,
  logo,
  // no hero photo: the cover shows the logo (card image)
  hero: [],
  gallery: [logo],
  screens: [
    {
      src: screen1,
      alt: {
        de: "Spielseite der Lakers-App, «Live · Lakers vs. Bern»: oben ein roter Button «Live-Audio-Kommentar – Für blinde und sehbehinderte Fans», darunter der Spielstand 2:1 im 2. Drittel bei 12:34 und der Live-Ticker mit einem Tor, einer Auswechslung und einer Strafe.",
        en: "Game screen of the Lakers app, ‘Live · Lakers vs. Bern’ (the app's labels are in German): at the top a red button ‘Live audio commentary – for blind and visually impaired fans’, below it the score 2:1 in the 2nd period at 12:34 and the live ticker with a goal, a substitution and a penalty.",
      },
      stills: {
        right: { desktop: s1RightDesktop, phone: s1RightPhone },
      },
    },
    {
      src: screen2,
      alt: {
        de: "Der Hub der Lakers-App: eine Karte zum nächsten Spiel, Lakers gegen Bern, mit Datum, Arena und «Ticket kaufen», darunter ein zu 65 % vollständiges Profil und die Einträge «Profil» und «Tickets» für Rollstuhlplätze und barrierefreie Sitzplätze.",
        en: "The Hub of the Lakers app, labelled in German: a card for the next game, Lakers vs. Bern, with date, arena and ‘Buy ticket’, below it a profile that is 65 % complete and the entries ‘Profile’ and ‘Tickets’ for wheelchair spaces and accessible seats.",
      },
      stills: {
        right: { desktop: s2RightDesktop, phone: s2RightPhone },
        left: { desktop: s2LeftDesktop, phone: s2LeftPhone },
      },
    },
    {
      src: screen3,
      alt: {
        de: "Seite «Persönlicher Kommentator»: Sprache Deutsch oder English, Stimme männlich oder weiblich – gewählt sind Deutsch und weiblich – und die Sprecherstile Normal, Mentor und Audiodeskription, wobei Audiodeskription ausgewählt ist.",
        en: "The ‘Personal commentator’ screen, labelled in German: language German or English, voice male or female – German and female are selected – and the speaker styles Normal, Mentor and Audio description, with Audio description selected.",
      },
      stills: {
        right: { desktop: s3RightDesktop, phone: s3RightPhone },
      },
    },
    {
      src: screen4,
      alt: {
        de: "Feineinstellung des Kommentators: Sprecherstil Audiodeskription ist gewählt, darunter die Option Benutzerdefiniert. Drei Regler stehen auf Sprachkomplexität «Mittel», Enthusiasmus «Maximal» und Stadion-Atmosphäre 75 %; darunter der Button «Live-Vorschau testen».",
        en: "The commentator's fine-tuning, labelled in German: the speaker style Audio description is selected, with the option Custom below it. Three sliders are set to language complexity ‘Medium’, enthusiasm ‘Maximum’ and stadium atmosphere 75 %; below them the button ‘Test live preview’.",
      },
      stills: {
        right: { desktop: s4RightDesktop, phone: s4RightPhone },
        left: { desktop: s4LeftDesktop, phone: s4LeftPhone },
      },
    },
    {
      src: screen5,
      alt: {
        de: "Sprecherstil «Benutzerdefiniert – Beschreibe deinen eigenen Kommentator» ist gewählt. Darunter ein Textfeld mit dem Beispiel «z.B. Ruhige Stimme, erklärt Regeln für Anfänger, fokussiert auf Defense…» und der Button «Speichern».",
        en: "The speaker style ‘Custom – describe your own commentator’ is selected (the app's labels are in German). Below it a text field with the example ‘e.g. calm voice, explains the rules for beginners, focuses on defence…’ and the button ‘Save’.",
      },
      stills: {
        right: { desktop: s5RightDesktop, phone: s5RightPhone },
      },
    },
  ],
  processStages: {
    stages: [
      {
        src: processWireframe,
        alt: {
          de: "Handgezeichnetes Wireframe der Seite «Persönlicher Kommentator»: die Stimmen Live, Technisch und Enthusiastisch und ein Schalter für Audiodeskription.",
          en: "Hand-drawn wireframe of the ‘Personal commentator’ screen, labelled in German: the voices Live, Technical and Enthusiastic and a switch for audio description.",
        },
        title: { de: "01 · Wireframe", en: "01 · Wireframe" },
        detail: { de: "Handgezeichnet, Version 2", en: "Hand-drawn, version 2" },
        width: 605,
        height: 1320,
      },
      {
        src: processLowfi,
        alt: {
          de: "Erstes Design in Figma auf Lakers-Rot: die Seite «Persönlicher Kommentator» mit den Sprecherstimmen Legendär, Technisch und Mentor.",
          en: "First design in Figma on Lakers red, labelled in German: the ‘Personal commentator’ screen with the commentator voices Legendary, Technical and Mentor.",
        },
        title: { de: "02 · Erstes Design", en: "02 · First design" },
        detail: { de: "Low-Fidelity-Prototyp in Figma", en: "Low-fidelity prototype in Figma" },
        width: 402,
        height: 874,
      },
      {
        src: processPrototype,
        alt: {
          de: "Programmierter Prototyp: die Seite «Persönlicher Kommentator» mit Sprache, Stimme und Sprecherstil, Audiodeskription ist gewählt.",
          en: "Coded prototype, labelled in German: the ‘Personal commentator’ screen with language, voice and speaker style, audio description selected.",
        },
        title: { de: "03 · Programmierter Prototyp", en: "03 · Coded prototype" },
        detail: { de: "High-Fidelity, läuft auf dem Handy", en: "High-fidelity, runs on the phone" },
        width: 405,
        height: 880,
      },
    ],
    caption: {
      de: "Vom handgezeichneten Wireframe über das erste Design in Figma zum programmierten Prototyp.",
      en: "From the hand-drawn wireframe to the first design in Figma to the coded prototype.",
    },
  },
};

// Award photos for the home Awards section (680 x 454, 3:2, small print on cheque/badges not legible).
export const festivalAwardPhoto = festivalAward;
export const youngInnovatorsAwardPhoto = youngInnovatorsAward;
