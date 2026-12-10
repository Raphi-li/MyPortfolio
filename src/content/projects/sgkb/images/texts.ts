import type { Localized } from "../../types";

// German written by content-autor for Raphi's review. Alt texts and captions for images/index.ts (media owns that
// file). The screens show the team's prototype with German UI: the English alt texts say so and quote the German
// terms. The case (Meier family, adviser Lea) is invented; the comparison caption says so.

/** Screens 1–5 on the laptop (index = content.story's screen). */
export const screenAlt: Localized[] = [
  // 1 · D1 "Gespräch vorbereiten", top (screens_mb/s1.png)
  {
    de: "Der Schritt «Gespräch vorbereiten» der Beratungsassistenz im Grün der St.Galler Kantonalbank: Familie Meier, Thema Wohneigentum, Zielberatung am 26.11.2026. Oben die Karte «Auf einen Blick» mit dem Label «Von KI zusammengefasst»: Haushalt, Ziel – Wohneigentum in etwa fünf Jahren –, was seit dem Erstgespräch geschehen ist und was offen bleibt. Darunter «Finanzielle Situation» mit zwei fehlenden Werten zuoberst und «Offene Punkte». Links die vier Schritte und die Beraterin Lea.",
    en: "The step ‘Gespräch vorbereiten’ (prepare the conversation) of the assistant in St.Galler Kantonalbank green, labelled in German: the Meier family, topic home ownership, an appointment on 26.11.2026. At the top the card ‘Auf einen Blick’ (at a glance), marked ‘Von KI zusammengefasst’ (summarised by AI): household, goal – buying a home in about five years –, what has happened since the first conversation and what is still open. Below it ‘Finanzielle Situation’ (financial situation) with two missing values first, and ‘Offene Punkte’ (open points). On the left the four steps and the adviser, Lea.",
  },
  // 2 · D1, lower half: sources and open points (screens_mb/s2.png)
  {
    de: "Der untere Teil von «Gespräch vorbereiten»: In «Finanzielle Situation» stehen «Monatlicher Sparspielraum» und «Laufende Ausgaben pro Monat» mit dem Chip «fehlt» zuoberst, darunter Einkommen und Guthaben bei der SGKB, jeder Wert mit seiner Quelle, etwa «Quelle: Kernbankensystem». Rechts «Offene Punkte» mit den Fragen, die im Gespräch zu klären sind, und «+ Frage ergänzen».",
    en: "The lower half of ‘Gespräch vorbereiten’, labelled in German: under ‘Finanzielle Situation’ the monthly savings margin and the monthly running costs come first, each with the chip ‘fehlt’ (missing), followed by income and savings at SGKB, every value with its source, such as ‘Quelle: Kernbankensystem’ (source: core banking system). On the right ‘Offene Punkte’ with the questions to clarify in the conversation, and ‘+ Frage ergänzen’ (add a question).",
  },
  // 3 · D2 "Gespräch nachbereiten" with the scan read in (screens_mb/s3.png)
  {
    de: "Der Schritt «Gespräch nachbereiten»: Über den «Notizen zum Gespräch» meldet ein Hinweis, dass «Beispiel-Scan Mappe Meier.pdf» eingelesen wurde und die Antworten unter den Fragen stehen; eine Stelle ist nicht lesbar, und Falschgelesenes ist nicht markiert. Darunter die Fragen der Mappe als Überschriften mit den eingelesenen Antworten, eine Stelle markiert mit «nicht lesbar». Oben rechts der Button «Handout-Entwurf erstellen».",
    en: "The step ‘Gespräch nachbereiten’ (follow up the conversation), labelled in German: above the notes, a notice says that ‘Beispiel-Scan Mappe Meier.pdf’ (sample scan of the Meier folder) was read in and the answers stand under their questions; one spot cannot be read, and misread text is not marked. Below it the folder’s questions as headings with the answers read in, one spot marked ‘nicht lesbar’ (unreadable). At the top right the button ‘Handout-Entwurf erstellen’ (create handout draft).",
  },
  // 4 · D3 "Handout entwerfen" with a hint selected (screens_mb/s4.png; s4b is D3 without a selected hint)
  {
    de: "Der Schritt «Handout entwerfen»: links das Handout für Familie Meier als A4-Dokument im Editor, mit dem Label «Von KI vorgeschlagen»; rechts die Spalte «3 KI-Hinweise» mit «Nochmals prüfen». Ausgewählt ist der Hinweis «Bitte prüfen – Aussage steht nicht in Ihren Notizen»: Dass die Preise weiter steigen, ist nur eine Vermutung. Im Handout ist der Satz «Die Preise werden bis dahin weiter steigen.» umrandet. Darunter die Hinweise «Angabe fehlt» und «Unklar».",
    en: "The step ‘Handout entwerfen’ (draft the handout), labelled in German: on the left the Meier family’s handout as an A4 document in the editor, marked ‘Von KI vorgeschlagen’ (suggested by AI); on the right the column ‘3 KI-Hinweise’ (3 AI hints) with ‘Nochmals prüfen’ (check again). The hint ‘Bitte prüfen’ (please check) is selected: the statement is not in the adviser’s notes – that prices will keep rising is only an assumption. In the handout, the sentence saying prices will keep rising is outlined. Below it the hints ‘Angabe fehlt’ (figure missing) and ‘Unklar’ (unclear).",
  },
  // 5 · D4 "Abschliessen", ready to close (screens_mb/s5.png)
  {
    de: "Der Schritt «Abschliessen»: «Handout für Familie Meier abschliessen» mit einer Vorschau des zweiseitigen Handouts, dem Versand – «Per E-Mail» ist gewählt, «Ausdrucken» und «In die E-Banking-App» nicht – und den zwei angekreuzten Bestätigungen «Ich bin die wichtigsten Punkte mit der Familie durchgegangen.» und «Die Assistenz hat dieses Handout mit KI entworfen. Ich habe es geprüft und übernehme die Verantwortung dafür.» Rechts «2 von 2 erledigt» und «Bereit zum Abschliessen».",
    en: "The step ‘Abschliessen’ (close), labelled in German: closing the Meier family’s handout, with a preview of the two-page handout, the delivery options – by e-mail is selected, print and the e-banking app are not – and both confirmations ticked: the adviser went through the main points with the family, and ‘The assistant drafted this handout with AI. I have checked it and take responsibility for it.’ On the right ‘2 von 2 erledigt’ (2 of 2 done) and ‘Bereit zum Abschliessen’ (ready to close).",
  },
];

