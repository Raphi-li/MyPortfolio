import type { ProjectLinks } from "../types";

// View-only prototype: the published Figma Make site (loads without a Figma login). The Figma Make file link
// returned 403 when logged out (checked 2026-12-10), so it is not used. Never link an editable file.
export const links: ProjectLinks = {
  prototype: "https://small-marble-56063092.figma.site",
};
