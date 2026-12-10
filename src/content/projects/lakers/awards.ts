import type { Award } from "../types";
import { festivalAwardPhoto, youngInnovatorsAwardPhoto } from "./images";

export const awards: Award[] = [
  {
    id: "ddf-2026",
    status: "won",
    title: { de: "Digital Design Festival 2026", en: "Digital Design Festival 2026" },
    result: { de: "3. Platz", en: "3rd Place" },
    detail: { de: "Publikumsvoting", en: "Audience vote" },
    date: { de: "13. Juli 2026", en: "July 13, 2026" },
    description: {
      de: "Preis der Projektausstellung des BSc Digital Design an der OST, vergeben per Publikumsvoting. Gemeinsam mit Francisco, Aaron und Andri.",
      en: "Prize at the BSc Digital Design project exhibition at OST, decided by audience voting. Together with Francisco, Aaron and Andri.",
    },
    image: festivalAwardPhoto,
    imageAlt: {
      de: "Drei Personen stehen auf einer Bühne, zwei halten eine grüne Auszeichnung. Hinter ihnen die Projektion «Platz 3. Lakers Live-Audio-Kommentar» mit Screens des Prototyps und einem Plakat «Das Spiel für alle».",
      en: "Three people stand on a stage, two of them holding a green award. Behind them a projection in German reading ‘3rd place – Lakers live audio commentary’, with screens of the prototype and a poster reading ‘The game for everyone’.",
    },
    link: "https://www.ost.ch/de/studium/informatik/bachelor-digital-design/projektausstellung-am-13-juli-2026-1",
  },
  {
    id: "yia-2026",
    status: "won",
    title: { de: "Young Innovators Award 2026", en: "Young Innovators Award 2026" },
    // The Awards section splits the result at " · " (place, then category).
    result: { de: "3. Platz · Kategorie «Golden Idea»", en: "3rd Place · Category “Golden Idea”" },
    date: { de: "11. November 2026", en: "November 11, 2026" },
    description: {
      de: "3. Platz in der Kategorie «Golden Idea» des Young Innovators Award der OST, mit dem Anwendungsprojekt 3. Preisverleihung in der Aula, Campus Rapperswil-Jona.",
      en: "3rd place in the “Golden Idea” category of OST's Young Innovators Award, with Application Project 3. Award ceremony at the Aula, Campus Rapperswil-Jona.",
    },
    image: youngInnovatorsAwardPhoto,
    imageAlt: {
      de: "Vier Personen vor einer pink beleuchteten Wand halten einen grossen Check «Young Innovators Award – Golden Idea» der OST und eine Trophäe.",
      en: "Four people in front of a pink-lit wall hold a large OST cheque ‘Young Innovators Award – Golden Idea’ and a trophy.",
    },
    link: "https://www.ost.ch/de/forschung-und-dienstleistungen/informatik/young-innovators-award",
  },
];
