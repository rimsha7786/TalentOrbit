import { ReactNode } from "react";
import { Link } from "react-router-dom";
import { CircleCheck } from "lucide-react";
import { LogoWithName } from "./Logo";

// Two-column screen shared by Login and Sign up.
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <Link to="/" aria-label="TalentOrbit home">
          <LogoWithName light />
        </Link>
        <div>
          <h2>Discover Talent. Grow Together.</h2>
          <p>Find new roles inside your own organization and see how your skills match.</p>
          <ul className="auth-points">
            <li>
              <CircleCheck size={20} /> Browse open internal vacancies
            </li>
            <li>
              <CircleCheck size={20} /> See your skill-match for every job
            </li>
            <li>
              <CircleCheck size={20} /> Track each application in one place
            </li>
          </ul>
        </div>
        <p className="small">University semester project</p>
      </aside>
      <main className="auth-main">
        <div className="auth-card">{children}</div>
      </main>
    </div>
  );
}
