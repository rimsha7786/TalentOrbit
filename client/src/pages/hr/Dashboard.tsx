import { Link } from "react-router-dom";
import { Briefcase, FileText, Hourglass, Inbox, Users } from "lucide-react";
import { hrApi } from "../../api/hr";
import { StatusBadge } from "../../components/ui/Badges";
import { Card, PageHeader, StatCard } from "../../components/ui/Card";
import { EmptyState, ErrorState, Loading } from "../../components/ui/Feedback";
import { useAuth } from "../../context/AuthContext";
import { APPLICATION_STATUSES } from "../../constants";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import { firstName, formatDate, greeting } from "../../utils/format";

export default function HrDashboard() {
  usePageTitle("HR Dashboard");
  const { user } = useAuth();
  const result = useFetch(() => hrApi.getDashboard());

  if (result.loading) return <Loading />;
  if (result.error || !result.data) return <ErrorState message={result.error} onRetry={result.reload} />;
  const data = result.data;
  const roles = data.users_by_role;

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${firstName(user?.name ?? "")}!`}
        subtitle="An overview of talent activity in your organization."
      />

      <div className="grid-stats">
        <StatCard
          icon={<Users size={22} />}
          label="Total employees"
          value={data.total_employees}
          hint={`Employees ${roles.EMPLOYEE} · Managers ${roles.MANAGER} · HR ${roles.HR_ADMIN}`}
        />
        <StatCard icon={<Briefcase size={22} />} label="Published vacancies" value={data.published_jobs} />
        <StatCard icon={<FileText size={22} />} label="Total applications" value={data.total_applications} />
        <StatCard icon={<Hourglass size={22} />} label="Awaiting a decision" value={data.awaiting_decision} />
      </div>

      <div className="two-col section-gap">
        <Card title="Recent applications" actions={<Link to="/hr/applications">View all</Link>} className="card-flush">
          {data.recent_applications.length === 0 ? (
            <EmptyState
              icon={<Inbox size={24} />}
              title="No applications yet"
              message="Applications appear here when employees apply for published jobs."
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Job</th>
                    <th>Applied</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent_applications.map((application) => (
                    <tr key={application.id}>
                      <td>
                        <Link to={`/hr/applications/${application.id}`} className="cell-strong">
                          {application.employee_name}
                        </Link>
                      </td>
                      <td>{application.job_title}</td>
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

        <Card title="Applications by status">
          <ul className="bar-list">
            {APPLICATION_STATUSES.map((status) => {
              const count = data.applications_by_status[status];
              const percent = data.total_applications ? (count / data.total_applications) * 100 : 0;
              return (
                <li key={status}>
                  <div className="bar-list-head">
                    <StatusBadge status={status} />
                    <strong>{count}</strong>
                  </div>
                  <div className="progress">
                    <div className="progress-fill" style={{ width: `${percent}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>
    </>
  );
}
