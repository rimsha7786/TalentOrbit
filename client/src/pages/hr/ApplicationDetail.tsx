import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CircleCheck, CircleX, Mail, Phone, UserCheck } from "lucide-react";
import { hrApi } from "../../api/hr";
import { MatchCard, RequiredSkillsTable } from "../../components/MatchPanels";
import { LevelBadge, StatusBadge } from "../../components/ui/Badges";
import { Button } from "../../components/ui/Button";
import { Avatar, Card, PageHeader } from "../../components/ui/Card";
import { Alert, ErrorState, Loading } from "../../components/ui/Feedback";
import { SelectField } from "../../components/ui/FormFields";
import { ConfirmDialog } from "../../components/ui/Modal";
import { useToast } from "../../context/ToastContext";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import { formatDate } from "../../utils/format";

type Decision = "Selected" | "Rejected";

export default function HrApplicationDetail() {
  const { id } = useParams();
  const toast = useToast();
  const result = useFetch(() => hrApi.getApplication(id ?? ""), [id]);
  const managers = useFetch(() => hrApi.listEmployees({ role: "MANAGER" }));
  const application = result.data?.application;

  const [managerId, setManagerId] = useState("");
  const [assigning, setAssigning] = useState(false);
  const [confirmReassign, setConfirmReassign] = useState(false);
  const [decision, setDecision] = useState<Decision | null>(null);
  const [deciding, setDeciding] = useState(false);

  usePageTitle(application ? `Application: ${application.applicant.name}` : "Application");

  // Pre-select the manager who is already assigned.
  useEffect(() => {
    setManagerId(application?.assigned_manager ? String(application.assigned_manager.id) : "");
  }, [application?.id, application?.assigned_manager?.id]);

  if (result.loading) return <Loading />;
  if (result.error || !application) {
    return (
      <>
        <PageHeader title="Application" backTo="/hr/applications" backLabel="Back to applications" />
        <ErrorState message={result.error} onRetry={result.reload} />
      </>
    );
  }

  const { applicant, job, match, review } = application;
  const isFinal = application.status === "Selected" || application.status === "Rejected";
  const currentManagerId = application.assigned_manager ? String(application.assigned_manager.id) : "";

  function handleAssignClick() {
    // Changing the manager deletes the first manager's review, so ask first.
    if (review && currentManagerId && managerId !== currentManagerId) setConfirmReassign(true);
    else void assign();
  }

  async function assign() {
    setConfirmReassign(false);
    setAssigning(true);
    try {
      await hrApi.assignManager(application!.id, Number(managerId));
      toast.success("Manager assigned. The application is now under review.");
      result.reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setAssigning(false);
    }
  }

  async function confirmDecision() {
    if (!decision) return;
    setDeciding(true);
    try {
      await hrApi.setFinalStatus(application!.id, decision);
      toast.success(`Application marked as ${decision}`);
      setDecision(null);
      result.reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setDeciding(false);
    }
  }

  return (
    <>
      <PageHeader
        title={applicant.name}
        backTo="/hr/applications"
        backLabel="Back to applications"
        subtitle={`Applying for ${job.title} · ${formatDate(application.applied_at)}`}
        actions={<StatusBadge status={application.status} />}
      />

      <div className="two-col">
        <div className="stack">
          <Card title="Applicant">
            <div className="profile-head">
              <Avatar name={applicant.name} size="lg" />
              <div>
                <h3>{applicant.name}</h3>
                <p className="muted">
                  {applicant.job_title ?? "No job title"} · {applicant.department ?? "No department"}
                </p>
                <p className="contact-line">
                  {applicant.email && (
                    <span>
                      <Mail size={14} /> {applicant.email}
                    </span>
                  )}
                  {applicant.phone && (
                    <span>
                      <Phone size={14} /> {applicant.phone}
                    </span>
                  )}
                </p>
              </div>
            </div>
            <h3 className="subheading">Skills</h3>
            {applicant.skills.length === 0 ? (
              <p className="muted">The applicant has not added any skills.</p>
            ) : (
              <ul className="chip-list">
                {applicant.skills.map((skill) => (
                  <li key={skill.id} className="chip">
                    {skill.skill_name} <LevelBadge level={skill.proficiency_level} />
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card title={`Job requirements: ${job.title}`} className="card-flush-body">
            <RequiredSkillsTable
              requiredSkills={job.required_skills}
              match={match}
              levelColumnLabel="Applicant's level"
            />
          </Card>

          <Card title="Manager review">
            {review ? (
              <div className="stack stack-tight">
                <div className="row">
                  <StatusBadge status={review.recommendation} />
                  <span className="muted small">
                    by {review.manager_name ?? "a manager"} · {formatDate(review.reviewed_at)}
                  </span>
                </div>
                <p className="prewrap">{review.comments || <span className="muted">No comments were written.</span>}</p>
              </div>
            ) : (
              <p className="muted">
                {application.assigned_manager
                  ? `${application.assigned_manager.name} has not submitted a review yet.`
                  : "No manager has been assigned yet."}
              </p>
            )}
          </Card>
        </div>

        <div className="stack">
          <MatchCard match={match} />

          <Card title="Assign to a manager">
            <div className="stack stack-tight">
              <SelectField
                label="Manager"
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                disabled={isFinal || managers.loading}
                hint={isFinal ? "A final decision was made, so the manager can no longer be changed." : undefined}
              >
                <option value="">Select a manager...</option>
                {(managers.data?.employees ?? []).map((manager) => (
                  <option key={manager.user_id} value={manager.user_id}>
                    {manager.name}
                  </option>
                ))}
              </SelectField>
              {managers.error && <Alert type="error">{managers.error}</Alert>}
              {!managers.loading && managers.data?.employees.length === 0 && (
                <Alert type="warning">There are no managers yet. Create a manager account in Employees.</Alert>
              )}
              <Button
                icon={<UserCheck size={16} />}
                onClick={handleAssignClick}
                loading={assigning}
                disabled={isFinal || !managerId || managerId === currentManagerId}
              >
                {application.assigned_manager ? "Change manager" : "Assign manager"}
              </Button>
            </div>
          </Card>

          <Card title="Final decision">
            <p className="muted small">
              The skill match and the manager recommendation are guidance. The final decision is made and
              recorded by HR.
            </p>
            <div className="decision-buttons">
              <Button
                icon={<CircleCheck size={16} />}
                onClick={() => setDecision("Selected")}
                disabled={application.status === "Selected"}
              >
                Select
              </Button>
              <Button
                variant="danger"
                icon={<CircleX size={16} />}
                onClick={() => setDecision("Rejected")}
                disabled={application.status === "Rejected"}
              >
                Reject
              </Button>
            </div>
            {isFinal && <p className="muted small spaced">Current decision: {application.status}. You can still correct it.</p>}
          </Card>
        </div>
      </div>

      {decision && (
        <ConfirmDialog
          title={decision === "Selected" ? "Select this applicant?" : "Reject this application?"}
          message={`${applicant.name} will see the status "${decision}" for ${job.title}.${
            review ? ` The manager's recommendation was: ${review.recommendation}.` : ""
          }`}
          confirmLabel={decision === "Selected" ? "Confirm selection" : "Confirm rejection"}
          danger={decision === "Rejected"}
          loading={deciding}
          onConfirm={confirmDecision}
          onCancel={() => setDecision(null)}
        />
      )}

      {confirmReassign && (
        <ConfirmDialog
          title="Change the manager?"
          message="The current manager's review will be removed and the new manager starts a new review."
          confirmLabel="Change manager"
          danger
          loading={assigning}
          onConfirm={assign}
          onCancel={() => setConfirmReassign(false)}
        />
      )}
    </>
  );
}
