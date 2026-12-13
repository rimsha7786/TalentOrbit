import { useState } from "react";
import { FileText } from "lucide-react";
import { hrApi } from "../../api/hr";
import { MatchBar } from "../../components/MatchPanels";
import { StatusBadge } from "../../components/ui/Badges";
import { LinkButton } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, Loading } from "../../components/ui/Feedback";
import { APPLICATION_STATUSES } from "../../constants";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import { formatDate } from "../../utils/format";

export default function HrApplications() {
  usePageTitle("Application Management");
  const [status, setStatus] = useState("");
  const [jobId, setJobId] = useState("");

  const jobs = useFetch(() => hrApi.listJobs()); // for the job filter
  const result = useFetch(() => hrApi.listApplications({ status, job_id: jobId }), [status, jobId]);

  const isFiltering = status !== "" || jobId !== "";

  return (
    <>
      <PageHeader
        title="Application Management"
        subtitle="Assign applications to managers and record the final decision."
      />

      <div className="filters">
        <select
          className="input filter-select"
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
        >
          <option value="">All statuses</option>
          {APPLICATION_STATUSES.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <select
          className="input filter-select"
          aria-label="Filter by job"
          value={jobId}
          onChange={(e) => setJobId(e.target.value)}
        >
          <option value="">All jobs</option>
          {(jobs.data?.jobs ?? []).map((job) => (
            <option key={job.id} value={job.id}>
              {job.title}
            </option>
          ))}
        </select>
      </div>

      {result.loading ? (
        <Loading />
      ) : result.error || !result.data ? (
        <ErrorState message={result.error} onRetry={result.reload} />
      ) : result.data.applications.length === 0 ? (
        <EmptyState
          icon={<FileText size={24} />}
          title={isFiltering ? "No applications match these filters" : "No applications yet"}
          message={isFiltering ? "Try different filters." : "Applications appear here when employees apply."}
        />
      ) : (
        <div className={`card table-card ${result.fetching ? "table-dim" : ""}`}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Job</th>
                  <th>Skill match</th>
                  <th>Manager</th>
                  <th>Recommendation</th>
                  <th>Status</th>
                  <th>Applied</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.data.applications.map((application) => (
                  <tr key={application.id}>
                    <td className="cell-strong">
                      {application.employee_name}
                      <span className="cell-sub">{application.employee_department ?? "No department"}</span>
                    </td>
                    <td>{application.job_title}</td>
                    <td>
                      <MatchBar percentage={application.match_percentage} />
                    </td>
                    <td>{application.assigned_manager_name ?? <span className="muted">Unassigned</span>}</td>
                    <td>
                      {application.recommendation ? (
                        <StatusBadge status={application.recommendation} />
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={application.status} />
                    </td>
                    <td>{formatDate(application.applied_at)}</td>
                    <td>
                      <div className="cell-actions">
                        <LinkButton to={`/hr/applications/${application.id}`} size="sm" variant="secondary">
                          View
                        </LinkButton>
                      </div>
                    </td>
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
