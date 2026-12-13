import { FileText } from "lucide-react";
import { employeeApi } from "../../api/employee";
import { StatusBadge } from "../../components/ui/Badges";
import { LinkButton } from "../../components/ui/Button";
import { Card, PageHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, Loading } from "../../components/ui/Feedback";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import { formatDate } from "../../utils/format";

export default function EmployeeApplications() {
  usePageTitle("My Applications");
  const result = useFetch(() => employeeApi.listApplications());

  return (
    <>
      <PageHeader title="My Applications" subtitle="Follow the progress of every job you applied for." />

      {result.loading ? (
        <Loading />
      ) : result.error || !result.data ? (
        <ErrorState message={result.error} onRetry={result.reload} />
      ) : result.data.applications.length === 0 ? (
        <EmptyState
          icon={<FileText size={24} />}
          title="You have not applied for any job yet"
          message="Browse the open vacancies and apply for a role that fits your skills."
          action={<LinkButton to="/employee/jobs">Browse jobs</LinkButton>}
        />
      ) : (
        <div className="stack">
          <div className="card table-card">
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Job title</th>
                    <th>Department</th>
                    <th>Applied on</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {result.data.applications.map((application) => (
                    <tr key={application.id}>
                      <td className="cell-strong">{application.job_title}</td>
                      <td>{application.department_name ?? "—"}</td>
                      <td>{formatDate(application.applied_at)}</td>
                      <td>
                        <StatusBadge status={application.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <Card title="What do the statuses mean?">
            <ul className="legend">
              <li>
                <StatusBadge status="Submitted" /> Your application was received and is waiting for HR.
              </li>
              <li>
                <StatusBadge status="Under Review" /> A manager is reviewing your application.
              </li>
              <li>
                <StatusBadge status="Selected" /> HR selected you for this role.
              </li>
              <li>
                <StatusBadge status="Rejected" /> HR did not select your application this time.
              </li>
            </ul>
          </Card>
        </div>
      )}
    </>
  );
}
