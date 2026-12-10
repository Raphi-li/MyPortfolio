import type { ProjectMeta } from "../types";

export const meta: ProjectMeta = {
  id: "migros",
  title: "Retter-Pakete",
  tagline: { de: "Umweltbewusst einkaufen", en: "Environmentally aware shopping" },
  description: {
    de: "Ein Konzept für die Migros-App: Pakete mit Lebensmitteln, welche die Filiale sonst aussortieren würde – zu rund dem halben Preis und mit passenden Rezepten.",
    en: "A concept for the Migros app: packages of food the store would otherwise sort out – at about half the price and with matching recipes.",
  },
  category: { de: "Kooperation", en: "Collaboration" },
  tags: ["ux", "ui"],
  year: "2026",
  color: "#FF6600",
  stats: [
    { de: "In Zusammenarbeit mit Migros", en: "In collaboration with Migros" },
    { de: "Nachhaltigkeit", en: "Sustainability" },
  ],
  // iPhone 18 Pro Max in Cosmic Orange (third-party model, see ATTRIBUTIONS.md); between chapters it spins a full turn.
  device: "iphone-orange",
  crossing: "spin-360",
};
