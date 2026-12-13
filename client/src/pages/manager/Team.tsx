import { Users } from "lucide-react";
import { managerApi } from "../../api/manager";
import { PageHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, Loading } from "../../components/ui/Feedback";
import { Avatar } from "../../components/ui/Card";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";

export default function ManagerTeam() {
  usePageTitle("Team Members");
  const result = useFetch(() => managerApi.listTeam());

  return (
    <>
      <PageHeader title="Team Members" subtitle="Employees who report to you. HR assigns team members." />

      {result.loading ? (
        <Loading />
      ) : result.error || !result.data ? (
        <ErrorState message={result.error} onRetry={result.reload} />
      ) : result.data.team.length === 0 ? (
        <EmptyState
          icon={<Users size={24} />}
          title="No team members yet"
          message="HR can assign employees to you from the Employee Management page."
        />
      ) : (
        <div className="card table-card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Job title</th>
                  <th>Department</th>
                </tr>
              </thead>
              <tbody>
                {result.data.team.map((member) => (
                  <tr key={member.employee_id}>
                    <td>
                      <div className="row row-tight">
                        <Avatar name={member.name} />
                        <span className="cell-strong">
                          {member.name}
                          <span className="cell-sub">{member.email}</span>
                        </span>
                      </div>
                    </td>
                    <td>{member.job_title ?? <span className="muted">Not added</span>}</td>
                    <td>{member.department_name ?? <span className="muted">Not assigned</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
