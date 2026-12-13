import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { Building2, CalendarDays, Send } from "lucide-react";
import { employeeApi } from "../../api/employee";
import { MatchCard, RequiredSkillsTable } from "../../components/MatchPanels";
import { Button, LinkButton } from "../../components/ui/Button";
import { Card, PageHeader } from "../../components/ui/Card";
import { Alert, ErrorState, Loading } from "../../components/ui/Feedback";
import { useToast } from "../../context/ToastContext";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import { formatDate } from "../../utils/format";

export default function EmployeeJobDetails() {
  const { id } = useParams();
  const toast = useToast();
  const result = useFetch(() => employeeApi.getJob(id ?? ""), [id]);
  const [applying, setApplying] = useState(false);
  const [justApplied, setJustApplied] = useState(false);

  usePageTitle(result.data?.job.title ?? "Job details");

  if (result.loading) return <Loading />;
  if (result.error || !result.data) {
    return (
      <>
        <PageHeader title="Job details" backTo="/employee/jobs" backLabel="Back to jobs" />
        <ErrorState message={result.error} onRetry={result.reload} />
      </>
    );
  }
  const { job, match } = result.data;

  async function handleApply() {
    setApplying(true);
    try {
      await employeeApi.applyToJob(job.id);
      toast.success("Application submitted");
      setJustApplied(true);
      result.reload(); // has_applied becomes true
    } catch (err) {
      toast.error((err as Error).message); // e.g. "You have already applied for this job"
      result.reload();
    } finally {
      setApplying(false);
    }
  }

  return (
    <>
      <PageHeader title={job.title} backTo="/employee/jobs" backLabel="Back to jobs" />
      <p className="job-meta">
        <span>
          <Building2 size={15} /> {job.department_name ?? "No department"}
        </span>
        <span>
          <CalendarDays size={15} /> Posted {formatDate(job.created_at)}
        </span>
      </p>

      <div className="two-col">
        <div className="stack">
          <Card title="Job description">
            <p className="prewrap">{job.description}</p>
          </Card>
          <Card title="Required skills" className="card-flush-body">
            <RequiredSkillsTable
              requiredSkills={job.required_skills}
              match={match}
              levelColumnLabel="Your level"
            />
          </Card>
        </div>

        <div className="stack">
          <MatchCard match={match} />

          <Card title="Apply">
            {job.has_applied ? (
              <>
                <Alert type="success">
                  {justApplied ? "Your application was submitted." : "You have already applied for this job."}
                </Alert>
                <div className="spaced">
                  <LinkButton to="/employee/applications" variant="secondary">
                    View my applications
                  </LinkButton>
                </div>
              </>
            ) : (
              <>
                <p className="muted small">
                  You can apply to each vacancy once. A manager and HR will review your application.
                </p>
                <div className="spaced">
                  <Button icon={<Send size={16} />} onClick={handleApply} loading={applying}>
                    Apply now
                  </Button>
                </div>
                {match.missing_skills.length > 0 && (
                  <p className="muted small spaced">
                    Missing a skill? <Link to="/employee/profile">Update your profile</Link> if you already have it.
                  </p>
                )}
              </>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
