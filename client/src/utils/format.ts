import type { Role } from "../types";

// "2026-04-25T10:00:00Z" -> "25 Apr 2026"
export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function roleLabel(role: Role): string {
  return { HR_ADMIN: "HR Admin", MANAGER: "Manager", EMPLOYEE: "Employee" }[role];
}

// "Sara Khan" -> "SK" (shown in avatars)
export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

export function firstName(name: string): string {
  return name.split(" ")[0] ?? name;
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}
