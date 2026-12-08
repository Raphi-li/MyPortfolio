import { createHashRouter } from "react-router";
import { Layout } from "./components/Layout";
import { Home } from "./pages/Home";
import { ProjectDetail } from "./pages/ProjectDetail";
import { Accessibility } from "./pages/Accessibility";
import { RedirectHome } from "./components/shell/RedirectHome";
import { HOME_ROUTE_ID, PROJECT_ROUTE_ID } from "./components/shell/sections";

export const router = createHashRouter([
  {
    path: "/",
    Component: Layout,
    children: [
      // The one-pager. ONE route with an optional segment, so `/`, `/projects`, `/me`, `/awards`, `/experience`,
      // `/hobbies` and `/contact` (the old pages are sections now) keep the same page mounted and only scroll it
      // (components/shell/useSectionRouting.ts). A single unknown segment is sent to `/` by that hook.
      { id: HOME_ROUTE_ID, path: ":section?", Component: Home },
      { id: PROJECT_ROUTE_ID, path: "projects/:id", Component: ProjectDetail },
      { id: "accessibility", path: "accessibility", Component: Accessibility },
      { path: "*", Component: RedirectHome },
    ],
  },
]);
