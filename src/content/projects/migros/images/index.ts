import appUpdate from "./app-update.svg";
import screenHome from "./screen-1-home.webp";
import screenFeature from "./screen-2-feature.webp";
import screenPackage from "./screen-3-package.webp";
import screenReserved from "./screen-4-reserved.webp";
import screenImpact from "./screen-5-impact.webp";
import valueProposition from "./value-proposition.webp";
import reflectionMman from "./reflection-mman.webp";
import homeRightDesktop from "./device/phone-home-right-desktop.webp";
import homeRightPhone from "./device/phone-home-right-phone.webp";
import featureRightDesktop from "./device/phone-feature-right-desktop.webp";
import featureRightPhone from "./device/phone-feature-right-phone.webp";
import featureLeftDesktop from "./device/phone-feature-left-desktop.webp";
import featureLeftPhone from "./device/phone-feature-left-phone.webp";
import packageRightDesktop from "./device/phone-package-right-desktop.webp";
import packageRightPhone from "./device/phone-package-right-phone.webp";
import reservedRightDesktop from "./device/phone-reserved-right-desktop.webp";
import reservedRightPhone from "./device/phone-reserved-right-phone.webp";
import reservedLeftDesktop from "./device/phone-reserved-left-desktop.webp";
import reservedLeftPhone from "./device/phone-reserved-left-phone.webp";
import impactRightDesktop from "./device/phone-impact-right-desktop.webp";
import impactRightPhone from "./device/phone-impact-right-phone.webp";
import type { ProjectImages } from "../../types";

