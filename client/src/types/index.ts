// TypeScript shapes of the data the backend sends. They match server/API.md.

export type Role = "HR_ADMIN" | "MANAGER" | "EMPLOYEE";
export type ProficiencyLevel = "Beginner" | "Intermediate" | "Advanced" | "Expert";
export type JobStatus = "Draft" | "Published" | "Closed";
export type ApplicationStatus = "Submitted" | "Under Review" | "Selected" | "Rejected";
export type Recommendation = "Recommended" | "Not Recommended";

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface Department {
  id: number;
  name: string;
}

export interface CatalogSkill {
  id: number;
  name: string;
}

// A skill an employee has. "id" is the employee_skills row id.
export interface EmployeeSkill {
  id: number;
  skill_id: number;
  skill_name: string;
  proficiency_level: ProficiencyLevel;
}

export interface RequiredSkill {
  skill_id: number;
  skill_name: string;
  required_level: ProficiencyLevel;
}

export interface Profile {
  employee_id: number;
  user_id: number;
  name: string;
  email: string;
  role: Role;
  job_title: string | null;
  phone: string | null;
  department_id: number | null;
  department_name: string | null;
  manager_id: number | null;
  manager_name: string | null;
}

// ----- Skill matching -----
export interface MatchResult {
  percentage: number;
  total_required_points: number;
  total_earned_points: number;
  matching_skills: { skill_name: string; required_level: string; employee_level: string }[];
  weaker_skills: { skill_name: string; required_level: string; employee_level: string }[];
  missing_skills: { skill_name: string; required_level: string }[];
}

// ----- Employee -----
export interface EmployeeDashboard {
  name: string;
  available_jobs: number;
  applications_count: number;
  skills_count: number;
  profile_completion: number;
  recent_applications: { id: number; job_title: string; status: ApplicationStatus; applied_at: string }[];
}

export interface JobListItem {
  id: number;
  title: string;
  created_at: string;
  department_id: number | null;
  department_name: string | null;
  has_applied: boolean;
  short_description: string;
  match_percentage: number;
}

export interface JobDetails {
  id: number;
  title: string;
  description: string;
  created_at: string;
  department_id: number | null;
  department_name: string | null;
  has_applied: boolean;
  required_skills: RequiredSkill[];
}

export interface MyApplication {
  id: number;
  job_id: number;
  job_title: string;
  department_name: string | null;
  status: ApplicationStatus;
  applied_at: string;
}

// ----- Manager -----
export interface ManagerDashboard {
  assigned_reviews: number;
  pending_reviews: number;
  team_members: number;
  recent_pending_reviews: {
    id: number;
    employee_name: string;
    job_title: string;
    status: ApplicationStatus;
    applied_at: string;
  }[];
}

export interface TeamMember {
  employee_id: number;
  name: string;
  email: string;
  job_title: string | null;
  department_name: string | null;
}

export interface ManagerApplicationRow {
  id: number;
  status: ApplicationStatus;
  applied_at: string;
  job_id: number;
  job_title: string;
  employee_id: number;
  employee_name: string;
  recommendation: Recommendation | null;
  has_review: boolean;
  match_percentage: number;
}

export interface Review {
  comments: string;
  recommendation: Recommendation;
  reviewed_at: string;
  manager_name: string | null;
}

// One application with everything needed to review it (used by manager and HR)
export interface ApplicationDetail {
  id: number;
  status: ApplicationStatus;
  applied_at: string;
  assigned_manager: { id: number; name: string } | null;
  applicant: {
    employee_id: number;
    name: string;
    job_title: string | null;
    department: string | null;
    skills: EmployeeSkill[];
    email?: string; // HR only
    phone?: string | null; // HR only
  };
  job: {
    id: number;
    title: string;
    department: string | null;
    description: string;
    status: JobStatus;
    required_skills: RequiredSkill[];
  };
  match: MatchResult;
  review: Review | null;
}

// ----- HR -----
export interface HrDashboard {
  total_employees: number;
  users_by_role: Record<Role, number>;
  published_jobs: number;
  total_applications: number;
  applications_by_status: Record<ApplicationStatus, number>;
  awaiting_decision: number;
  recent_applications: {
    id: number;
    employee_name: string;
    job_title: string;
    status: ApplicationStatus;
    applied_at: string;
  }[];
}

export interface EmployeeRow extends Profile {
  created_at: string;
}

export interface HrJobRow {
  id: number;
  title: string;
  status: JobStatus;
  created_at: string;
  department_id: number | null;
  department_name: string | null;
  skills_count: number;
  applications_count: number;
}

export interface HrJobDetails {
  id: number;
  title: string;
  description: string;
  status: JobStatus;
  department_id: number | null;
  department_name: string | null;
  required_skills: RequiredSkill[];
}

export interface HrApplicationRow {
  id: number;
  status: ApplicationStatus;
  applied_at: string;
  job_id: number;
  job_title: string;
  employee_id: number;
  employee_name: string;
  employee_department: string | null;
  assigned_manager_id: number | null;
  assigned_manager_name: string | null;
  recommendation: Recommendation | null;
  match_percentage: number;
}