/** Detail crops under the chapter texts (upload/c2–c5.png; c1, a crop of the D1 summary, is not used). */
export const cropAlt: { charter: Localized; after: Localized; handout: Localized; result: Localized } = {
  // upload/c2.png – D1 "Finanzielle Situation", missing values first
  charter: {
    de: "Ausschnitt aus «Finanzielle Situation», Gruppe «Einkommen und Ausgaben»: «Monatlicher Sparspielraum» und «Laufende Ausgaben pro Monat» sind gelb hinterlegt, «noch nicht erfasst» und tragen den Chip «fehlt». Darunter «Haushaltseinkommen brutto», 152'000.00 CHF pro Jahr, mit «Quelle: Notiz Erstgespräch».",
    en: "Detail of ‘Finanzielle Situation’ (financial situation), labelled in German: under income and expenses, the monthly savings margin and the monthly running costs are highlighted in yellow as not yet recorded, each with the chip ‘fehlt’ (missing). Below them the gross household income, CHF 152,000.00 a year, with its source: the note of the first conversation.",
  },
  // upload/c3.png – D2 notes read in from the scanned folder
  after: {
    de: "Ausschnitt aus den Notizen zum Gespräch, aus der gescannten Mappe eingelesen: Unter der Frage nach den Pensionskassenguthaben steht eine Antwort, in der ein Betrag mit «nicht lesbar» markiert ist. Darunter weitere Fragen der Mappe mit ihren Antworten, eine davon noch leer, und «Weitere Bemerkungen: Zwei Wege besprochen».",
    en: "Detail of the conversation notes read in from the scanned folder, in German: under the question about pension fund assets, one amount in the answer is marked ‘nicht lesbar’ (unreadable). Below it further questions from the folder with their answers, one still empty, and the further remarks: two options discussed.",
  },
  // upload/c4.png – D3 the selected hint "Bitte prüfen"
  handout: {
    de: "Ausschnitt aus der Hinweisspalte: «Bitte prüfen – Aussage steht nicht in Ihren Notizen. Dass die Preise weiter steigen, ist eine Vermutung. In Ihren Notizen steht nur: Preise können sich verändern.» Darunter die Quelle, die Notiz «Preise können sich verändern», und die Buttons «Erledigt», «Auf Notiz zurücksetzen» und «Entfernen».",
    en: "Detail of the hints column, in German: ‘Bitte prüfen’ (please check) – the statement is not in your notes. That prices will keep rising is an assumption; the notes only say that prices can change. Below it the source, the note itself, and the buttons ‘Erledigt’ (done), ‘Auf Notiz zurücksetzen’ (reset to note) and ‘Entfernen’ (remove).",
  },
  // upload/c5.png – D4 the two confirmations
  result: {
    de: "Ausschnitt «Bestätigen» mit zwei angekreuzten Kästchen: «Ich bin die wichtigsten Punkte mit der Familie durchgegangen.» und «Die Assistenz hat dieses Handout mit KI entworfen. Ich habe es geprüft und übernehme die Verantwortung dafür.» Darunter der Hinweis, dass man mit dem Abschluss bestätigt, Notiz und Handout geprüft zu haben, und dass das Handout einen als verantwortliche Beraterin nennt.",
    en: "Detail of ‘Bestätigen’ (confirm), in German, with two ticked boxes: ‘I went through the main points with the family.’ and ‘The assistant drafted this handout with AI. I have checked it and take responsibility for it.’ Below them a note that closing confirms the notes and the handout were checked, and that the handout names the adviser as responsible.",
  },
};

