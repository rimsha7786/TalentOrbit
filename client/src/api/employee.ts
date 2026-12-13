import type {
  EmployeeDashboard,
  EmployeeSkill,
  JobDetails,
  JobListItem,
  MatchResult,
  MyApplication,
  Profile,
  ProficiencyLevel,
} from "../types";
import { api, queryString } from "./client";

// All calls to /api/employee/*
export const employeeApi = {
  getDashboard: () => api.get<EmployeeDashboard>("/api/employee/dashboard"),

  getProfile: () => api.get<{ profile: Profile; skills: EmployeeSkill[] }>("/api/employee/profile"),
  updateProfile: (data: { name: string; phone: string; job_title: string }) =>
    api.put<{ profile: Profile }>("/api/employee/profile", data),

  addSkill: (skillName: string, level: ProficiencyLevel) =>
    api.post<{ skill: EmployeeSkill }>("/api/employee/skills", {
      skill_name: skillName,
      proficiency_level: level,
    }),
  updateSkill: (id: number, level: ProficiencyLevel) =>
    api.put<{ skill: EmployeeSkill }>(`/api/employee/skills/${id}`, { proficiency_level: level }),
  deleteSkill: (id: number) => api.delete<{ message: string }>(`/api/employee/skills/${id}`),

  listJobs: (filters: { search?: string; department_id?: string } = {}) =>
    api.get<{ jobs: JobListItem[] }>(`/api/employee/jobs${queryString(filters)}`),
  getJob: (id: number | string) =>
    api.get<{ job: JobDetails; match: MatchResult }>(`/api/employee/jobs/${id}`),
  applyToJob: (id: number) => api.post<{ application: { id: number } }>(`/api/employee/jobs/${id}/apply`),

  listApplications: () => api.get<{ applications: MyApplication[] }>("/api/employee/applications"),
};
