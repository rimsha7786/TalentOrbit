import { Link } from "react-router-dom";
import { BadgeCheck, Briefcase, FileText, Inbox, Target } from "lucide-react";
import { employeeApi } from "../../api/employee";
import { MatchBar } from "../../components/MatchPanels";
import { StatusBadge } from "../../components/ui/Badges";
import { LinkButton } from "../../components/ui/Button";
import { Card, PageHeader, StatCard } from "../../components/ui/Card";
import { EmptyState, ErrorState, Loading } from "../../components/ui/Feedback";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import { firstName, formatDate, greeting } from "../../utils/format";

export default function EmployeeDashboard() {
  usePageTitle("Dashboard");
  const dashboard = useFetch(() => employeeApi.getDashboard());
  const jobs = useFetch(() => employeeApi.listJobs()); // used for the "best matches" list

  if (dashboard.loading) return <Loading />;
  if (dashboard.error || !dashboard.data) {
    return <ErrorState message={dashboard.error} onRetry={dashboard.reload} />;
  }
  const data = dashboard.data;

  // Highest match first, only jobs the employee has not applied to yet
  const bestMatches = (jobs.data?.jobs ?? [])
    .filter((job) => !job.has_applied)
    .sort((a, b) => b.match_percentage - a.match_percentage)
    .slice(0, 3);

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${firstName(data.name)}!`}
        subtitle="Grow your career with TalentOrbit."
        actions={
          <LinkButton to="/employee/jobs" icon={<Briefcase size={16} />}>
            Browse jobs
          </LinkButton>
        }
      />

      <div className="grid-stats">
        <StatCard icon={<Briefcase size={22} />} label="Available jobs" value={data.available_jobs} />
        <StatCard icon={<FileText size={22} />} label="My applications" value={data.applications_count} />
        <StatCard icon={<Target size={22} />} label="Skills in my profile" value={data.skills_count} />
        <StatCard
          icon={<BadgeCheck size={22} />}
          label="Profile complete"
          value={`${data.profile_completion}%`}
        />
      </div>

      <div className="two-col section-gap">
        <Card title="Recent applications" actions={<Link to="/employee/applications">View all</Link>} className="card-flush">
          {data.recent_applications.length === 0 ? (
            <EmptyState
              icon={<Inbox size={24} />}
              title="No applications yet"
              message="When you apply for a job, its status will appear here."
              action={<LinkButton to="/employee/jobs">Find a job</LinkButton>}
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Job</th>
                    <th>Applied</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_applications.map((application) => (
                    <tr key={application.id}>
                      <td className="cell-strong">{application.job_title}</td>
                      <td>{formatDate(application.applied_at)}</td>
                      <td>
                        <StatusBadge status={application.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="stack">
          <Card title="My profile">
            <div className="progress" aria-label={`${data.profile_completion}% complete`}>
              <div className="progress-fill" style={{ width: `${data.profile_completion}%` }} />
            </div>
            <p className="muted small spaced">
              {data.profile_completion === 100
                ? "Your profile is complete."
                : "Add your phone, job title and skills to complete your profile. Skills are used for your job matches."}
            </p>
            <LinkButton to="/employee/profile" variant="secondary" size="sm">
              Update profile & skills
            </LinkButton>
          </Card>

          <Card title="Your best matches">
            {jobs.loading ? (
              <Loading />
            ) : jobs.error ? (
              <ErrorState message={jobs.error} onRetry={jobs.reload} />
            ) : bestMatches.length === 0 ? (
              <p className="muted">No open jobs to match right now.</p>
            ) : (
              <ul className="mini-list">
                {bestMatches.map((job) => (
                  <li key={job.id}>
                    <Link to={`/employee/jobs/${job.id}`} className="mini-list-title">
                      {job.title}
                    </Link>
                    <span className="muted small">{job.department_name ?? "No department"}</span>
                    <MatchBar percentage={job.match_percentage} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
