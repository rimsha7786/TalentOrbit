// All fixed values in one place. The database CHECK constraints (db/schema.sql)
// use exactly the same values.

export const ROLES = ["HR_ADMIN", "MANAGER", "EMPLOYEE"] as const;
export type Role = (typeof ROLES)[number];

export const PROFICIENCY_LEVELS = ["Beginner", "Intermediate", "Advanced", "Expert"] as const;
export type ProficiencyLevel = (typeof PROFICIENCY_LEVELS)[number];

export const JOB_STATUSES = ["Draft", "Published", "Closed"] as const;
export type JobStatus = (typeof JOB_STATUSES)[number];

// Submitted -> Under Review (HR assigns a manager) -> Selected / Rejected (HR decides)
export const APPLICATION_STATUSES = ["Submitted", "Under Review", "Selected", "Rejected"] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];

export const FINAL_STATUSES = ["Selected", "Rejected"] as const;

export const RECOMMENDATIONS = ["Recommended", "Not Recommended"] as const;
export type Recommendation = (typeof RECOMMENDATIONS)[number];
