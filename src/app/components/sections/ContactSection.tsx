// Contact (Raphi's frame 70:495 / D7 / M7). From `lg` up: message window (466 × 620) on the left, the plain block
// with name, links and university (362 px) on the right; the free space under the block belongs to the 3D character.
// Below `lg`: block, 170 px of free space, message window. (The space was drawn for the character coming up beside
// the block; since 2026-12-08 it stays at its resting place on phones, so the space is only a distance now – with the
// credit line of the 3D character at its top.)
// Outer spacing and heading style come from Section / SectionHeading.
import { Instagram, Linkedin } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { translations } from "../../translations";
import { Section, SectionHeading } from "../onepager/Section";
import { MessageWindow } from "./contact/MessageWindow";

const LINKEDIN = "https://www.linkedin.com/in/rapha%C3%ABl-seiler-47b3a1338";
const INSTAGRAM = "https://www.instagram.com/seiler_raphi/";

const actions = [
  { label: "LinkedIn", icon: Linkedin, href: LINKEDIN },
  { label: "Instagram", icon: Instagram, href: INSTAGRAM },
];

export function ContactSection() {
  const { lang } = useLanguage();
  const t = translations[lang];
  const de = lang === "de";

  return (
    <Section id="contact">
      <SectionHeading id="contact">{t.contact.title}</SectionHeading>

      {/* The block comes first in the page (phones show it first); from `lg` up it sits in the right column. */}
      <div className="flex flex-col gap-8 lg:grid lg:grid-cols-[466px_362px] lg:items-start lg:justify-between lg:gap-0">
        {/* From `lg` up the 3D character stands under this block at the page end (contracts: data-character-contact) */}
        <div data-character-contact className="mx-auto w-full max-w-[362px] lg:col-start-2 lg:row-start-1 lg:mx-0">
          <div className="text-center">
            <h3 className="text-[#1d1d1f] dark:text-[#f5f5f7]">Raphaël Seiler</h3>
            <p className="mt-1 text-base leading-6 text-[#5e5e63] dark:text-[#b8b8b8]">{de ? "Digital Design Student" : "Digital Design student"}</p>

            <div className="mt-8 flex justify-center gap-6">
              {actions.map(({ label, icon: Icon, href }) => (
                <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="group flex flex-col items-center gap-2 rounded-2xl px-3 py-2">
                  <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#0066cc] shadow-sm transition-transform group-hover:scale-110 group-active:scale-95 dark:bg-[#2c2c2e] dark:text-[#4da6ff]">
                    <Icon size={20} aria-hidden="true" />
                  </span>
                  <span className="text-xs font-medium text-[#0066cc] dark:text-[#4da6ff]">{label}</span>
                </a>
              ))}
            </div>
          </div>

          <dl className="mt-8 rounded-2xl bg-white text-left dark:bg-[#2c2c2e]">
            <div className="px-5 py-3">
              <dt className="text-xs text-[#5e5e63] dark:text-[#b8b8b8]">{de ? "Hochschule" : "University"}</dt>
              <dd className="text-[#1d1d1f] dark:text-[#f5f5f7]">
                {de ? "OST – Ostschweizer Fachhochschule" : "OST – Eastern Switzerland University of Applied Sciences"}
              </dd>
            </div>
          </dl>
        </div>

        {/* Credit for the 3D character. Phones: at the top of the 170 px distance between block and message window,
            which stays 170 px – nothing moves, and at the page end it lies far above the resting character and the
            send button. From `lg` up: under the message window in the left column, left of the window centre and
            so clear of the character at the Contact place and of the menu pill. Muted 13 px as the model credits of
            the project pages (projectDetail). */}
        <div className="h-[170px] lg:col-start-1 lg:row-start-2 lg:mt-8 lg:h-auto">
          <p className="mx-auto max-w-[362px] text-center text-[0.8125rem] leading-[1.5] text-[#5e5e63] dark:text-[#b8b8b8] lg:mx-0 lg:max-w-[466px] lg:text-left">
            {t.contact.characterCredit}
          </p>
        </div>

        <MessageWindow className="mx-auto w-full max-w-[466px] lg:col-start-1 lg:row-start-1 lg:mx-0" />
      </div>
    </Section>
  );
}
