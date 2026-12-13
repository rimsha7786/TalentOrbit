import { Link } from "react-router-dom";
import { ClipboardCheck, Clock, Inbox, Users } from "lucide-react";
import { managerApi } from "../../api/manager";
import { StatusBadge } from "../../components/ui/Badges";
import { LinkButton } from "../../components/ui/Button";
import { Card, PageHeader, StatCard } from "../../components/ui/Card";
import { EmptyState, ErrorState, Loading } from "../../components/ui/Feedback";
import { useAuth } from "../../context/AuthContext";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import { firstName, formatDate, greeting } from "../../utils/format";

export default function ManagerDashboard() {
  usePageTitle("Manager Dashboard");
  const { user } = useAuth();
  const result = useFetch(() => managerApi.getDashboard());

  if (result.loading) return <Loading />;
  if (result.error || !result.data) return <ErrorState message={result.error} onRetry={result.reload} />;
  const data = result.data;

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${firstName(user?.name ?? "")}!`}
        subtitle="Review the applications HR assigned to you."
        actions={
          <LinkButton to="/manager/reviews" icon={<ClipboardCheck size={16} />}>
            Application reviews
          </LinkButton>
        }
      />

      <div className="grid-stats">
        <StatCard icon={<ClipboardCheck size={22} />} label="Assigned reviews" value={data.assigned_reviews} />
        <StatCard icon={<Clock size={22} />} label="Waiting for my review" value={data.pending_reviews} />
        <StatCard icon={<Users size={22} />} label="Team members" value={data.team_members} />
      </div>

      <div className="section-gap">
        <Card
          title="Applications waiting for your review"
          actions={<Link to="/manager/reviews">View all</Link>}
          className="card-flush"
        >
          {data.recent_pending_reviews.length === 0 ? (
            <EmptyState
              icon={<Inbox size={24} />}
              title="Nothing waiting for you"
              message="When HR assigns an application to you, it will appear here."
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Job</th>
                    <th>Applied</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {data.recent_pending_reviews.map((application) => (
                    <tr key={application.id}>
                      <td className="cell-strong">{application.employee_name}</td>
                      <td>{application.job_title}</td>
                      <td>{formatDate(application.applied_at)}</td>
                      <td>
                        <StatusBadge status={application.status} />
                      </td>
                      <td>
                        <div className="cell-actions">
                          <LinkButton to={`/manager/reviews/${application.id}`} size="sm">
                            Review
                          </LinkButton>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
