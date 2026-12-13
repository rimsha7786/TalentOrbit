import { useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { managerApi } from "../../api/manager";
import { MatchBar } from "../../components/MatchPanels";
import { StatusBadge } from "../../components/ui/Badges";
import { LinkButton } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, Loading } from "../../components/ui/Feedback";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import { formatDate } from "../../utils/format";

type Tab = "all" | "pending" | "done";

export default function ManagerReviews() {
  usePageTitle("Application Reviews");
  const result = useFetch(() => managerApi.listApplications());
  const [tab, setTab] = useState<Tab>("all");

  if (result.loading) return <Loading />;
  if (result.error || !result.data) return <ErrorState message={result.error} onRetry={result.reload} />;

  const all = result.data.applications;
  // pending = no review saved yet and HR has not decided
  const pending = all.filter((a) => !a.has_review && a.status === "Under Review");
  const done = all.filter((a) => !pending.includes(a));
  const shown = tab === "pending" ? pending : tab === "done" ? done : all;

  return (
    <>
      <PageHeader
        title="Application Reviews"
        subtitle="Applications assigned to you. Open one to see the applicant's skills and add your recommendation."
      />

      <div className="tabs" role="tablist">
        {[
          { id: "all" as Tab, label: `All (${all.length})` },
          { id: "pending" as Tab, label: `Waiting for review (${pending.length})` },
          { id: "done" as Tab, label: `Reviewed or decided (${done.length})` },
        ].map((item) => (
          <button
            key={item.id}
            role="tab"
            aria-selected={tab === item.id}
            className={`tab ${tab === item.id ? "tab-active" : ""}`}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck size={24} />}
          title="No applications here"
          message={all.length === 0 ? "HR has not assigned any application to you yet." : "Try another tab."}
        />
      ) : (
        <div className="card table-card">
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Job</th>
                  <th>Skill match</th>
                  <th>Applied</th>
                  <th>My recommendation</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.map((application) => (
                  <tr key={application.id}>
                    <td className="cell-strong">{application.employee_name}</td>
                    <td>{application.job_title}</td>
                    <td>
                      <MatchBar percentage={application.match_percentage} />
                    </td>
                    <td>{formatDate(application.applied_at)}</td>
                    <td>
                      {application.recommendation ? (
                        <StatusBadge status={application.recommendation} />
                      ) : (
                        <span className="muted">Not reviewed</span>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={application.status} />
                    </td>
                    <td>
                      <div className="cell-actions">
                        <LinkButton
                          to={`/manager/reviews/${application.id}`}
                          size="sm"
                          variant={application.has_review ? "secondary" : "primary"}
                        >
                          {application.has_review || application.status !== "Under Review" ? "Open" : "Review"}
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