// app-update.svg: illustration from the Migros illustration library (card and logo).
// Screens: the team's Figma prototype (Migros app UI, cleared for publication by Raphi on 2026-12-09).
export const images: ProjectImages = {
  card: appUpdate,
  logo: appUpdate,
  // The phone page shows the screens on the device; `hero` is only used by the standard page.
  hero: [],
  processFigures: [
    {
      src: valueProposition,
      alt: {
        de: "Value Proposition Canvas. Oben links: «Gruppe D», «FRAAtello», «Value Proposition Canvas». Oben rechts, in einem orangen Feld, die Value Proposition: «Wir helfen Migros-Kund:innen, beim Kochen Geld zu sparen und nachhaltiger einzukaufen, indem wir passende Rezepte mit überschüssigen Migros-Produkten anbieten.» Links die Value Map, «Was wir bieten», mit einem Geschenk-Symbol in der Mitte. Products & Services: «Foodpakete mit ablaufenden Lebensmitteln mit Rezepten verbinden». Gain Creators: «Rezept-Vorschläge: passende Ideen für die Zutaten»; «Impact-Tracker: zeigt gespartes CO₂ und Geld». Pain Relievers: «Unterstützung beim Finden von Rezepten»; «Kund:innen wissen, was sie mit den Zutaten machen können». Rechts das Customer Profile, «Was Kund:innen erleben», ein Kreis mit einem lächelnden Gesicht in der Mitte. Gains: «Foodwaste verhindern und minimieren»; «Günstiger ‹einkaufen›». Customer Jobs: «Paket muss abgeholt werden»; «Zutaten müssen verwertet werden». Pains: «Unklar, was im Paket ist»; «Wie können die Produkte verwendet werden?»; «Schlechtes Gefühl, wenn Zutaten trotzdem weggeworfen werden»; «Pakete müssen spät abgeholt werden». Ein Doppelpfeil zwischen den beiden Mitten verbindet die Value Map mit dem Customer Profile.",
        en: "Value proposition canvas. Top left: ‘Gruppe D’ (group D), ‘FRAAtello’, ‘Value Proposition Canvas’. Top right, in an orange box, the value proposition: ‘We help Migros customers save money when cooking and shop more sustainably by offering matching recipes with surplus Migros products.’ (German original: ‘Wir helfen Migros-Kund:innen, beim Kochen Geld zu sparen und nachhaltiger einzukaufen, indem wir passende Rezepte mit überschüssigen Migros-Produkten anbieten.’) On the left, the value map, ‘What we offer’, with a gift icon at its centre. Products & services: food packages that combine food close to its expiry date with recipes. Gain creators: recipe suggestions – matching ideas for the ingredients; impact tracker – shows the CO₂ and money saved. Pain relievers: help with finding recipes; customers know what to do with the ingredients. On the right, the customer profile, ‘What customers experience’, a circle with a smiling face at its centre. Gains: prevent and minimise food waste; ‘shop’ for less. Customer jobs: the package has to be picked up; the ingredients have to be used up. Pains: unclear what is in the package; how can the products be used?; a bad feeling when ingredients get thrown away after all; packages have to be picked up late. A two-way arrow between the two centres links the value map and the customer profile.",
      },
      caption: {
        de: "Unser Value Proposition Canvas.",
        en: "Our value proposition canvas.",
      },
    },
  ],
  // Beside the reflection at the page end: film still at 0:34.
  reflectionFigure: {
    src: reflectionMman,
    alt: {
      de: "Raphi als M-Man im orangen Ganzkörperanzug in einer Migros-Filiale, mit einer Gurke in der Hand und erhobenem Daumen.",
      en: "Raphi as M-Man in an orange full-body suit, holding a cucumber in a Migros store, thumbs up.",
    },
    caption: { de: "Ich als M-Man", en: "Me as M-Man" },
  },
  gallery: [screenHome, screenPackage, screenImpact],
  // The phone's display. Which chapter shows which screen lives in content.ts `story`.
  screens: [
    // 0 Home
    {
      src: screenHome,
      alt: {
        de: "Startseite der Migros-App im Prototyp: «In der Filiale einkaufen» mit Suchfeld, darunter ein grosses grünes Banner «Retter-Paket entdecken» neben einer Gemüse-Bowl, die Schnellzugriffe «Meine Produkte» und «Retter-Paket» und weiter unten die Wochen-Hits.",
        en: "Home screen of the Migros app in the prototype: ‘In der Filiale einkaufen’ (shop in the store) with a search field, below it a large green banner ‘Retter-Paket entdecken’ (discover the rescue package) beside a vegetable bowl, the shortcuts ‘Meine Produkte’ and ‘Retter-Paket’, and further down the weekly offers.",
      },
      stills: {
        right: { desktop: homeRightDesktop, phone: homeRightPhone },
      },
    },
    // 1 Feature page
    {
      src: screenFeature,
      alt: {
        de: "Seite der Funktion Retter-Paket: der Titel «Retter-Paket – nachhaltig und günstiger kochen!», ein kurzer Text, übrig gebliebene Lebensmittel in kreative Gerichte zu verwandeln, dann «Abholen im Sonnenhof Rapperswil» mit dem Gemüse-Paket für CHF 5.70 statt CHF 12.60 und darunter dem Sandwich-Paket.",
        en: "The Retter-Paket feature page: the heading ‘Retter-Paket – nachhaltig und günstiger kochen!’ (cook sustainably and for less), a short text about turning leftover food into creative dishes, then ‘Abholen im Sonnenhof Rapperswil’ (pick up at Sonnenhof Rapperswil) with the vegetable package for CHF 5.70 instead of CHF 12.60 and the sandwich package below.",
      },
      stills: {
        right: { desktop: featureRightDesktop, phone: featureRightPhone },
        left: { desktop: featureLeftDesktop, phone: featureLeftPhone },
      },
    },
    // 2 Package detail
    {
      src: screenPackage,
      alt: {
        de: "Detailseite «Gemüse-Paket»: ein Foto mit Karotten, Zucchetti, Peperoni, Blumenkohl, Tomaten, Spinat und Erbsen, dazu «800 g CO₂ eingespart» und CHF 5.70 statt CHF 12.60, der Inhalt «1 kg Gemüse», der orange Knopf «Retter-Paket jetzt reservieren» und der Anfang von «Inspirierende Rezepte».",
        en: "Detail page of the ‘Gemüse-Paket’ (vegetable package): a photo of carrots, courgettes, peppers, cauliflower, tomatoes, spinach and peas, then ‘800 g CO₂ eingespart’ (saved) and CHF 5.70 instead of CHF 12.60, the contents ‘1 kg Gemüse’, the orange button ‘Retter-Paket jetzt reservieren’ (reserve now) and the start of ‘Inspirierende Rezepte’ (inspiring recipes).",
      },
      stills: {
        right: { desktop: packageRightDesktop, phone: packageRightPhone },
      },
    },
    // 3 Reserved + recipes
    {
      src: screenReserved,
      alt: {
        de: "Bestätigung nach der Reservation: «Danke dass du ein Retter-Paket reserviert hast» mit der Illustration einer Migros-Einkaufstüte voller Lebensmittel, die Knöpfe «Deine Pakete» und «Zurück zum Menü» und darunter «Passende Retter-Rezepte» mit zwei Rezeptfotos, Ofengemüse und ein Curry mit Reis.",
        en: "Confirmation after reserving: ‘Danke dass du ein Retter-Paket reserviert hast’ (thank you for reserving a rescue package) with an illustration of a Migros shopping bag full of groceries, the buttons ‘Deine Pakete’ (your packages) and ‘Zurück zum Menü’ (back to the menu), and below ‘Passende Retter-Rezepte’ (matching rescue recipes) with two recipe photos, roasted vegetables and a curry with rice.",
      },
      stills: {
        right: { desktop: reservedRightDesktop, phone: reservedRightPhone },
        left: { desktop: reservedLeftDesktop, phone: reservedLeftPhone },
      },
    },
    // 4 Impact
    {
      src: screenImpact,
      alt: {
        de: "«Deine Pakete»: unter «So viel hast du bereits gespart» eine Illustration von Menschen, die gemeinsam die Erdkugel hochhalten, zwei Kacheln mit den Beispielwerten des Prototyps «8 kg Lebensmittel gerettet» und «2 kg CO₂ gerettet», darunter «Deine aktiven Pakete» mit dem Gemüse-Paket.",
        en: "‘Deine Pakete’ (your packages): under ‘So viel hast du bereits gespart’ (this is how much you have saved) an illustration of people holding up the globe together, two tiles with the prototype's demo values ‘8 kg Lebensmittel gerettet’ (food rescued) and ‘2 kg CO₂ gerettet’, and below ‘Deine aktiven Pakete’ (your active packages) with the vegetable package.",
      },
      stills: {
        right: { desktop: impactRightDesktop, phone: impactRightPhone },
      },
    },
  ],
};
