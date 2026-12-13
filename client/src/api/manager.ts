import type {
  ApplicationDetail,
  ManagerApplicationRow,
  ManagerDashboard,
  Recommendation,
  Review,
  TeamMember,
} from "../types";
import { api } from "./client";

// All calls to /api/manager/*
export const managerApi = {
  getDashboard: () => api.get<ManagerDashboard>("/api/manager/dashboard"),
  listTeam: () => api.get<{ team: TeamMember[] }>("/api/manager/team"),
  listApplications: () =>
    api.get<{ applications: ManagerApplicationRow[] }>("/api/manager/applications"),
  getApplication: (id: number | string) =>
    api.get<{ application: ApplicationDetail }>(`/api/manager/applications/${id}`),
  saveReview: (id: number | string, recommendation: Recommendation, comments: string) =>
    api.put<{ review: Review }>(`/api/manager/applications/${id}/review`, {
      recommendation,
      comments,
    }),
};
