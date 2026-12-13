import type { CatalogSkill, Department } from "../types";
import { api } from "./client";

// Lists used by dropdowns. Any logged-in user may read them.
export const commonApi = {
  getDepartments: () => api.get<{ departments: Department[] }>("/api/departments"),
  getSkills: () => api.get<{ skills: CatalogSkill[] }>("/api/skills"),
};
