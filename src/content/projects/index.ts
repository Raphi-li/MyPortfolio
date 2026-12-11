import type { Award, Project } from "./types";
import { spryte } from "./spryte";
import { lakers } from "./lakers";
import { migros } from "./migros";
import { sgkb } from "./sgkb";
// Archived (not listed, folder kept for later): ./fishing – Helvetic Fishing Co.

export type {
  Project,
  Award,
  Localized,
  TitledText,
  Figure,
  DeviceId,
  DeviceSide,
  DeviceScreen,
  DeviceStill,
  StoryChapter,
  StoryStep,
  DeviceCrossing,
  ChapterText,
  Credit,
  DetailCrop,
  ComparisonFigure,
  SectionHeadings,
  ProjectVideo,
  VideoTrack,
} from "./types";

/**
 * All projects, in display order (first = featured). To add a project, copy a project folder and list it here. To
 * archive one, take it out of this list and keep its folder: it leaves the Projects grid, the "Next project" chain and
 * the awards, and its address shows "Project not found." (Raphi's order of 2026-12-10; Fishing archived.)
 */
export const projects: Project[] = [migros, lakers, sgkb, spryte];

export const getProject = (id: string) => projects.find((p) => p.meta.id === id);

/** Every award with the project it belongs to. */
export const allAwards: { award: Award; project: Project }[] = projects.flatMap((project) =>
  project.awards.map((award) => ({ award, project })),
);
