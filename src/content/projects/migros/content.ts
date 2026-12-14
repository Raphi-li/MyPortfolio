import type { ProjectContent } from "../types";
import filmPoster from "./images/film-poster.webp";
import { transcript } from "./transcript";

export const content: ProjectContent = {
  title: { de: "Retter-Pakete", en: "Retter-Pakete" },
  subtitle: {
    de: "Studienprojekt in Zusammenarbeit mit der Migros im BSc Digital Design an der OST.",
    en: "Study project in collaboration with Migros in the BSc Digital Design at OST.",
  },
  charter: {
    de: "In Zusammenarbeit mit der Migros hatten wir den Auftrag, eine digitale Lösung zu entwickeln, die das Umweltbewusstsein beim Einkaufen stärkt.",
    en: "In collaboration with Migros, our task was to develop a digital solution that raises environmental awareness while shopping.",
  },

  // Text of the device chapters after the intro (chapter-block page). The charter's lead statement is `charter` above.
  chapters: {
    charter: {
      eyebrow: { de: "Project Charter", en: "Project Charter" },
      body: {
        de: [
          "Jeden Abend werden in der Filiale Lebensmittel aussortiert, deren Mindesthaltbarkeitsdatum bald erreicht ist. Bei der Migros gab es keinen Weg, sie zu den Kundinnen und Kunden zu bringen – und keine Verbindung zwischen diesen Lebensmitteln und dem, was man damit kochen könnte.",
        ],
        en: [
          "Every evening, food close to its best-before date is sorted out in the store. There was no Migros way to get it to customers – and no link between that food and something to cook with it.",
        ],
      },
    },
    reserve: {
      eyebrow: { de: "Die Lösung", en: "The solution" },
      title: { de: "Ein Retter-Paket reservieren.", en: "Reserve a rescue package." },
      body: {
        de: [
          "Jeden Abend erscheinen die Retter-Pakete der Filiale in der Migros-App – Gemüse, Früchte, Sandwiches. Jedes kostet rund die Hälfte des ursprünglichen Preises und zeigt, was es einspart: Im Prototyp kostet das Gemüse-Paket CHF 5.70 statt 12.60 und spart 800 g CO₂ ein.",
        ],
        en: [
          "Every evening the store's rescue packages appear in the Migros app – vegetables, fruit, sandwiches. Each costs about half its original price and shows what it saves: in the prototype, the vegetable package costs CHF 5.70 instead of 12.60 and saves 800 g of CO₂.",
        ],
      },
    },
    pickup: {
      eyebrow: { de: "Abholung", en: "Pick-up" },
      title: { de: "Abholen, dann kochen.", en: "Pick it up, then cook." },
      body: {
        de: [
          "Nach der Reservation schlägt die App Rezepte vor, die zum Paket passen. Du holst es während des Abholfensters in deiner Filiale ab, persönlich an der Kundeninfo, und sammelst Cumulus-Punkte auf den ursprünglichen Preis.",
        ],
        en: [
          "After reserving, the app suggests recipes that fit the package. You collect it in your store during its pick-up window, in person at the customer desk, and earn Cumulus points on the original price.",
        ],
      },
    },
    result: {
      eyebrow: { de: "Das Ergebnis", en: "The result" },
      title: { de: "Was unter dem Strich bleibt.", en: "What it adds up to." },
      body: {
        de: [
          "Ein klickbarer Prototyp der neuen Funktion, ein Filialkonzept und der Film, präsentiert im Juni 2026. Nach jedem Paket zeigt die App, wie viele Lebensmittel und wie viel CO₂ du bereits eingespart hast.",
        ],
        en: [
          "A clickable prototype of the new feature, a store concept and the film, presented in June 2026. After each package the app shows how much food and CO₂ you have already saved.",
        ],
      },
    },
  },

  // Chapters that show the phone, with the index into images.screens
  // (0 home, 1 feature page, 2 package detail, 3 reserved + recipes, 4 impact).
  story: [
    { chapter: "intro", screen: 0 },
    { chapter: "charter", screen: 1 },
    { chapter: "reserve", screen: 2 },
    { chapter: "pickup", screen: 3 },
    { chapter: "result", screen: 4 },
  ],

  headings: {
    process: { de: "Vom Problem zur Idee.", en: "From problem to idea." },
    concept: { de: "Bis in die Filiale durchdacht.", en: "Thought through to the store." },
    film: { de: "Der Film.", en: "The film." },
  },

  // Steps 01–04 of the process; step 05 "Test" comes from `testing`.
  process: {
    de: [
      { title: "Personas", desc: "Renate (57) möchte nachhaltig einkaufen, weiss aber nicht genau, was «besser» heisst. Jonas (26) will es günstig. Unterschiedliche Motive, derselbe Wunsch nach Einfachheit." },
      { title: "How might we", desc: "… der Migros eine eigene Alternative zu Too Good To Go bieten – und überschüssige Lebensmittel mit Rezepten verbinden?" },
      { title: "Value Proposition", desc: "Wir helfen Migros-Kund:innen, beim Kochen Geld zu sparen und nachhaltiger einzukaufen, indem wir passende Rezepte mit überschüssigen Migros-Produkten anbieten." },
      { title: "User Flow & Story Map", desc: "Der User Flow hielt den Prototyp frei von Sackgassen; die Story Map zeigte, welche Funktionen wir wirklich brauchten und was wir weglassen konnten." },
    ],
    en: [
      { title: "Personas", desc: "Renate (57) wants to shop sustainably but isn't sure what \"better\" means. Jonas (26) wants it cheap. Different motives, the same wish for simplicity." },
      { title: "How might we", desc: "… give Migros its own alternative to Too Good To Go – and link surplus food with recipes?" },
      { title: "Value proposition", desc: "We help Migros customers save money when cooking and shop more sustainably by offering matching recipes with surplus Migros products." },
      { title: "User flow & story map", desc: "The user flow kept the prototype free of dead ends; the story map showed which features we really needed and what we could leave out." },
    ],
  },

  // Step 05 "Test": item 0 is the intro (empty title), the others are findings; an empty desc = a statement on its own.
  testing: {
    de: [
      { title: "", desc: "Wir haben den Prototyp mit Freundinnen, Freunden und Familienmitgliedern getestet." },
      { title: "Weniger ist mehr", desc: "" },
      { title: "Vertraute Interaktionen", desc: "Es ist wichtig, Interaktionen zu nutzen, die man bereits kennt." },
    ],
    en: [
      { title: "", desc: "We tested the prototype with friends and family members." },
      { title: "Less is more", desc: "" },
      { title: "Familiar interactions", desc: "Using interactions people already know is important." },
    ],
  },

  // Store concept tiles (numbered 01–04 by the page).
  concept: {
    de: [
      { title: "Pakete", desc: "Nach Kategorie sortiert, mit garantiertem Mindestinhalt und einem Fixpreis von rund der Hälfte des ursprünglichen Werts." },
      { title: "In der Filiale", desc: "Ab 16 Uhr scannen die Mitarbeitenden die Rettungskandidaten des Tages; das System sortiert sie in Pakete und ordnet automatisch Rezepte zu." },
      { title: "Abholung", desc: "Ein Abholfenster pro Filiale, eine persönliche Übergabe an der Kundeninfo und Cumulus-Punkte als Bonus. Später: ein Selbstbedienungs-Kühlschrank." },
      { title: "Nicht verkaufte Pakete", desc: "Können weiterhin an Sozialprojekte der Migros gehen." },
    ],
    en: [
      { title: "Packages", desc: "Sorted by category, with a guaranteed minimum content and a fixed price of about half the original value." },
      { title: "In the store", desc: "From 16:00, staff scan the day's rescue candidates; the system sorts them into packages and assigns recipes automatically." },
      { title: "Pick-up", desc: "A pick-up window per store, a personal handover at the customer desk and Cumulus points as a bonus. Later: a self-service fridge." },
      { title: "Unsold packages", desc: "Can still go to Migros social projects." },
    ],
  },

  highlight: {
    de: "Mein Highlight war die Arbeit am Film. Es hat mir grossen Spass gemacht, das Drehbuch zu schreiben und dann in der Migros in Rapperswil zu drehen. Für den Dreh bin ich in einen knallorangen Anzug geschlüpft und wurde zu M-Man, der eine Gurke rettet und zeigt, wie die Retter-Pakete funktionieren – von der App in der Filiale bis zum Kochen zu Hause. Unsere Idee als zweieinhalbminütigen Film lebendig werden zu sehen, war für mich das Schönste am ganzen Projekt.",
    en: "My highlight was making the film. I had a lot of fun writing the script and then shooting it in the local Migros in Rapperswil. For the shoot I slipped into a bright orange suit and became M-Man, who rescues a cucumber and shows how the Retter-Pakete work, from the app in the store to cooking at home. Seeing our idea come to life as a two-and-a-half-minute film was the best part of the whole project for me.",
  },

  // The page sets the first sentence as the lead; paragraphs are separated by a blank line.
  reflection: {
    de: "Die Migros gehört zu meinem Leben, seit ich denken kann. Als Kind ging ich mit meinen Eltern dort einkaufen, und auch heute gehe ich hin, wann immer ich kann. Darum habe ich mich sehr gefreut, an einem Projekt für ein Unternehmen zu arbeiten, mit dem ich aufgewachsen bin. Auch die Idee dahinter hat mir gefallen: Menschen zu zeigen, was die Produkte, die sie kaufen, für die Umwelt bedeuten.\n\nGrossartig war auch, von einer erfahrenen UX-Fachperson zu lernen. Wir konnten sehen, wie ein echtes Designsystem aufgebaut, genutzt und aktuell gehalten wird. Zum ersten Mal habe ich verstanden, wie gross und komplex ein solches System wirklich ist.",
    en: "Migros has been part of my life for as long as I can remember. As a child I went shopping there with my parents, and I still go whenever I can. So I loved getting the chance to work on a project for a company I grew up with. I loved the idea behind it too: helping people see what the products they buy mean for the environment.\n\nIt was also amazing to learn from an experienced UX designer. We got to see how a real design system is made, used and kept up to date. For the first time I understood how large and complex such a system really is.",
  },

  video: {
    title: { de: "Retterrezept – der Film", en: "Retterrezept – the film" },
    caption: {
      de: "Retterrezept – der Film (2:36). Gesprochen auf Deutsch, Untertitel auf Deutsch und Englisch.",
      en: "Retterrezept – the film (2:36). Spoken German, subtitles in German and English.",
    },
    duration: "PT2M36S",
    durationLabel: "2:36",
    poster: filmPoster,
    posterAlt: {
      de: "M-Man im orangen Ganzkörperanzug, mit Sonnenbrille und weisser Schürze in einer Küche. In der einen Hand hält er ein Küchenmesser, in der anderen ein Handy mit dem Rezept «Grillierte Peperoni mit Zucchetti».",
      en: "M-Man in his orange full-body suit, sunglasses and a white apron in a kitchen. He holds a kitchen knife in one hand and, in the other, a phone showing the recipe ‘Grillierte Peperoni mit Zucchetti’.",
    },
    src: "/media/migros/retterrezept-720p.mp4",
    captions: [
      { lang: "de", src: "/media/migros/retterrezept.de.vtt", label: { de: "Deutsch", en: "German" } },
      { lang: "en", src: "/media/migros/retterrezept.en.vtt", label: { de: "Englisch", en: "English" } },
    ],
    transcript,
    // Subtitles and transcript are generated – Raphi reviews them before publishing.
    generated: true,
  },
  credits: [
    {
      text: {
        de: "3D-Modell: Apple iPhone 18 Pro Max Burgundy 2026 von UnknownOrigin (Sketchfab Free Standard), verändert.",
        en: "3D model: Apple iPhone 18 Pro Max Burgundy 2026 by UnknownOrigin (Sketchfab Free Standard), modified.",
      },
      href: "https://sketchfab.com/3d-models/apple-iphone-18-pro-max-burgundy-2026-604acc18b5d5455d820a16359b45b003",
    },
  ],
};
