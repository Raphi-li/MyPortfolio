import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { ArrowUp, Pencil, RotateCcw, Send } from "lucide-react";
import { useLanguage } from "../../../context/LanguageContext";
import avatarImg from "../../../../assets/home/Raphi_Mii_4K.webp";

type Step = "name" | "email" | "message" | "confirm" | "sending" | "done" | "failed";
type Bubble = { id: number; from: "raphi" | "me"; text: string; status?: string; summary?: { name: string; email: string; message: string } };

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/**
 * Contact as an iMessage conversation: Raphi asks, the visitor answers in the compose bar. Taken over unchanged from
 * the old Contact page, except for when it begins: the window is far down the one-pager, so the conversation starts
 * when the window first comes into view (or gets focus) instead of on page load – otherwise nobody would see Raphi
 * typing and screen readers would announce his messages while the visitor is still at the top of the page.
 */
export function MessageWindow({ className = "" }: { className?: string }) {
  const { lang } = useLanguage();
  const de = lang === "de";
  const reduceMotion = useReducedMotion();

  const [bubbles, setBubbles] = useState<Bubble[]>([]);
  const [typing, setTyping] = useState(false);
  const [step, setStep] = useState<Step>("name");
  const [draft, setDraft] = useState("");
  const [answers, setAnswers] = useState({ name: "", email: "", message: "" });
  const [run, setRun] = useState(0); // counts the conversations; see the list below
  const nextId = useRef(0);
  const timers = useRef<number[]>([]);
  const rootRef = useRef<HTMLElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const newMessageRef = useRef<HTMLButtonElement>(null);
  const lastPointer = useRef(-Infinity); // time of the last pointer press on the field
  // Keyboard focus follows the conversation: the control that appears next takes it over (set when Raphi's last
  // message of a step has arrived, carried out once the control is on screen)
  const [focusNext, setFocusNext] = useState<"edit" | "new" | null>(null);

  /** Moves the focus only while it is inside this window – never away from where the visitor went – and never
      scrolls the page (or the conversation). `orDocument`: also when nothing has the focus (Safari does not focus a
      button on click). */
  const keepFocus = (el: HTMLElement | null, orDocument = false) => {
    const root = rootRef.current;
    const active = document.activeElement;
    const inside = !!root && root.contains(active);
    if (el && active !== el && (inside || (orDocument && (!active || active === document.body)))) el.focus({ preventScroll: true });
  };

  // True from the moment the window was first seen
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setSeen(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setSeen(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Raphi "types" for a moment before each message appears
  const say = (texts: string[], then?: () => void) => {
    const pause = reduceMotion ? 150 : 900;
    let delay = 0;
    texts.forEach((text, i) => {
      timers.current.push(window.setTimeout(() => setTyping(true), delay));
      delay += pause + Math.min(text.length * 12, 700);
      timers.current.push(
        window.setTimeout(() => {
          setTyping(false);
          setBubbles((b) => [...b, { id: nextId.current++, from: "raphi", text }]);
          if (i === texts.length - 1) then?.();
        }, delay),
      );
      delay += 250;
    });
  };

  const start = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    // "New message": its button disappears, the field takes the focus
    keepFocus(inputRef.current);
    setFocusNext(null);
    setRun((r) => r + 1);
    setTyping(false);
    setBubbles([]);
    setAnswers({ name: "", email: "", message: "" });
    setDraft("");
    setStep("name");
    say(
      de
        ? ["Hallo! 👋", "Schön, dass du vorbeischaust. Ich freue mich über jede Nachricht.", "Wie heisst du?"]
        : ["Hi there! 👋", "Great to have you here. I'm happy about every message.", "What's your name?"],
    );
  };

  // Start the conversation when the window is first seen; restart it when the language changes
  useEffect(() => {
    if (!seen) return;
    start();
    return () => timers.current.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lang, seen]);

  // Hand the focus to the control that just appeared ("Edit" at the confirm step and after a failure, "New message"
  // after sending)
  useEffect(() => {
    if (!focusNext) return;
    const target = focusNext === "edit" ? editRef.current : newMessageRef.current;
    if (!target) return;
    keepFocus(target);
    setFocusNext(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focusNext, step, typing, bubbles]);

  // Keep the newest message in view (scrolls the conversation only, never the page)
  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }, [bubbles, typing, step, reduceMotion]);

  /** Sends the message directly via Formspree (no mail app). */
  const send = async () => {
    const data = answers;
    // The buttons disappear while sending: the (read-only) field holds the focus, its label says "Sending …"
    keepFocus(inputRef.current);
    setStep("sending");
    setBubbles((b) => [...b, { id: nextId.current++, from: "me", text: de ? "Ja, senden" : "Yes, send it" }]);
    let ok = false;
    try {
      const response = await fetch("https://formspree.io/f/xkopgkeq", {
        method: "POST",
        body: JSON.stringify(data),
        headers: { Accept: "application/json", "Content-Type": "application/json" },
      });
      ok = response.ok;
    } catch {
      ok = false;
    }
    if (!ok) {
      setStep("failed");
      say([
        de
          ? "Oh nein, das hat gerade nicht geklappt. Deine Nachricht ist noch da – versuch es gleich nochmal."
          : "Oh no, that didn't work just now. Your message is still here – please try again.",
      ], () => setFocusNext("edit"));
      return;
    }
    setBubbles((b) => b.map((x, i) => (i === b.length - 1 ? { ...x, status: de ? "Zugestellt" : "Delivered" } : x)));
    setStep("done");
    say(
      de
        ? [`Danke, ${data.name}! Deine Nachricht ist angekommen.`, "Ich melde mich so bald wie möglich bei dir. 🙌"]
        : [`Thanks, ${data.name}! Your message arrived.`, "I'll get back to you as soon as I can. 🙌"],
      () => setFocusNext("new"),
    );
  };

  /** Back to the message step with the text pre-filled. */
  const edit = () => {
    setBubbles((b) => [...b, { id: nextId.current++, from: "me", text: de ? "Nochmal bearbeiten" : "Edit it" }]);
    setDraft(answers.message);
    setStep("message");
    keepFocus(inputRef.current, true);
    say([de ? "Kein Problem. Pass deine Nachricht an und schick sie mir nochmal." : "No problem. Adjust your message and send it again."], () =>
      keepFocus(inputRef.current, true),
    );
  };

  const onSubmit = (e: { preventDefault: () => void }) => {
    e.preventDefault();
    const value = draft.trim();
    if (!value || typing || !["name", "email", "message"].includes(step)) return;
    setBubbles((b) => [...b, { id: nextId.current++, from: "me", text: value }]);
    setDraft("");

    if (step === "name") {
      setAnswers((a) => ({ ...a, name: value }));
      setStep("email");
      say(
        de
          ? [`Freut mich, ${value}!`, "Unter welcher E-Mail-Adresse kann ich dir antworten?"]
          : [`Nice to meet you, ${value}!`, "Which email address can I reply to?"],
      );
    } else if (step === "email") {
      if (!isEmail(value)) {
        say([de ? "Hmm, das sieht nicht nach einer E-Mail-Adresse aus. Probierst du es nochmal?" : "Hmm, that doesn't look like an email address. Try again?"]);
        return;
      }
      setAnswers((a) => ({ ...a, email: value }));
      setStep("message");
      say([de ? "Perfekt. Und was möchtest du mir sagen?" : "Perfect. And what would you like to tell me?"]);
    } else if (step === "message") {
      const data = { ...answers, message: value };
      setAnswers(data);
      setStep("confirm");
      say([de ? "Hier nochmal alles auf einen Blick:" : "Here's everything at a glance:"], () => {
        setBubbles((b) => [...b, { id: nextId.current++, from: "raphi", text: "", summary: data }]);
        say([de ? "Soll ich die Nachricht so senden?" : "Shall I send it like this?"], () => setFocusNext("edit"));
      });
    }
    inputRef.current?.focus();
  };

  const placeholder = {
    name: de ? "Dein Name" : "Your name",
    email: de ? "deine@email.ch" : "your@email.com",
    message: de ? "Deine Nachricht" : "Your message",
    confirm: de ? "Bitte bestätigen" : "Please confirm",
    sending: de ? "Wird gesendet …" : "Sending …",
    done: de ? "Nachricht gesendet" : "Message sent",
    failed: de ? "Nicht gesendet" : "Not sent",
  }[step];
  // Read-only (not disabled) between the steps: a disabled field would drop the keyboard focus to the document
  const inputDisabled = !["name", "email", "message"].includes(step);

  return (
    <section
      ref={rootRef}
      onFocus={() => setSeen(true)}
      aria-label={de ? "Nachricht an Raphaël" : "Message to Raphaël"}
      className={`flex h-[620px] flex-col overflow-hidden rounded-[32px] border border-black/5 bg-white shadow-[0_40px_80px_-40px_rgba(0,0,0,0.35)] dark:border-white/10 dark:bg-[#1c1c1e] ${className}`}
    >
      {/* Header */}
      <div className="shrink-0 flex flex-col items-center gap-1 py-4 bg-[#f5f5f7]/90 dark:bg-[#2c2c2e]/90 backdrop-blur-xl [@media(prefers-reduced-transparency:reduce)]:bg-[#f5f5f7] dark:[@media(prefers-reduced-transparency:reduce)]:bg-[#2c2c2e] [@media(prefers-reduced-transparency:reduce)]:backdrop-blur-none border-b border-black/5 dark:border-white/10">
        <div className="w-10 h-10 rounded-full overflow-hidden bg-gradient-to-b from-[#d2d2d7] to-[#a1a1a6] dark:from-[#48484a] dark:to-[#2c2c2e]">
          <img src={avatarImg} alt="" aria-hidden="true" className="w-full h-full object-cover object-top scale-[1.35] translate-y-[14%]" />
        </div>
        <span className="text-xs font-medium text-[#1d1d1f] dark:text-[#f5f5f7]">Raphi</span>
      </div>

      {/* Conversation */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 md:px-6 py-6 space-y-2" role="log" aria-live="polite">
        <p className="text-center text-xs text-[#5e5e63] dark:text-[#b8b8b8] mb-4">{de ? "Heute" : "Today"}</p>
        {/* A new list per conversation: on a restart in the middle of an animation the old messages would
            otherwise stay next to the new ones for a few seconds */}
        <AnimatePresence key={run} initial={false}>
          {bubbles.map((b, i) => {
            const mine = b.from === "me";
            const lastOfGroup = bubbles[i + 1]?.from !== b.from;
            return (
              <motion.div
                key={b.id}
                layout
                initial={{ opacity: 0, y: 12, scale: 0.92 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 380, damping: 28 }}
                className={`flex flex-col ${mine ? "items-end" : "items-start"} ${lastOfGroup ? "pb-2" : ""}`}
                style={{ transformOrigin: mine ? "bottom right" : "bottom left" }}
              >
                <p
                  className={`max-w-[80%] px-4 py-2.5 text-[15px] leading-snug whitespace-pre-wrap break-words ${
                    mine
                      ? "bg-[#0a84ff] text-white rounded-[20px] rounded-br-[6px]"
                      : "bg-[#e9e9eb] dark:bg-[#3a3a3c] text-[#1d1d1f] dark:text-[#f5f5f7] rounded-[20px] rounded-bl-[6px]"
                  }`}
                >
                  {b.summary ? (
                    <span className="block min-w-[220px]">
                      <span className="block text-xs text-[#5e5e63] dark:text-[#b8b8b8]">{de ? "Name" : "Name"}</span>
                      <span className="block font-medium mb-2">{b.summary.name}</span>
                      <span className="block text-xs text-[#5e5e63] dark:text-[#b8b8b8]">{de ? "E-Mail" : "Email"}</span>
                      <span className="block font-medium mb-2 break-all">{b.summary.email}</span>
                      <span className="block text-xs text-[#5e5e63] dark:text-[#b8b8b8]">{de ? "Nachricht" : "Message"}</span>
                      <span className="block">{b.summary.message}</span>
                    </span>
                  ) : (
                    b.text
                  )}
                </p>
                {b.status && <span className="mt-1 mr-1 text-[11px] text-[#5e5e63] dark:text-[#b8b8b8]">{b.status}</span>}
              </motion.div>
            );
          })}
          {typing && (
            <motion.div
              key="typing"
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.8 }}
              className="flex items-start"
              style={{ transformOrigin: "bottom left" }}
              role="status"
            >
              <span className="sr-only">{de ? "Raphi schreibt" : "Raphi is typing"}</span>
              <span aria-hidden="true" className="flex gap-1 px-4 py-3.5 rounded-[20px] rounded-bl-[6px] bg-[#e9e9eb] dark:bg-[#3a3a3c]">
                {[0, 1, 2].map((d) => (
                  <motion.span
                    key={d}
                    className="w-2 h-2 rounded-full bg-[#8e8e93]"
                    animate={reduceMotion ? undefined : { opacity: [0.3, 1, 0.3], y: [0, -2, 0] }}
                    transition={{ duration: 1, repeat: Infinity, delay: d * 0.15 }}
                  />
                ))}
              </span>
            </motion.div>
          )}
        </AnimatePresence>

        {(step === "confirm" || step === "failed") && !typing && bubbles[bubbles.length - 1]?.from === "raphi" && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              ref={editRef}
              type="button"
              onClick={edit}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#0a84ff] text-[#0a84ff] text-sm font-medium hover:bg-[#0a84ff]/10 transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0066cc]"
            >
              <Pencil size={14} aria-hidden="true" />
              {de ? "Bearbeiten" : "Edit"}
            </button>
            <button
              type="button"
              onClick={send}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0a84ff] text-white text-sm font-medium hover:bg-[#0071e3] transition-colors focus:outline-hidden focus-visible:ring-2 focus-visible:ring-[#0066cc] focus-visible:ring-offset-2"
            >
              <Send size={14} aria-hidden="true" />
              {step === "failed" ? (de ? "Nochmal senden" : "Try again") : de ? "Ja, senden" : "Yes, send it"}
            </button>
          </motion.div>
        )}

        {step === "done" && !typing && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="flex justify-center pt-6">
            <button
              ref={newMessageRef}
              type="button"
              onClick={start}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#f5f5f7] dark:bg-[#2c2c2e] text-sm font-medium text-[#1d1d1f] dark:text-[#f5f5f7] hover:bg-[#e8e8ed] dark:hover:bg-[#3a3a3c] transition-colors"
            >
              <RotateCcw size={14} aria-hidden="true" />
              {de ? "Neue Nachricht" : "New message"}
            </button>
          </motion.div>
        )}
      </div>

      {/* Compose bar. data-character-duck: on phones the 3D character ducks in its corner while this row is where
          it would stand (contracts: character hooks), so the field and the send button stay free at the page end. */}
      <form onSubmit={onSubmit} data-character-duck className="shrink-0 flex items-end gap-2 px-3 md:px-4 py-3 border-t border-black/5 dark:border-white/10 bg-white dark:bg-[#1c1c1e]">
        <label htmlFor="contact-compose" className="sr-only">
          {placeholder}
        </label>
        <textarea
          id="contact-compose"
          ref={inputRef}
          rows={1}
          value={draft}
          readOnly={inputDisabled}
          aria-disabled={inputDisabled || undefined}
          onChange={(e) => setDraft(e.target.value)}
          // Coming from outside the window (Tab, Shift+Tab): Chrome only scrolls a text field until its caret line
          // shows, which can leave the field's lower part below the window edge. Bring the whole field in, clear of
          // the fade and the menu pill (its scroll margins, theme.css). Focus moves inside the window never scroll.
          // Not after a click or tap: the field is where the pointer is, the page must not move under it.
          onPointerDown={() => (lastPointer.current = performance.now())}
          onFocus={(e) => {
            const from = e.relatedTarget;
            if (!from || rootRef.current?.contains(from) || performance.now() - lastPointer.current < 1000) return;
            e.currentTarget.scrollIntoView({ block: "nearest" });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              onSubmit(e);
            }
          }}
          placeholder={placeholder}
          autoComplete={step === "name" ? "name" : step === "email" ? "email" : "off"}
          inputMode={step === "email" ? "email" : "text"}
          className="flex-1 resize-none max-h-32 rounded-[20px] border border-[#86868b] dark:border-[#8e8e93] bg-transparent px-4 py-2.5 text-[15px] text-[#1d1d1f] dark:text-[#f5f5f7] placeholder:text-[#5e5e63] dark:placeholder:text-[#b8b8b8] focus:border-[#0a84ff] aria-disabled:border-[#86868b]/60 dark:aria-disabled:border-[#8e8e93]/60 aria-disabled:placeholder:text-[#5e5e63]/60 dark:aria-disabled:placeholder:text-[#b8b8b8]/60"
        />
        <button
          type="submit"
          disabled={!draft.trim() || typing || inputDisabled}
          aria-label={de ? "Senden" : "Send"}
          className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center bg-[#0a84ff] text-white transition-all hover:bg-[#0071e3] disabled:bg-[#d2d2d7] dark:disabled:bg-[#48484a] disabled:cursor-default"
        >
          <ArrowUp size={20} strokeWidth={2.5} />
        </button>
      </form>
    </section>
  );
}
