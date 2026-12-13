import { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import {
  Briefcase,
  ClipboardCheck,
  FileText,
  LayoutDashboard,
  LogOut,
  User as UserIcon,
  Users,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import type { Role } from "../../types";
import { roleLabel } from "../../utils/format";
import { Avatar } from "../ui/Card";
import { LogoWithName } from "./Logo";

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

// Each role only sees its own menu. (The backend also enforces this.)
const NAV_ITEMS: Record<Role, NavItem[]> = {
  EMPLOYEE: [
    { to: "/employee/dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
    { to: "/employee/profile", label: "My Profile & Skills", icon: <UserIcon size={18} /> },
    { to: "/employee/jobs", label: "Job Opportunities", icon: <Briefcase size={18} /> },
    { to: "/employee/applications", label: "My Applications", icon: <FileText size={18} /> },
  ],
  MANAGER: [
    { to: "/manager/dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
    { to: "/manager/team", label: "Team Members", icon: <Users size={18} /> },
    { to: "/manager/reviews", label: "Application Reviews", icon: <ClipboardCheck size={18} /> },
  ],
  HR_ADMIN: [
    { to: "/hr/dashboard", label: "Dashboard", icon: <LayoutDashboard size={18} /> },
    { to: "/hr/employees", label: "Employees", icon: <Users size={18} /> },
    { to: "/hr/jobs", label: "Job Management", icon: <Briefcase size={18} /> },
    { to: "/hr/applications", label: "Applications", icon: <FileText size={18} /> },
  ],
};

export function Sidebar({ open, onLogout }: { open: boolean; onLogout: () => void }) {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <aside className={`sidebar ${open ? "sidebar-open" : ""}`}>
      <div className="sidebar-brand">
        <LogoWithName light />
      </div>

      <nav className="sidebar-nav" aria-label="Main navigation">
        {NAV_ITEMS[user.role].map((item) => (
          <NavLink key={item.to} to={item.to} className="sidebar-link">
            {item.icon}
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="sidebar-user">
          <Avatar name={user.name} />
          <div className="sidebar-user-text">
            <strong>{user.name}</strong>
            <span>{roleLabel(user.role)}</span>
          </div>
        </div>
        <button className="sidebar-link sidebar-logout" onClick={onLogout}>
          <LogOut size={18} />
          Logout
        </button>
      </div>
    </aside>
  );
}
