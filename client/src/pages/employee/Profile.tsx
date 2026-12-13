import { FormEvent, useState } from "react";
import { Award, Mail, Pencil, Phone, Plus, Trash2 } from "lucide-react";
import { commonApi } from "../../api/common";
import { employeeApi } from "../../api/employee";
import { PROFICIENCY_LEVELS } from "../../constants";
import { Button } from "../../components/ui/Button";
import { Avatar, Card, PageHeader } from "../../components/ui/Card";
import { EmptyState, ErrorState, Loading, Alert } from "../../components/ui/Feedback";
import { SelectField, TextField } from "../../components/ui/FormFields";
import { ConfirmDialog, Modal } from "../../components/ui/Modal";
import { RoleBadge } from "../../components/ui/Badges";
import { useToast } from "../../context/ToastContext";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import type { EmployeeSkill, Profile, ProficiencyLevel } from "../../types";
import { isValid, maxLengthError, nameError, phoneError } from "../../utils/validation";

export default function EmployeeProfile() {
  usePageTitle("My Profile & Skills");
  const toast = useToast();
  const profileData = useFetch(() => employeeApi.getProfile());
  const catalog = useFetch(() => commonApi.getSkills()); // suggestions while typing a skill name

  const [editing, setEditing] = useState(false);
  const [skillToDelete, setSkillToDelete] = useState<EmployeeSkill | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [busySkillId, setBusySkillId] = useState<number | null>(null);

  // Add-skill form
  const [skillName, setSkillName] = useState("");
  const [level, setLevel] = useState<ProficiencyLevel>("Beginner");
  const [skillError, setSkillError] = useState("");
  const [adding, setAdding] = useState(false);

  if (profileData.loading) return <Loading />;
  if (profileData.error || !profileData.data) {
    return <ErrorState message={profileData.error} onRetry={profileData.reload} />;
  }
  const { profile, skills } = profileData.data;

  async function handleAddSkill(event: FormEvent) {
    event.preventDefault();
    const name = skillName.trim().replace(/\s+/g, " ");

    if (!name) return setSkillError("Enter a skill name");
    if (name.length > 50) return setSkillError("Skill name must be at most 50 characters");
    if (skills.some((s) => s.skill_name.toLowerCase() === name.toLowerCase())) {
      return setSkillError("You already have this skill. Change its level in the list below.");
    }
    setSkillError("");

    setAdding(true);
    try {
      await employeeApi.addSkill(name, level);
      toast.success(`${name} added`);
      setSkillName("");
      setLevel("Beginner");
      profileData.reload();
      catalog.reload();
    } catch (err) {
      setSkillError((err as Error).message);
    } finally {
      setAdding(false);
    }
  }

  async function handleLevelChange(skill: EmployeeSkill, newLevel: ProficiencyLevel) {
    setBusySkillId(skill.id);
    try {
      await employeeApi.updateSkill(skill.id, newLevel);
      toast.success(`${skill.skill_name} is now ${newLevel}`);
      profileData.reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setBusySkillId(null);
    }
  }

  async function handleDelete() {
    if (!skillToDelete) return;
    setDeleting(true);
    try {
      await employeeApi.deleteSkill(skillToDelete.id);
      toast.success(`${skillToDelete.skill_name} removed`);
      setSkillToDelete(null);
      profileData.reload();
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <PageHeader title="My Profile & Skills" subtitle="Keep your skills up to date to get accurate job matches." />

      <div className="two-col two-col-aside-left">
        {/* Profile details */}
        <Card
          title="Personal information"
          actions={
            <Button variant="secondary" size="sm" icon={<Pencil size={14} />} onClick={() => setEditing(true)}>
              Edit
            </Button>
          }
        >
          <div className="profile-head">
            <Avatar name={profile.name} size="lg" />
            <div>
              <h3>{profile.name}</h3>
              <RoleBadge role={profile.role} />
            </div>
          </div>
          <dl className="detail-list">
            <div>
              <dt>
                <Mail size={14} /> Email
              </dt>
              <dd>{profile.email}</dd>
            </div>
            <div>
              <dt>
                <Phone size={14} /> Phone
              </dt>
              <dd>{profile.phone || <span className="muted">Not added</span>}</dd>
            </div>
            <div>
              <dt>Job title</dt>
              <dd>{profile.job_title || <span className="muted">Not added</span>}</dd>
            </div>
            <div>
              <dt>Department</dt>
              <dd>{profile.department_name || <span className="muted">Not assigned yet</span>}</dd>
            </div>
            <div>
              <dt>Manager</dt>
              <dd>{profile.manager_name || <span className="muted">Not assigned yet</span>}</dd>
            </div>
          </dl>
          <p className="muted small">Department and manager are set by HR.</p>
        </Card>

        {/* Skills */}
        <Card title={`My skills (${skills.length})`}>
          <form className="skill-form" onSubmit={handleAddSkill} noValidate>
            <TextField
              label="Skill"
              list="skill-catalog"
              value={skillName}
              onChange={(e) => setSkillName(e.target.value)}
              placeholder="e.g. React"
              error={skillError}
            />
            <datalist id="skill-catalog">
              {(catalog.data?.skills ?? []).map((s) => (
                <option key={s.id} value={s.name} />
              ))}
            </datalist>
            <SelectField label="Level" value={level} onChange={(e) => setLevel(e.target.value as ProficiencyLevel)}>
              {PROFICIENCY_LEVELS.map((l) => (
                <option key={l}>{l}</option>
              ))}
            </SelectField>
            <Button type="submit" icon={<Plus size={16} />} loading={adding}>
              Add skill
            </Button>
          </form>

          {skills.length === 0 ? (
            <EmptyState
              icon={<Award size={24} />}
              title="No skills added yet"
              message="Add your first skill above. Your skills are used to calculate your match for each job."
            />
          ) : (
            <ul className="skill-list">
              {skills.map((skill) => (
                <li key={skill.id} className="skill-row">
                  <span className="skill-name">{skill.skill_name}</span>
                  <select
                    className="input skill-level-select"
                    aria-label={`Level for ${skill.skill_name}`}
                    value={skill.proficiency_level}
                    disabled={busySkillId === skill.id}
                    onChange={(e) => handleLevelChange(skill, e.target.value as ProficiencyLevel)}
                  >
                    {PROFICIENCY_LEVELS.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                  <button
                    className="icon-btn icon-btn-danger"
                    aria-label={`Remove ${skill.skill_name}`}
                    onClick={() => setSkillToDelete(skill)}
                  >
                    <Trash2 size={17} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {editing && (
        <EditProfileModal
          profile={profile}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            toast.success("Profile updated");
            profileData.reload();
          }}
        />
      )}

      {skillToDelete && (
        <ConfirmDialog
          title="Remove skill"
          message={`Remove ${skillToDelete.skill_name} from your profile? Your job matches will change.`}
          confirmLabel="Remove"
          danger
          loading={deleting}
          onConfirm={handleDelete}
          onCancel={() => setSkillToDelete(null)}
        />
      )}
    </>
  );
}

// ----- Edit profile window -----
function EditProfileModal({
  profile,
  onClose,
  onSaved,
}: {
  profile: Profile;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState({
    name: profile.name,
    phone: profile.phone ?? "",
    job_title: profile.job_title ?? "",
  });
  const [errors, setErrors] = useState({ name: "", phone: "", job_title: "" });
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError("");

    const newErrors = {
      name: nameError(form.name),
      phone: phoneError(form.phone),
      job_title: maxLengthError(form.job_title, 100, "Job title"),
    };
    setErrors(newErrors);
    if (!isValid(newErrors)) return;

    setSaving(true);
    try {
      await employeeApi.updateProfile({
        name: form.name.trim(),
        phone: form.phone.trim(),
        job_title: form.job_title.trim(),
      });
      onSaved();
    } catch (err) {
      setServerError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Edit profile"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="edit-profile-form" loading={saving}>
            Save changes
          </Button>
        </>
      }
    >
      <form id="edit-profile-form" className="stack stack-tight" onSubmit={handleSubmit} noValidate>
        {serverError && <Alert type="error">{serverError}</Alert>}
        <TextField
          label="Full name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          error={errors.name}
        />
        <TextField
          label="Phone"
          value={form.phone}
          onChange={(e) => setForm({ ...form, phone: e.target.value })}
          error={errors.phone}
          placeholder="+92 300 1234567"
        />
        <TextField
          label="Job title"
          value={form.job_title}
          onChange={(e) => setForm({ ...form, job_title: e.target.value })}
          error={errors.job_title}
        />
      </form>
    </Modal>
  );
}
