import type { ApplicationStatus, JobStatus, ProficiencyLevel } from "./types";

export const PROFICIENCY_LEVELS: ProficiencyLevel[] = ["Beginner", "Intermediate", "Advanced", "Expert"];
export const JOB_STATUSES: JobStatus[] = ["Draft", "Published", "Closed"];
export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "Submitted",
  "Under Review",
  "Selected",
  "Rejected",
];
