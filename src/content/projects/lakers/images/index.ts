import festivalAward from "./digital-design-festival-2026.webp";
import youngInnovatorsAward from "./young-innovators-award-2026.webp";
import logo from "./logo.webp";
import type { ProjectImages } from "../../types";

// TODO: add project screenshots / mockups here.
export const images: ProjectImages = {
  card: logo,
  logo,
  // no hero photo: the cover shows the logo (card image)
  hero: [],
  gallery: [logo],
};

// Award photos for the home Awards section (680 x 454, 3:2, small print on cheque/badges not legible).
export const festivalAwardPhoto = festivalAward;
export const youngInnovatorsAwardPhoto = youngInnovatorsAward;