/**
 * The before/after panel under the process tiles. Order: before "Gespräch vorbereiten" (upload/old_d1.png), after
 * "Gespräch vorbereiten" (today's D1 top, as screens_mb/s1.png), before "Gemeinsam klären" (upload/old_d2.png), after
 * "Gespräch nachbereiten" (today's D2 with the scan read in, as screens_mb/s3.png). EN captions approved by Raphi.
 */
export const comparisonText: {
  figures: { alt: Localized; caption: Localized }[];
  caption: Localized;
} = {
  figures: [
    {
      alt: {
        de: "Früherer Stand von «Gespräch vorbereiten»: oben das Ziel der Familie mit den Zählern «3 bestätigt», «2 offen» und «3 Fragen»; links «Bekannte Angaben» mit den Chips «Bestätigt» und «Offen»; rechts «Offene Fragen für das Gespräch» zum Ankreuzen und darunter das Maskottchen neben dem Hinweis, dass zwei Angaben fehlen.",
        en: "Earlier version of ‘Gespräch vorbereiten’, labelled in German: at the top the family’s goal with the counters 3 confirmed, 2 open and 3 questions; on the left the known facts with the chips ‘Bestätigt’ (confirmed) and ‘Offen’ (open); on the right open questions for the conversation to tick, and below them the mascot next to a notice that two figures are missing.",
      },
      caption: {
        de: "Eine Liste zum Bestätigen: Chips «Bestätigt» und «Offen», Zähler und das Maskottchen neben dem Inhalt.",
        en: "A list to confirm: chips “Bestätigt” and “Offen”, counters, and the mascot next to the content.",
      },
    },
    {
      alt: {
        de: "Heutiger Stand von «Gespräch vorbereiten»: oben der Anlass «Zielberatung Wohneigentum» mit dem Termin, darunter «Auf einen Blick» mit dem Label «Von KI zusammengefasst», dann «Finanzielle Situation» mit den fehlenden Werten zuoberst und «Offene Punkte».",
        en: "Current version of ‘Gespräch vorbereiten’, labelled in German: at the top the occasion, a goal consultation on home ownership, with its appointment; below it ‘Auf einen Blick’ (at a glance), marked as summarised by AI; then the financial situation with the missing values first, and the open points.",
      },
      caption: {
        de: "Eine Übersicht: oben der Anlass mit Datum, die Zusammenfassung der Assistenz, jede Zahl mit ihrer Quelle, was fehlt zuerst.",
        en: "An overview: the occasion and its date on top, the assistant’s summary, every figure with its source, what is missing first.",
      },
    },
    {
      alt: {
        de: "Früherer Schritt «Gemeinsam klären»: «5 von 7 Punkten bestätigt», links «Gesprächsnotizen» mit Chips wie «Ziel», «Möglichkeit» und «Annahme», rechts «Festgehaltene Ergebnisse», jedes mit dem Chip «Bestätigt».",
        en: "The earlier step ‘Gemeinsam klären’ (clarify together), labelled in German: 5 of 7 points confirmed; on the left the conversation notes with chips such as goal, option and assumption; on the right the recorded results, each with the chip ‘Bestätigt’ (confirmed).",
      },
      caption: {
        de: "Beraterin oder Berater und Familie sollten die offenen Punkte gemeinsam am Bildschirm klären.",
        en: "Adviser and family were meant to clarify the open points together, at the screen.",
      },
    },
    {
      alt: {
        de: "Heutiger Schritt «Gespräch nachbereiten»: «Notizen zum Gespräch» mit dem Hinweis, dass die gescannte Mappe eingelesen wurde, und den Fragen der Mappe als Überschriften mit den Antworten darunter.",
        en: "The current step ‘Gespräch nachbereiten’ (follow up the conversation), labelled in German: the conversation notes with a notice that the scanned folder was read in, and the folder’s questions as headings with the answers below them.",
      },
      caption: {
        de: "Niemand nimmt einen Laptop ins Gespräch mit. Auf dem Tisch liegt eine gedruckte Mappe; die Notizen folgen danach.",
        en: "Nobody takes a laptop into the conversation. A printed folder lies on the table; the notes follow afterwards.",
      },
    },
  ],
  caption: {
    de: "Was sich nach der ersten Runde Fachfeedback im November 2026 geändert hat. Der Fall und alle seine Daten sind erfunden.",
    en: "What changed after the first round of expert feedback in November 2026. The case and all its data are invented.",
  },
};
