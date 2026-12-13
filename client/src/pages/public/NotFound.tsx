import { Compass } from "lucide-react";
import { LinkButton } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/Feedback";
import { useAuth } from "../../context/AuthContext";
import { usePageTitle } from "../../hooks/usePageTitle";
import { homePathForRole } from "../../utils/roles";

export default function NotFound() {
  usePageTitle("Page not found");
  const { user } = useAuth();

  return (
    <div className="not-found">
      <EmptyState
        icon={<Compass size={26} />}
        title="Page not found"
        message="The page you are looking for does not exist."
        action={<LinkButton to={user ? homePathForRole(user.role) : "/"}>Go back</LinkButton>}
      />
    </div>
  );
}
