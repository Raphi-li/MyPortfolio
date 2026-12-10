import type { ProjectMeta } from "../types";

export const meta: ProjectMeta = {
  id: "lakers",
  // One string for both languages (card, watch grid, "Next project"); the German h1 is content.title.de.
  title: "AI Commentator – SCRJ Lakers",
  tagline: { de: "Live-Audio-Kommentar", en: "Live Audio Commentary" },
  description: {
    de: "Gruppenprojekt aus dem Anwendungsprojekt 3 im BSc Digital Design an der OST. 3. Platz am Digital Design Festival 2026.",
    en: "Group project from Application Project 3 in the BSc Digital Design at OST. 3rd place at the Digital Design Festival 2026.",
  },
  category: { de: "Digital Design", en: "Digital Design" },
  tags: ["ux", "ui"],
  year: "2026",
  color: "#C8102E",
  stats: [
    { de: "3. Platz Design Festival", en: "3rd place Design Festival" },
    { de: "3. Platz Young Innovators", en: "3rd place Young Innovators" },
  ],
  // iPhone 18 Pro Max in Burgundy (third-party model, see ATTRIBUTIONS.md); between chapters it tips back flat
  // over its bottom edge and slides across like a puck.
  device: "iphone-burgundy",
  crossing: "puck-slide",
};
