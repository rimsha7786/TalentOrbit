import type { Role } from "../types";

// Where each role lands after login.
export function homePathForRole(role: Role): string {
  switch (role) {
    case "HR_ADMIN":
      return "/hr/dashboard";
    case "MANAGER":
      return "/manager/dashboard";
    default:
      return "/employee/dashboard";
  }
}

// The first part of every URL a role may visit: /employee/..., /manager/..., /hr/...
export function basePathForRole(role: Role): string {
  return role === "HR_ADMIN" ? "/hr" : role === "MANAGER" ? "/manager" : "/employee";
}

// After login we return to the page the user wanted, but only if their role may see it.
export function canVisit(role: Role, path: string): boolean {
  return path.startsWith(`${basePathForRole(role)}/`);
}
