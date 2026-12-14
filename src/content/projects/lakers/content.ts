import type { ProjectContent } from "../types";
import filmPoster from "./images/film-poster.webp";
import { transcript } from "./transcript";

export const content: ProjectContent = {
  title: { de: "KI-Kommentator – SCRJ Lakers", en: "AI Commentator – SCRJ Lakers" },
  subtitle: {
    de: "Gruppenprojekt aus dem Anwendungsprojekt 3 im BSc Digital Design an der OST.",
    en: "Group project from Application Project 3 in the BSc Digital Design at OST.",
  },
  charter: {
    de: "SCRJ Lakers – Live-Audio-Kommentar entstand im Anwendungsprojekt 3 des BSc Digital Design an der OST, gemeinsam mit Francisco, Aaron und Andri.",
    en: "SCRJ Lakers – Live Audio Commentary was created in Application Project 3 of the BSc Digital Design at OST, together with Francisco, Aaron and Andri.",
  },

  // Text of the device chapters after the intro (chapter-block page). The charter's lead statement is `charter` above.
  chapters: {
    charter: {
      eyebrow: { de: "Project Charter", en: "Project Charter" },
      body: {
        de: [
          "Unsere Frage: Wie wird ein Lakers-Spiel im Stadion inklusiver? Fans mit einer Sehbehinderung spüren die Stimmung, können aber kaum verfolgen, was auf dem Eis passiert. Unsere Antwort ist ein persönlicher KI-Kommentator in der Lakers-App, der das Spiel live beschreibt – direkt in die eigenen Kopfhörer.",
        ],
        en: [
          "Our question: how can a Lakers game in the stadium become more inclusive? Fans with a visual impairment feel the atmosphere, but can hardly follow what happens on the ice. Our answer is a personal AI commentator in the Lakers app that describes the game live, straight into their own headphones.",
        ],
      },
    },
    commentator: {
      eyebrow: { de: "Die Lösung", en: "The solution" },
      title: { de: "Dein eigener Kommentator.", en: "A commentator of your own." },
      body: {
        de: [
          "Auf der Spielseite der Lakers-App startet ein Tippen den Live-Audio-Kommentar. Fans wählen die Sprache, eine männliche oder weibliche Stimme und einen Sprecherstil: Normal für den klassischen Spielkommentar, Mentor für einen ruhigen, anfängerfreundlichen Kommentar oder Audiodeskription mit detaillierten Beschreibungen für sehbehinderte Fans.",
        ],
        en: [
          "On the game screen of the Lakers app, one tap starts the live audio commentary. Fans pick the language, a male or female voice and a speaker style: Normal for the classic game commentary, Mentor for a calm, beginner-friendly one, or Audio description with detailed descriptions for visually impaired fans.",
        ],
      },
    },
    tuning: {
      eyebrow: { de: "Feineinstellung", en: "Fine-tuning" },
      title: { de: "So ruhig oder so laut, wie du willst.", en: "As calm or as loud as you like." },
      body: {
        de: [
          "Drei Regler bestimmen, wie komplex die Sprache ist, wie begeistert der Kommentator klingt und wie viel Stadionatmosphäre im Mix bleibt. Mit einer Live-Vorschau hören Fans das Ergebnis schon vor dem Spiel.",
        ],
        en: [
          "Three sliders set how complex the language is, how enthusiastic the commentator sounds and how much stadium atmosphere stays in the mix. A live preview lets fans hear the result before the game.",
        ],
      },
    },
    result: {
      eyebrow: { de: "Das Ergebnis", en: "The result" },
      title: { de: "Das Spiel für alle.", en: "The game for everyone." },
      body: {
        de: [
          "Ein programmierter Prototyp des persönlichen Kommentators in der Lakers-App, getestet mit zehn Personen und präsentiert im Juni 2026. Passt keiner der Stile, beschreiben Fans in einem kurzen Text, wie ihr Kommentator klingen soll.",
        ],
        en: [
          "A coded prototype of the personal commentator inside the Lakers app, tested with ten people and presented in June 2026. If none of the styles fit, fans describe in a short text how their commentator should sound.",
        ],
      },
    },
  },

  // Chapters that show the phone, with the index into images.screens
  // (0 game screen, 1 Hub, 2 language / voice / speaker style, 3 fine-tuning + live preview, 4 Benutzerdefiniert).
  story: [
    { chapter: "intro", screen: 0 },
    { chapter: "charter", screen: 1 },
    { chapter: "commentator", screen: 2 },
    { chapter: "tuning", screen: 3 },
    { chapter: "result", screen: 4 },
  ],

  headings: {
    process: { de: "Von der Frage zum Kommentator.", en: "From question to commentator." },
    concept: { de: "Gemacht für den Spieltag.", en: "Made for match day." },
    film: { de: "Der Film.", en: "The film." },
    awards: { de: "Zwei dritte Plätze.", en: "Two third places." },
  },

  // The concept section's eyebrow is "Konzept" here, not the page's default "Filialkonzept".
  eyebrows: {
    concept: { de: "Konzept", en: "Concept" },
  },

  // Steps 01–04 of the process; step 05 "Test" comes from `testing`.
  process: {
    de: [
      { title: "Recherche", desc: "Wir haben untersucht, wie andere Stadien mit Barrierefreiheit umgehen, die Arena der Lakers besucht und einen Fragebogen an Organisationen und Betroffene verschickt." },
      { title: "Personas", desc: "Renate (50) verliert ihr Augenlicht und verpasst die entscheidenden Momente auf dem Eis. André (26) ist autistisch, trägt Noise-Cancelling-Kopfhörer und verpasst so Kommentar und Durchsagen." },
      { title: "Entscheidungsbaum", desc: "Stadion-Übersicht, AR-Brille, Jumbotron oder Kommentator? Wir haben Annahmen, Evidenz und Machbarkeit abgewogen. Der Kommentator gewann, die Lakers fanden ihn die sinnvollste Idee, und wir haben ihn auf sehbehinderte Fans ausgerichtet." },
      { title: "Prototyp", desc: "Von handgezeichneten Wireframes über ein erstes Design in Figma zu einem programmierten Prototyp, der auf dem Handy läuft – so konnten wir die echten Interaktionen testen." },
    ],
    en: [
      { title: "Research", desc: "We looked at how other stadiums handle accessibility, visited the Lakers' arena and sent a questionnaire to organisations and people affected." },
      { title: "Personas", desc: "Renate (50) is losing her sight and misses the key moments on the ice. André (26) is autistic, wears noise-cancelling headphones and so misses commentary and announcements." },
      { title: "Decision tree", desc: "Stadium overview, AR glasses, Jumbotron or commentator? We weighed assumptions, evidence and feasibility. The commentator won, the Lakers found it the most useful idea, and we focused it on visually impaired fans." },
      { title: "Prototype", desc: "From hand-drawn wireframes to a first design in Figma, then to a coded prototype that runs on the phone, so we could test the real interactions." },
    ],
  },

  // Step 05 "Test": item 0 is the intro (empty title), the others are findings; an empty desc = a statement on its own.
  testing: {
    de: [
      { title: "", desc: "Zehn Personen haben ihn an einem simulierten Spieltag getestet: mit einem 360°-Spielvideo in der VR-Brille, Stadionsound und Knochenleitungskopfhörern. Getestet haben Vertreterinnen und Vertreter des SCRJ-Marketings, Mitstudierende und weitere Personen; leider niemand aus der Zielgruppe selbst." },
      { title: "Stadion und Kommentator zugleich: das stärkste Argument", desc: "" },
      { title: "Die Stimme muss besser werden", desc: "Sie klang zu wenig natürlich (3,1 von 5) und hinkte dem Bild manchmal hinterher." },
    ],
    en: [
      { title: "", desc: "Ten people tested it on a simulated match day: a 360° game video in VR glasses, stadium sound and bone-conduction headphones. We tested with SCRJ marketing representatives, peers and others; unfortunately no one from the target group itself." },
      { title: "Stadium and commentator at once: the strongest argument", desc: "" },
      { title: "The voice needs work", desc: "It did not sound natural enough (3.1 of 5) and sometimes lagged behind the picture." },
    ],
  },

  // Concept tiles (numbered 01–04 by the page), from the presentation's slide 5.
  concept: {
    de: [
      { title: "In der Lakers-App", desc: "In die App des Clubs eingebaut, damit alle Fans Zugriff auf den Kommentator haben." },
      { title: "Eigene Kopfhörer", desc: "Knochenleitung, Noise-Cancelling oder Hörgerät: Alle nutzen die Kopfhörer, die ihnen am liebsten sind." },
      { title: "Selbst barrierefrei", desc: "Der Kommentator funktioniert mit VoiceOver, und das Layout wurde mit bis zu 175 % Systemzoom getestet." },
      { title: "Ausblick", desc: "Den KI-Kommentator in die echte App integrieren und Auracast ins Stadion bringen, das Audio direkt an Kopfhörer und Hörgeräte sendet." },
    ],
    en: [
      { title: "In the Lakers app", desc: "Built into the club's app, so every fan has access to the commentator." },
      { title: "Your own headphones", desc: "Bone conduction, noise-cancelling or a hearing aid: everyone brings the headphones they prefer." },
      { title: "Accessible itself", desc: "The commentator works with VoiceOver, and the layout was tested with up to 175 % system zoom." },
      { title: "What's next", desc: "Integrate the AI commentator into the real app and bring Auracast into the stadium, which sends audio straight to headphones and hearing aids." },
    ],
  },

  highlight: {
    de: "Mein Highlight war die Nachricht, dass die SCRJ Lakers diese Idee und ihre Technologie tatsächlich in ihre Arena bringen werden. Auch die Auszeichnungen haben mich sehr gefreut: der 3. Platz am Digital Design Festival 2026 und der 3. Platz am Young Innovators Award 2026 in der Kategorie «Golden Idea».",
    en: "My highlight was hearing the news that the SCRJ Lakers will actually bring this idea and its technology into their arena. The awards were a great joy too: 3rd place at the Digital Design Festival 2026 and 3rd place at the Young Innovators Award 2026 in the “Golden Idea” category.",
  },

  // From Raphi's own sentence (2026-12-10), one thought – waiting for his review. The page sets it as the lead.
  reflection: {
    de: "Am meisten gefallen hat mir an diesem Projekt das Gefühl, tatsächlich etwas zur Welt beigetragen zu haben – Menschen mit Behinderungen zu helfen, Hockeyspiele mehr so zu geniessen, wie es Menschen ohne Behinderungen können.",
    en: "What I liked most about this project was feeling that I had actually contributed something to the world – helping people with disabilities enjoy hockey games more the way people without disabilities do.",
  },

  // Show the project's own awards (awards.ts) as a block after the result chapter.
  showAwards: true,
  // Process row: tiles 01–04 narrower, the Test tile wider (handoff §5).
  wideTestTile: true,

  video: {
    title: { de: "KI-Kommentator – der Film", en: "AI Commentator – the film" },
    // Credit only what the film itself states (media: .work/lakers/media/film-credit.md). No people from the lower thirds.
    caption: {
      de: "KI-Kommentator – der Film (0:45). Untertitel auf Deutsch und Englisch.",
      en: "AI Commentator – the film (0:45). Subtitles in German and English.",
    },
    duration: "PT45S",
    durationLabel: "0:45",
    poster: filmPoster,
    posterAlt: {
      de: "Nahaufnahme: Zwei Hände in flauschigen weissen Ärmeln halten ein Handy. Ein Finger tippt auf die Feineinstellung des Kommentators mit ihren Reglern und dem roten Button für die Live-Vorschau.",
      en: "Close-up: two hands in fluffy white sleeves hold a phone. A finger taps the commentator's fine-tuning settings with their sliders and the red live-preview button.",
    },
    src: "/media/lakers/lakers-720p.mp4",
    captions: [
      { lang: "de", src: "/media/lakers/lakers.de.vtt", label: { de: "Deutsch", en: "German" } },
      { lang: "en", src: "/media/lakers/lakers.en.vtt", label: { de: "Englisch", en: "English" } },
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
