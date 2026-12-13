import { FormEvent, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Plus, Trash2 } from "lucide-react";
import { commonApi } from "../../api/common";
import { hrApi } from "../../api/hr";
import { Button } from "../../components/ui/Button";
import { Card, PageHeader } from "../../components/ui/Card";
import { Alert, ErrorState, Loading } from "../../components/ui/Feedback";
import { SelectField, TextAreaField, TextField } from "../../components/ui/FormFields";
import { StatusBadge } from "../../components/ui/Badges";
import { PROFICIENCY_LEVELS } from "../../constants";
import { useToast } from "../../context/ToastContext";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import type { ProficiencyLevel } from "../../types";

interface SkillRow {
  key: number; // only used by React to tell rows apart
  name: string;
  level: ProficiencyLevel;
}

let nextKey = 1;
const newRow = (name = "", level: ProficiencyLevel = "Intermediate"): SkillRow => ({ key: nextKey++, name, level });

// One form for both "Create job" (/hr/jobs/new) and "Edit job" (/hr/jobs/:id/edit).
export default function HrJobForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();
  usePageTitle(isEdit ? "Edit job" : "Create job");

  const departments = useFetch(() => commonApi.getDepartments());
  const catalog = useFetch(() => commonApi.getSkills());
  // When editing, load the existing job. When creating there is nothing to load.
  const existing = useFetch(() => (id ? hrApi.getJob(id) : Promise.resolve(null)), [id]);

  const [title, setTitle] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [description, setDescription] = useState("");
  const [skills, setSkills] = useState<SkillRow[]>([newRow()]);
  const [errors, setErrors] = useState({ title: "", department: "", description: "", skills: "" });
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({});
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState<"" | "draft" | "publish" | "save">("");

  const job = existing.data?.job;

  // Fill the form once the job to edit has loaded.
  useEffect(() => {
    if (!job) return;
    setTitle(job.title);
    setDepartmentId(job.department_id ? String(job.department_id) : "");
    setDescription(job.description);
    setSkills(
      job.required_skills.length > 0
        ? job.required_skills.map((s) => newRow(s.skill_name, s.required_level))
        : [newRow()]
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id]);

  if (isEdit && existing.loading) return <Loading />;
  if (isEdit && (existing.error || !job)) {
    return (
      <>
        <PageHeader title="Edit job" backTo="/hr/jobs" backLabel="Back to jobs" />
        <ErrorState message={existing.error} onRetry={existing.reload} />
      </>
    );
  }

  function updateRow(key: number, changes: Partial<SkillRow>) {
    setSkills((rows) => rows.map((row) => (row.key === key ? { ...row, ...changes } : row)));
  }

  // Returns true when the form is valid. needsSkills: publishing needs at least one skill.
  function validate(needsSkills: boolean): boolean {
    const newErrors = {
      title: title.trim().length < 3 ? "Title must be at least 3 characters" : title.trim().length > 150 ? "Title must be at most 150 characters" : "",
      department: departmentId ? "" : "Choose a department",
      description:
        description.trim().length < 10
          ? "Description must be at least 10 characters"
          : description.trim().length > 5000
            ? "Description must be at most 5000 characters"
            : "",
      skills: "",
    };

    const newRowErrors: Record<number, string> = {};
    const seen = new Set<string>();
    for (const row of skills) {
      const name = row.name.trim().replace(/\s+/g, " ");
      if (!name) newRowErrors[row.key] = "Enter a skill name or remove this row";
      else if (name.length > 50) newRowErrors[row.key] = "At most 50 characters";
      else if (seen.has(name.toLowerCase())) newRowErrors[row.key] = "This skill is listed twice";
      seen.add(name.toLowerCase());
    }

    if (needsSkills && skills.length === 0) newErrors.skills = "Add at least one required skill";

    setErrors(newErrors);
    setRowErrors(newRowErrors);
    return Object.values(newErrors).every((e) => !e) && Object.keys(newRowErrors).length === 0;
  }

  function buildPayload() {
    return {
      title: title.trim(),
      department_id: Number(departmentId),
      description: description.trim(),
      skills: skills.map((row) => ({
        skill_name: row.name.trim().replace(/\s+/g, " "),
        required_level: row.level,
      })),
    };
  }

  async function submit(mode: "draft" | "publish" | "save") {
    setServerError("");
    // Published jobs (new or existing) must keep at least one skill, because the match needs it.
    const needsSkills = mode === "publish" || (mode === "save" && job?.status === "Published");
    if (!validate(needsSkills)) return;

    setSaving(mode);
    try {
      if (isEdit && id) {
        await hrApi.updateJob(id, buildPayload());
        toast.success("Job updated");
      } else {
        await hrApi.createJob({ ...buildPayload(), status: mode === "publish" ? "Published" : "Draft" });
        toast.success(mode === "publish" ? "Job published" : "Job saved as draft");
      }
      navigate("/hr/jobs");
    } catch (err) {
      setServerError((err as Error).message);
      setSaving("");
    }
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit(isEdit ? "save" : "draft");
  }

  return (
    <>
      <PageHeader
        title={isEdit ? "Edit job" : "Create job"}
        subtitle={isEdit ? undefined : "Describe the vacancy and the skills it requires."}
        backTo="/hr/jobs"
        backLabel="Back to jobs"
        actions={job ? <StatusBadge status={job.status} /> : undefined}
      />

      <form onSubmit={handleSubmit} noValidate className="stack">
        {serverError && <Alert type="error">{serverError}</Alert>}

        <Card title="Job details">
          <div className="form-grid">
            <div className="span-2">
              <TextField
                label="Job title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                error={errors.title}
                placeholder="e.g. Frontend Developer"
              />
            </div>
            <SelectField
              label="Department"
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              error={errors.department}
            >
              <option value="">Select a department...</option>
              {(departments.data?.departments ?? []).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </SelectField>
            <div className="span-2">
              <TextAreaField
                label="Description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                error={errors.description}
                placeholder="What will this person do?"
              />
            </div>
          </div>
        </Card>

        <Card title="Required skills">
          <p className="muted small spaced-bottom">
            Only list skills that are really needed. Overly strict requirements can unfairly lower good
            candidates' match scores.
          </p>
          <datalist id="job-skill-catalog">
            {(catalog.data?.skills ?? []).map((s) => (
              <option key={s.id} value={s.name} />
            ))}
          </datalist>

          <div className="skill-req-list">
            {skills.map((row) => (
              <div key={row.key} className="skill-req-row">
                <TextField
                  label="Skill"
                  list="job-skill-catalog"
                  value={row.name}
                  onChange={(e) => updateRow(row.key, { name: e.target.value })}
                  error={rowErrors[row.key]}
                  placeholder="e.g. React"
                />
                <SelectField
                  label="Required level"
                  value={row.level}
                  onChange={(e) => updateRow(row.key, { level: e.target.value as ProficiencyLevel })}
                >
                  {PROFICIENCY_LEVELS.map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </SelectField>
                <button
                  type="button"
                  className="icon-btn icon-btn-danger skill-req-remove"
                  aria-label="Remove skill"
                  onClick={() => setSkills((rows) => rows.filter((r) => r.key !== row.key))}
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))}
          </div>
          {errors.skills && <p className="field-error">{errors.skills}</p>}

          <div className="spaced">
            <Button variant="secondary" size="sm" icon={<Plus size={14} />} onClick={() => setSkills((rows) => [...rows, newRow()])}>
              Add skill
            </Button>
          </div>
        </Card>

        <div className="form-actions">
          <Button variant="secondary" onClick={() => navigate("/hr/jobs")} disabled={saving !== ""}>
            Cancel
          </Button>
          {isEdit ? (
            <Button type="submit" loading={saving === "save"}>
              Save changes
            </Button>
          ) : (
            <>
              <Button type="submit" variant="secondary" loading={saving === "draft"} disabled={saving === "publish"}>
                Save as draft
              </Button>
              <Button onClick={() => submit("publish")} loading={saving === "publish"} disabled={saving === "draft"}>
                Publish now
              </Button>
            </>
          )}
        </div>
      </form>
    </>
  );
}
