import { useState } from "react";
import { Briefcase, EyeOff, Pencil, Plus, Rocket, Trash2 } from "lucide-react";
import { hrApi } from "../../api/hr";
import { StatusBadge } from "../../components/ui/Badges";
import { Button, LinkButton } from "../../components/ui/Button";
import { PageHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, Loading } from "../../components/ui/Feedback";
import { ConfirmDialog } from "../../components/ui/Modal";
import { JOB_STATUSES } from "../../constants";
import { useToast } from "../../context/ToastContext";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import type { HrJobRow } from "../../types";
import { formatDate } from "../../utils/format";

type PendingAction = { type: "close" | "delete"; job: HrJobRow } | null;

export default function HrJobs() {
  usePageTitle("Job Management");
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState("");
  const result = useFetch(() => hrApi.listJobs(statusFilter), [statusFilter]);

  const [pending, setPending] = useState<PendingAction>(null);
  const [working, setWorking] = useState(false);
  const [busyJobId, setBusyJobId] = useState<number | null>(null);

  async function publish(job: HrJobRow) {
    setBusyJobId(job.id);
    try {
      await hrApi.setJobStatus(job.id, "Published");
      toast.success(`"${job.title}" is now published`);
      result.reload();
    } catch (err) {
      toast.error((err as Error).message); // e.g. no required skills yet
    } finally {
      setBusyJobId(null);
    }
  }

  async function confirmPending() {
    if (!pending) return;
    setWorking(true);
    try {
      if (pending.type === "close") {
        await hrApi.setJobStatus(pending.job.id, "Closed");
        toast.success(`"${pending.job.title}" was closed`);
      } else {
        await hrApi.deleteJob(pending.job.id);
        toast.success(`"${pending.job.title}" was deleted`);
      }
      setPending(null);
      result.reload();
    } catch (err) {
      toast.error((err as Error).message);
      setPending(null);
    } finally {
      setWorking(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Job Management"
        subtitle="Create vacancies, set the required skills and publish them to employees."
        actions={
          <LinkButton to="/hr/jobs/new" icon={<Plus size={16} />}>
            Create job
          </LinkButton>
        }
      />

      <div className="tabs" role="tablist">
        {["", ...JOB_STATUSES].map((status) => (
          <button
            key={status || "all"}
            role="tab"
            aria-selected={statusFilter === status}
            className={`tab ${statusFilter === status ? "tab-active" : ""}`}
            onClick={() => setStatusFilter(status)}
          >
            {status || "All"}
          </button>
        ))}
      </div>

      {result.loading ? (
        <Loading />
      ) : result.error || !result.data ? (
        <ErrorState message={result.error} onRetry={result.reload} />
      ) : result.data.jobs.length === 0 ? (
        <EmptyState
          icon={<Briefcase size={24} />}
          title={statusFilter ? `No ${statusFilter.toLowerCase()} jobs` : "No jobs yet"}
          message="Create your first vacancy to let employees apply."
          action={<LinkButton to="/hr/jobs/new">Create job</LinkButton>}
        />
      ) : (
        <div className={`card table-card ${result.fetching ? "table-dim" : ""}`}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Job title</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Skills</th>
                  <th>Applications</th>
                  <th>Created</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {result.data.jobs.map((job) => (
                  <tr key={job.id}>
                    <td className="cell-strong">{job.title}</td>
                    <td>{job.department_name ?? "—"}</td>
                    <td>
                      <StatusBadge status={job.status} />
                    </td>
                    <td>{job.skills_count}</td>
                    <td>{job.applications_count}</td>
                    <td>{formatDate(job.created_at)}</td>
                    <td>
                      <div className="cell-actions">
                        {job.status !== "Published" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<Rocket size={14} />}
                            loading={busyJobId === job.id}
                            onClick={() => publish(job)}
                          >
                            {job.status === "Closed" ? "Reopen" : "Publish"}
                          </Button>
                        )}
                        {job.status === "Published" && (
                          <Button
                            size="sm"
                            variant="secondary"
                            icon={<EyeOff size={14} />}
                            onClick={() => setPending({ type: "close", job })}
                          >
                            Close
                          </Button>
                        )}
                        <LinkButton
                          to={`/hr/jobs/${job.id}/edit`}
                          size="sm"
                          variant="secondary"
                          icon={<Pencil size={14} />}
                        >
                          Edit
                        </LinkButton>
                        <button
                          className="icon-btn icon-btn-danger"
                          aria-label={`Delete ${job.title}`}
                          title={
                            job.applications_count > 0
                              ? "This job has applications. Close it instead of deleting."
                              : "Delete job"
                          }
                          disabled={job.applications_count > 0}
                          onClick={() => setPending({ type: "delete", job })}
                        >
                          <Trash2 size={17} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {pending && (
        <ConfirmDialog
          title={pending.type === "close" ? "Close this job?" : "Delete this job?"}
          message={
            pending.type === "close"
              ? `"${pending.job.title}" will no longer be visible to employees and will not accept applications.`
              : `"${pending.job.title}" and its required skills will be permanently deleted.`
          }
          confirmLabel={pending.type === "close" ? "Close job" : "Delete job"}
          danger
          loading={working}
          onConfirm={confirmPending}
          onCancel={() => setPending(null)}
        />
      )}
    </>
  );
}
