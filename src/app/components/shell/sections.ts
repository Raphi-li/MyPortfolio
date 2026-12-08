// The sections of the one-pager as the shell sees them: their order, their paths under the hash router and which
// menu title stands for them. The section ids themselves are defined by components/onepager/Section.tsx.
import type { SectionId } from "../onepager/Section";

/** Page order (handoff "Sections, order and anchors"). */
export const SECTION_IDS: readonly SectionId[] = ["top", "projects", "me", "awards", "experience", "hobbies", "contact"];

/** The three titles of the menu pill. */
export type MenuKey = "projects" | "me" | "contact";

/** Scroll-spy rule: no title on the hero, "Me" for the whole block about him, "Contact" to the page end. */
export const MENU_OF_SECTION: Record<SectionId, MenuKey | null> = {
  top: null,
  projects: "projects",
  me: "me",
  awards: "me",
  experience: "me",
  hobbies: "me",
  contact: "contact",
};

/** Route of the home page; every section has a path of its own (`/projects`, `/contact`, …), the hero is `/`. */
export const HOME_ROUTE_ID = "home";
/** Route of a case-study page (`/projects/:id`). */
export const PROJECT_ROUTE_ID = "project";

export function sectionPath(id: SectionId): string {
  return id === "top" ? "/" : `/${id}`;
}

/**
 * The section a router path stands for.
 * `undefined`: not a path of the home page (two or more segments, e.g. `/projects/spryte`).
 * `null`: one segment that is no section (the home route redirects it to `/`).
 */
export function sectionOfPath(pathname: string): SectionId | null | undefined {
  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) return "top";
  if (segments.length > 1) return undefined;
  const id = segments[0].toLowerCase();
  if (id === "top") return null;
  return (SECTION_IDS as readonly string[]).includes(id) ? (id as SectionId) : null;
}

export function prefersReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
