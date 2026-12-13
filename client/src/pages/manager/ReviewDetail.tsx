import { FormEvent, useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Save, ThumbsDown, ThumbsUp } from "lucide-react";
import { managerApi } from "../../api/manager";
import { MatchCard, RequiredSkillsTable } from "../../components/MatchPanels";
import { LevelBadge, StatusBadge } from "../../components/ui/Badges";
import { Button } from "../../components/ui/Button";
import { Avatar, Card, PageHeader } from "../../components/ui/Card";
import { Alert, ErrorState, Loading } from "../../components/ui/Feedback";
import { TextAreaField } from "../../components/ui/FormFields";
import { useToast } from "../../context/ToastContext";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import type { Recommendation } from "../../types";
import { formatDate } from "../../utils/format";

const COMMENT_LIMIT = 2000;

export default function ManagerReviewDetail() {
  const { id } = useParams();
  const toast = useToast();
  const result = useFetch(() => managerApi.getApplication(id ?? ""), [id]);
  const application = result.data?.application;

  const [recommendation, setRecommendation] = useState<Recommendation | "">("");
  const [comments, setComments] = useState("");
  const [errors, setErrors] = useState({ recommendation: "", comments: "" });
  const [saving, setSaving] = useState(false);

  usePageTitle(application ? `Review: ${application.applicant.name}` : "Review");

  // Fill the form with the saved review (only when a different application is opened).
  useEffect(() => {
    if (application) {
      setRecommendation(application.review?.recommendation ?? "");
      setComments(application.review?.comments ?? "");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [application?.id]);

  if (result.loading) return <Loading />;
  if (result.error || !application) {
    return (
      <>
        <PageHeader title="Review" backTo="/manager/reviews" backLabel="Back to reviews" />
        <ErrorState message={result.error} onRetry={result.reload} />
      </>
    );
  }

  const { applicant, job, match } = application;
  const locked = application.status !== "Under Review"; // HR already decided

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();

    const newErrors = {
      recommendation: recommendation ? "" : "Choose Recommended or Not Recommended",
      comments: comments.length > COMMENT_LIMIT ? `Comments must be at most ${COMMENT_LIMIT} characters` : "",
    };
    setErrors(newErrors);
    if (newErrors.recommendation || newErrors.comments || !recommendation) return;

    setSaving(true);
    try {
      await managerApi.saveReview(application!.id, recommendation, comments.trim());
      toast.success("Review saved");
      result.reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <PageHeader
        title={`Review: ${applicant.name}`}
        backTo="/manager/reviews"
        backLabel="Back to reviews"
        subtitle={`Applying for ${job.title}`}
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
                <p className="muted small">Applied on {formatDate(application.applied_at)}</p>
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
            <p className="prewrap card-pad">{job.description}</p>
            <RequiredSkillsTable
              requiredSkills={job.required_skills}
              match={match}
              levelColumnLabel="Applicant's level"
            />
          </Card>
        </div>

        <div className="stack">
          <MatchCard match={match} />

          <Card title="Your review">
            {locked && (
              <Alert type="warning">
                HR has already made a final decision ({application.status}). This review can no longer be changed.
              </Alert>
            )}

            <form className="stack stack-tight" onSubmit={handleSubmit} noValidate>
              <fieldset className="choice-group" disabled={locked || saving}>
                <legend className="field-label">Recommendation</legend>
                <label className={`choice ${recommendation === "Recommended" ? "choice-active choice-yes" : ""}`}>
                  <input
                    type="radio"
                    name="recommendation"
                    checked={recommendation === "Recommended"}
                    onChange={() => setRecommendation("Recommended")}
                  />
                  <ThumbsUp size={18} /> Recommended
                </label>
                <label className={`choice ${recommendation === "Not Recommended" ? "choice-active choice-no" : ""}`}>
                  <input
                    type="radio"
                    name="recommendation"
                    checked={recommendation === "Not Recommended"}
                    onChange={() => setRecommendation("Not Recommended")}
                  />
                  <ThumbsDown size={18} /> Not Recommended
                </label>
                {errors.recommendation && <p className="field-error">{errors.recommendation}</p>}
              </fieldset>

              <TextAreaField
                label="Comments"
                value={comments}
                onChange={(e) => setComments(e.target.value)}
                disabled={locked || saving}
                error={errors.comments}
                hint={`${comments.length}/${COMMENT_LIMIT} characters. Consider experience and potential, not only the score.`}
                placeholder="Strengths, concerns, and why you recommend or not..."
              />

              {application.review && (
                <p className="muted small">Last saved {formatDate(application.review.reviewed_at)}.</p>
              )}

              {!locked && (
                <Button type="submit" icon={<Save size={16} />} loading={saving}>
                  {application.review ? "Update review" : "Save review"}
                </Button>
              )}
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}
