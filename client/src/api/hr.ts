import type {
  ApplicationDetail,
  ApplicationStatus,
  Department,
  EmployeeRow,
  EmployeeSkill,
  HrApplicationRow,
  HrDashboard,
  HrJobDetails,
  HrJobRow,
  JobStatus,
  Profile,
  ProficiencyLevel,
  Role,
} from "../types";
import { api, queryString } from "./client";

export interface JobPayload {
  title: string;
  department_id: number;
  description: string;
  skills: { skill_name: string; required_level: ProficiencyLevel }[];
}

export interface EmployeePayload {
  name: string;
  job_title: string;
  phone: string;
  department_id: number | null;
  manager_id: number | null;
}

export interface NewUserPayload {
  name: string;
  email: string;
  password: string;
  role: Role;
  department_id: number | null;
  manager_id: number | null;
  job_title: string;
}

// All calls to /api/hr/*
export const hrApi = {
  getDashboard: () => api.get<HrDashboard>("/api/hr/dashboard"),

  // employees and accounts
  listEmployees: (filters: { search?: string; role?: string; department_id?: string } = {}) =>
    api.get<{ employees: EmployeeRow[] }>(`/api/hr/employees${queryString(filters)}`),
  getEmployee: (id: number) =>
    api.get<{ profile: Profile; skills: EmployeeSkill[] }>(`/api/hr/employees/${id}`),
  updateEmployee: (id: number, data: EmployeePayload) =>
    api.put<{ profile: Profile }>(`/api/hr/employees/${id}`, data),
  changeRole: (id: number, role: Role) =>
    api.patch<{ profile: Profile }>(`/api/hr/employees/${id}/role`, { role }),
  createUser: (data: NewUserPayload) =>
    api.post<{ user: { id: number } }>("/api/hr/users", data),
  createDepartment: (name: string) =>
    api.post<{ department: Department }>("/api/hr/departments", { name }),

  // jobs
  listJobs: (status?: string) => api.get<{ jobs: HrJobRow[] }>(`/api/hr/jobs${queryString({ status })}`),
  getJob: (id: number | string) => api.get<{ job: HrJobDetails }>(`/api/hr/jobs/${id}`),
  createJob: (data: JobPayload & { status: "Draft" | "Published" }) =>
    api.post<{ job: HrJobDetails }>("/api/hr/jobs", data),
  updateJob: (id: number | string, data: JobPayload) =>
    api.put<{ job: HrJobDetails }>(`/api/hr/jobs/${id}`, data),
  setJobStatus: (id: number, status: Extract<JobStatus, "Published" | "Closed">) =>
    api.patch<{ job: HrJobDetails }>(`/api/hr/jobs/${id}/status`, { status }),
  deleteJob: (id: number) => api.delete<{ message: string }>(`/api/hr/jobs/${id}`),

  // applications
  listApplications: (filters: { status?: string; job_id?: string } = {}) =>
    api.get<{ applications: HrApplicationRow[] }>(`/api/hr/applications${queryString(filters)}`),
  getApplication: (id: number | string) =>
    api.get<{ application: ApplicationDetail }>(`/api/hr/applications/${id}`),
  assignManager: (id: number, managerUserId: number) =>
    api.patch<{ application: ApplicationDetail }>(`/api/hr/applications/${id}/assign`, {
      manager_id: managerUserId,
    }),
  setFinalStatus: (id: number, status: Extract<ApplicationStatus, "Selected" | "Rejected">) =>
    api.patch<{ application: ApplicationDetail }>(`/api/hr/applications/${id}/status`, { status }),
};
