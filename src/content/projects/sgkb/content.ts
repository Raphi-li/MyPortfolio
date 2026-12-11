import type { ProjectContent } from "../types";

// German written by content-autor for Raphi's review. The English texts are approved by Raphi (2026-12-10,
// .work/sgkb/page-texts-en.md) and used verbatim; every German text says the same.
// No outcome line yet: the final presentation is on 16 December 2026 (to be added afterwards).

export const content: ProjectContent = {
  title: { de: "Beratungsassistenz – SGKB", en: "Beratungsassistenz – SGKB" },
  subtitle: {
    de: "Gruppenprojekt aus dem Anwendungsprojekt 4 im BSc Digital Design an der OST, mit der St.Galler Kantonalbank: ein klickbarer Desktop-Prototyp einer KI-Assistenz, die Bankberaterinnen und -berater dabei unterstützt, ein Kundengespräch vorzubereiten und es mit einem Handout nachzubereiten, das die Kundschaft zu Hause lesen kann.",
    en: "Group project from Application Project 4 in the BSc Digital Design at OST, with St.Galler Kantonalbank: a clickable desktop prototype of an AI assistant that helps bank advisers prepare a client conversation and follow it up with a handout the client can read at home.",
  },
  // The charter chapter's lead statement; the paragraph after it is chapters.charter.body.
  charter: {
    de: "Die Beratungsassistenz entstand im Anwendungsprojekt 4 mit der St.Galler Kantonalbank. Sie ist ein internes Werkzeug für Beraterinnen und Berater: Die Kundinnen und Kunden begegnen der Assistenz nie, sie erhalten nur das fertige Handout.",
    en: "Beratungsassistenz was created in Application Project 4 with St.Galler Kantonalbank. It is an internal tool for advisers: clients never meet the assistant, they only receive the finished handout.",
  },

  // Text of the device chapters after the intro (chapter-block page). The charter has no title: its eyebrow is the h2.
  chapters: {
    charter: {
      eyebrow: { de: "Project Charter", en: "Project Charter" },
      body: {
        de: [
          "Beraterinnen und Berater tragen die Situation ihrer Kundschaft aus mehreren Systemen zusammen, und die Kundinnen und Kunden prüfen die Beratung zu Hause noch einmal, für sich allein. Unsere Frage: Wie könnten wir eine gemeinsame Grundlage schaffen, die der Beraterin oder dem Berater die Vorbereitung erleichtert und der Familie hilft, ihre Optionen zu Hause abzuwägen?",
        ],
        en: [
          "Advisers piece a client’s situation together from several systems, and clients check the advice again at home, on their own. Our question: how might we create a shared basis that makes preparation easier for the adviser and helps the family weigh their options at home?",
        ],
      },
    },
    after: {
      eyebrow: { de: "Nach dem Gespräch", en: "After the conversation" },
      title: { de: "Kein Laptop am Tisch.", en: "No laptop at the table." },
      body: {
        de: [
          "Im Gespräch liegt statt eines Bildschirms eine gedruckte Mappe auf dem Tisch. Danach scannt die Beraterin oder der Berater die von Hand ausgefüllten Seiten ein, und die Antworten landen unter ihren Fragen. Was nicht lesbar war, wird markiert, und die Assistenz behauptet nie, alles sei richtig gelesen worden.",
        ],
        en: [
          "In the conversation, a printed folder lies on the table instead of a screen. Afterwards the adviser scans the hand-filled pages and the answers land under their questions. What could not be read is marked, and the assistant never claims that everything was read correctly.",
        ],
      },
    },
    handout: {
      eyebrow: { de: "Das Handout", en: "The handout" },
      title: { de: "Ein Entwurf, der seine Zweifel zeigt.", en: "A draft that shows its doubts." },
      body: {
        de: [
          "Aus den Notizen entwirft die Assistenz ein Handout in Alltagssprache. Sie markiert Aussagen ohne Grundlage in den Notizen, Begriffe, die sie nicht erklärt hat, und fehlende Zahlen. Jede Markierung hat ihren eigenen Linienstil, ihr eigenes Icon und ihr eigenes Wort, nie nur eine Farbe.",
        ],
        en: [
          "From the notes, the assistant drafts a handout in everyday language. It marks statements without a basis in the notes, terms it has not explained and figures that are missing. Each mark has its own line style, icon and word, never colour alone.",
        ],
      },
    },
    result: {
      eyebrow: { de: "Das Ergebnis", en: "The result" },
      title: { de: "Wer berät, hat das letzte Wort.", en: "The adviser has the last word." },
      body: {
        de: [
          "Ein klickbarer Prototyp in vier Schritten: vorbereiten, nachbereiten, Handout entwerfen, abschliessen. Nichts geht an die Familie, bevor die Beraterin oder der Berater den Entwurf bestätigt und die Verantwortung dafür übernommen hat. Was noch fehlt: eine funktionierende KI dahinter und ein Test mit den Beraterinnen und Beratern der Bank.",
        ],
        en: [
          "A clickable prototype in four steps: prepare, follow up, draft the handout, close. Nothing goes to the family until the adviser has confirmed the draft and taken responsibility for it. What it does not have yet: a working AI behind it, and a test with the bank’s own advisers.",
        ],
      },
    },
  },

  // Chapters that show the laptop, with the index into images.screens
  // (0 D1 "Gespräch vorbereiten" top, 1 D1 lower half, 2 D2 with the scan read in, 3 D3 with a hint selected,
  // 4 D4 ready to close).
  story: [
    { chapter: "intro", screen: 0 },
    { chapter: "charter", screen: 1 },
    { chapter: "after", screen: 2 },
    { chapter: "handout", screen: 3 },
    { chapter: "result", screen: 4 },
  ],

  headings: {
    process: { de: "Von der Frage zum Prototyp.", en: "From question to prototype." },
    concept: { de: "Gebaut gegen blindes Vertrauen.", en: "Built against blind trust." },
  },

  // The concept section's eyebrow is "Konzept" here, not the page's default "Filialkonzept".
  eyebrows: {
    concept: { de: "Konzept", en: "Concept" },
    // the test tile (step 05): "Testing" as in the approved English text; German keeps the series' word
    test: { de: "Test", en: "Testing" },
  },

  // Steps 01–04 of the process; step 05 "Test" / "Testing" (eyebrows.test) comes from `testing`.
  process: {
    de: [
      { title: "Recherche", desc: "Desk Research zu Vertrauen in KI, drei Interviews mit Bankkundinnen und -kunden und ein Fragebogen für Beraterinnen und Berater. Eine Annahme hielt nicht stand: Eine sichtbare Erklärung hält Menschen nicht davon ab, einer KI blind zu folgen." },
      { title: "Synthese", desc: "Ein Affinitätsdiagramm mit 51 Notizen führte zu vier Erkenntnissen. Alle drei befragten Kundinnen und Kunden prüfen eine Beratung zu Hause noch einmal, darum muss sie auch nach dem Termin verständlich bleiben." },
      { title: "Konzept", desc: "Zehn Ideen auf einer Impact-Effort-Map, eine Richtung: eine Assistenz für Beraterinnen und Berater, mit einem Handout in Alltagssprache für die Kundschaft." },
      { title: "Prototyp", desc: "Ein programmierter, klickbarer Prototyp mit einem erfundenen Fall, der Familie Meier. Die Bank hatte dafür kein Designsystem, also haben wir jedes Token aus ihren öffentlichen Oberflächen abgeleitet und als gemessen, geschätzt oder eigene Ergänzung markiert." },
    ],
    en: [
      { title: "Research", desc: "Desk research on trust in AI, three interviews with bank clients and a questionnaire for advisers. One assumption fell: a visible explanation does not stop people from following an AI blindly." },
      { title: "Synthesis", desc: "An affinity diagram with 51 notes led to four insights. All three clients check advice again at home, so advice has to stay understandable after the appointment." },
      { title: "Concept", desc: "Ten ideas on an impact-effort map, one direction: an assistant for the adviser, with a handout for the client in everyday language." },
      { title: "Prototype", desc: "A coded, clickable prototype with an invented case, the Meier family. The bank had no design system for it, so every token was derived from its public interfaces and marked as measured, estimated or our own." },
    ],
  },

  // Step 05 "Test": item 0 is the intro (empty title), the others are findings; an empty desc = a statement on its own.
  testing: {
    de: [
      { title: "", desc: "Eine externe Fachperson aus der Bankberatung ist den Prototyp zweimal durchgegangen und hat uns gezeigt, wo sie etwas übersah, falsch verstand oder nicht weiterkam." },
      { title: "Ihr grösster Hebel: die Vorbereitung, mit allen Angaben zur Kundschaft an einem Ort", desc: "" },
      { title: "Noch nicht getestet", desc: "Der Test mit den Beraterinnen und Beratern der Bank fand nicht statt. Ob Beratende einen KI-Entwurf wirklich prüfen, bleibt offen." },
    ],
    en: [
      { title: "", desc: "An external expert from bank advising went through the prototype twice and showed us where she overlooked something, misunderstood it or got stuck." },
      { title: "Her biggest lever: the preparation, with everything about the client in one place", desc: "" },
      { title: "Still untested", desc: "The test with the bank’s own advisers did not take place. Whether advisers really check an AI draft remains open." },
    ],
  },
  // Process row: tiles 01–04 narrower, the Test tile wider (handoff §5).
  wideTestTile: true,

  // Concept tiles (numbered 01–04 by the page), mapped by title as in the mockup (D08-concept).
  concept: {
    de: [
      { title: "Als KI gekennzeichnet", desc: "Was die Assistenz geschrieben hat, trägt ein Label: «Von KI zusammengefasst», «Von KI vorgeschlagen»." },
      { title: "Quellen statt Versprechen", desc: "Vor dem Gespräch zeigt sie Werte aus den Systemen mit ihrer Quelle. Selbst rechnet sie nichts." },
      { title: "Wer berät, unterschreibt", desc: "Zum Abschliessen braucht es zwei Bestätigungen: Die Punkte wurden mit der Familie besprochen, und der KI-Entwurf wurde geprüft." },
      { title: "Ein stilles Maskottchen", desc: "Die Figur erscheint nur, während die Assistenz arbeitet oder wenn ein Schritt erledigt ist. Nie neben einem Hinweis." },
    ],
    en: [
      { title: "Labelled as AI", desc: "Whatever the assistant wrote carries a badge: summarised by AI, suggested by AI." },
      { title: "Sources, not promises", desc: "Before the conversation it shows system values with their source. It calculates nothing of its own." },
      { title: "The adviser signs", desc: "Closing needs two confirmations: the points were discussed with the family, and the AI draft was checked." },
      { title: "A quiet mascot", desc: "The figure shows up only while the assistant works or when a step is done. Never next to a hint." },
    ],
  },

  // Raphi's reflection (rewritten from his words by the lead, approved 2026-12-10). The page sets the first sentence
  // as the lead; "\n\n" separates the paragraphs.
  reflection: {
    de: "Rückblickend haben wir KI in diesem Projekt zu früh eingesetzt. Wir haben fast sofort mit dem Prototyp begonnen, bevor wir das Konzept wirklich geplant und ausgearbeitet hatten. Dadurch haben wir über Funktionen nachgedacht, die wir gar nicht brauchten.\n\nZum Glück haben wir das auf halbem Weg gemerkt. Wir sind zum Konzept zurückgekehrt und haben viele unnötige Funktionen gestrichen. Am Ende bin ich mit dem Ergebnis ziemlich zufrieden.",
    en: "Looking back, we used AI too early in this project. We started building the prototype almost right away, before we had really planned and shaped the concept. That led us to think about features we didn’t even need.\n\nLuckily we noticed it midway through. We went back to the concept and removed a lot of unnecessary features. In the end I’m pretty happy with the result.",
  },

  // CC BY 4.0 requires a visible credit for the laptop model (also in ATTRIBUTIONS.md).
  credits: [
    {
      text: {
        de: "3D-Modell: MacBook Pro M3 16 inch 2024 von jackbaeten (CC BY 4.0), verändert.",
        en: "3D model: MacBook Pro M3 16 inch 2024 by jackbaeten (CC BY 4.0), modified.",
      },
      href: "https://sketchfab.com/3d-models/macbook-pro-m3-16-inch-2024-8e34fc2b303144f78490007d91ff57c4",
    },
  ],
};
