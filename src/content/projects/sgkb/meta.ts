import type { ProjectMeta } from "../types";

// German written by content-autor for Raphi's review (tagline, description, stats).
export const meta: ProjectMeta = {
  id: "sgkb",
  // One string for both languages (card, watch grid, "Next project"); the page breaks it after the dash.
  title: "Beratungsassistenz – SGKB",
  tagline: { de: "Beratung, die auch zu Hause trägt", en: "Advice that holds up at home" },
  // Card text: the approved intro description (content.subtitle), shortened.
  description: {
    de: "Gruppenprojekt aus dem Anwendungsprojekt 4 im BSc Digital Design an der OST, mit der St.Galler Kantonalbank: ein klickbarer Prototyp einer KI-Assistenz für Bankberaterinnen und -berater, mit einem Handout, das die Kundschaft zu Hause lesen kann.",
    en: "Group project from Application Project 4 in the BSc Digital Design at OST, with St.Galler Kantonalbank: a clickable prototype of an AI assistant for bank advisers, with a handout the client can read at home.",
  },
  category: { de: "Digital Design", en: "Digital Design" },
  tags: ["ux", "ui"],
  year: "2026",
  // St.Galler Kantonalbank green, measured in the e-banking login and website (prototype tokens).
  color: "#008751",
  stats: [
    { de: "Viererteam", en: "Team of four" },
    { de: "Programmierter Prototyp", en: "Coded prototype" },
    { de: "Meine Rolle: Konzept und Entwicklung des Prototyps", en: "My role: concept and prototype development" },
  ],
  // MacBook Pro 16 (third-party model, see ATTRIBUTIONS.md and content.credits); between chapters it closes its lid
  // while it changes sides.
  device: "macbook",
  crossing: "lid-close",
};
