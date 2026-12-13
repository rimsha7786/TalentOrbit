import { Menu } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { RoleBadge } from "../ui/Badges";
import { Avatar } from "../ui/Card";

export function Topbar({ onMenuClick }: { onMenuClick: () => void }) {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <header className="topbar">
      <button className="icon-btn topbar-menu" onClick={onMenuClick} aria-label="Open menu">
        <Menu size={22} />
      </button>
      <div className="topbar-spacer" />
      <div className="topbar-user">
        <RoleBadge role={user.role} />
        <span className="topbar-name">{user.name}</span>
        <Avatar name={user.name} />
      </div>
    </header>
  );
}
