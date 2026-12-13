import { Link } from "react-router-dom";
import { ClipboardList, Search, Send, ShieldCheck, Sparkles, TrendingUp, Users } from "lucide-react";
import { LogoWithName } from "../../components/layout/Logo";
import { LinkButton } from "../../components/ui/Button";
import { LevelBadge } from "../../components/ui/Badges";
import { useAuth } from "../../context/AuthContext";
import { usePageTitle } from "../../hooks/usePageTitle";
import { homePathForRole } from "../../utils/roles";

export default function Landing() {
  usePageTitle("Discover Talent. Grow Together.");
  const { user } = useAuth();

  return (
    <div>
      <header className="public-nav">
        <div className="public-nav-inner">
          <Link to="/" aria-label="TalentOrbit home">
            <LogoWithName />
          </Link>
          <nav className="public-nav-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
            <a href="#fairness">Fair by design</a>
          </nav>
          <div className="public-nav-actions">
            {user ? (
              <LinkButton to={homePathForRole(user.role)}>Go to dashboard</LinkButton>
            ) : (
              <>
                <LinkButton to="/login" variant="secondary">
                  Sign in
                </LinkButton>
                <LinkButton to="/signup">Sign up</LinkButton>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="hero-tag">
              <Sparkles size={14} /> Internal talent mobility
            </span>
            <h1 className="hero-title">
              Unlock new opportunities <span>within your organization</span>
            </h1>
            <p className="hero-text">
              TalentOrbit helps employees find the right internal role, understand how their skills match,
              and grow their career without leaving the company.
            </p>
            <div className="hero-actions">
              {user ? (
                <LinkButton to={homePathForRole(user.role)}>Open my dashboard</LinkButton>
              ) : (
                <>
                  <LinkButton to="/signup">Get started</LinkButton>
                  <LinkButton to="/login" variant="secondary">
                    Sign in
                  </LinkButton>
                </>
              )}
            </div>
          </div>

          {/* Decorative example of the skill-match idea (sample numbers, not real data) */}
          <div className="hero-visual" aria-hidden="true">
            <div className="hero-card">
              <p className="hero-card-label">Example skill match</p>
              <h3>Frontend Developer</h3>
              <div className="hero-card-score">
                <strong>71.4%</strong>
                <span>5 of 7 skill points</span>
              </div>
              <ul className="hero-skill-list">
                <li>
                  HTML <LevelBadge level="Advanced" />
                  <em className="ok">Matches</em>
                </li>
                <li>
                  CSS <LevelBadge level="Intermediate" />
                  <em className="ok">Matches</em>
                </li>
                <li>
                  React <LevelBadge level="Intermediate" />
                  <em className="gap">Missing</em>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="section" id="features">
        <div className="section-inner">
          <h2 className="section-title">Everything you need to move up from the inside</h2>
          <div className="feature-grid">
            <div className="card feature-card">
              <div className="stat-icon">
                <Users size={22} />
              </div>
              <h3>Internal mobility</h3>
              <p>See every open vacancy in your company and apply with one click.</p>
            </div>
            <div className="card feature-card">
              <div className="stat-icon">
                <TrendingUp size={22} />
              </div>
              <h3>Career development</h3>
              <p>Compare your skills with job requirements and see exactly which skills to build next.</p>
            </div>
            <div className="card feature-card">
              <div className="stat-icon">
                <ShieldCheck size={22} />
              </div>
              <h3>Higher retention</h3>
              <p>Good people stay when they can grow. Managers and HR review every application together.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="section section-alt" id="how-it-works">
        <div className="section-inner">
          <h2 className="section-title">How it works</h2>
          <div className="steps">
            <div className="step">
              <span className="step-number">
                <ClipboardList size={20} />
              </span>
              <h3>Build your profile</h3>
              <p>Add your skills and your level in each: Beginner, Intermediate, Advanced or Expert.</p>
            </div>
            <div className="step">
              <span className="step-number">
                <Search size={20} />
              </span>
              <h3>Browse vacancies</h3>
              <p>Search published jobs and see your match percentage for each one.</p>
            </div>
            <div className="step">
              <span className="step-number">
                <Send size={20} />
              </span>
              <h3>Apply</h3>
              <p>Apply to the roles you want. You can follow the status of every application.</p>
            </div>
            <div className="step">
              <span className="step-number">
                <Users size={20} />
              </span>
              <h3>Review and decide</h3>
              <p>A manager adds a recommendation, then HR makes the final decision.</p>
            </div>
          </div>
        </div>
      </section>

      {/* Fairness */}
      <section className="section" id="fairness">
        <div className="section-inner fairness">
          <div>
            <h2 className="section-title left">The score guides. People decide.</h2>
            <p className="muted">
              The skill-match percentage uses a simple, visible rule: no AI, no hidden model. It never
              selects or rejects anyone. A low score does not stop an application from being considered.
            </p>
          </div>
          <LinkButton to={user ? homePathForRole(user.role) : "/signup"}>
            {user ? "Open dashboard" : "Create your account"}
          </LinkButton>
        </div>
      </section>

      <footer className="public-footer">
        <LogoWithName light />
        <p>Discover Talent. Grow Together. · University semester project</p>
      </footer>
    </div>
  );
}
