import { FormEvent, useState } from "react";
import { Building2, Eye, Pencil, Search, UserPlus, Users } from "lucide-react";
import { commonApi } from "../../api/common";
import { hrApi } from "../../api/hr";
import { LevelBadge, RoleBadge } from "../../components/ui/Badges";
import { Button } from "../../components/ui/Button";
import { Avatar, PageHeader } from "../../components/ui/Card";
import { Alert, EmptyState, ErrorState, Loading } from "../../components/ui/Feedback";
import { SelectField, TextField } from "../../components/ui/FormFields";
import { Modal } from "../../components/ui/Modal";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { useDebounce } from "../../hooks/useDebounce";
import { useFetch } from "../../hooks/useFetch";
import { usePageTitle } from "../../hooks/usePageTitle";
import type { Department, EmployeeRow, Role } from "../../types";
import { roleLabel } from "../../utils/format";
import { emailError, isValid, maxLengthError, nameError, passwordError, phoneError } from "../../utils/validation";

const ROLES: Role[] = ["EMPLOYEE", "MANAGER", "HR_ADMIN"];

export default function HrEmployees() {
  usePageTitle("Employee Management");
  const { user } = useAuth();

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const debouncedSearch = useDebounce(search);

  const employees = useFetch(
    () => hrApi.listEmployees({ search: debouncedSearch, role: roleFilter, department_id: departmentFilter }),
    [debouncedSearch, roleFilter, departmentFilter]
  );
  const departments = useFetch(() => commonApi.getDepartments());
  const managers = useFetch(() => hrApi.listEmployees({ role: "MANAGER" })); // for the "manager" dropdowns

  // Which window is open
  const [viewing, setViewing] = useState<EmployeeRow | null>(null);
  const [editing, setEditing] = useState<EmployeeRow | null>(null);
  const [creatingUser, setCreatingUser] = useState(false);
  const [creatingDepartment, setCreatingDepartment] = useState(false);

  const departmentList = departments.data?.departments ?? [];
  const managerList = managers.data?.employees ?? [];
  const isFiltering = debouncedSearch !== "" || roleFilter !== "" || departmentFilter !== "";

  function refreshAll() {
    employees.reload();
    managers.reload();
  }

  return (
    <>
      <PageHeader
        title="Employee Management"
        subtitle="View employees, assign departments and managers, and manage accounts."
        actions={
          <>
            <Button variant="secondary" icon={<Building2 size={16} />} onClick={() => setCreatingDepartment(true)}>
              Add department
            </Button>
            <Button icon={<UserPlus size={16} />} onClick={() => setCreatingUser(true)}>
              Add account
            </Button>
          </>
        }
      />

      <div className="filters">
        <div className="search-box">
          <Search size={18} />
          <input
            className="input"
            type="search"
            placeholder="Search by name or email..."
            aria-label="Search employees"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="input filter-select" aria-label="Filter by role" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {roleLabel(r)}
            </option>
          ))}
        </select>
        <select
          className="input filter-select"
          aria-label="Filter by department"
          value={departmentFilter}
          onChange={(e) => setDepartmentFilter(e.target.value)}
        >
          <option value="">All departments</option>
          {departmentList.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name}
            </option>
          ))}
        </select>
      </div>

      {employees.loading ? (
        <Loading />
      ) : employees.error || !employees.data ? (
        <ErrorState message={employees.error} onRetry={employees.reload} />
      ) : employees.data.employees.length === 0 ? (
        <EmptyState
          icon={<Users size={24} />}
          title={isFiltering ? "No one matches these filters" : "No employees yet"}
          message={isFiltering ? "Try a different search." : "Add an account to get started."}
        />
      ) : (
        <div className={`card table-card ${employees.fetching ? "table-dim" : ""}`}>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Job title</th>
                  <th>Manager</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {employees.data.employees.map((employee) => (
                  <tr key={employee.employee_id}>
                    <td>
                      <div className="row row-tight">
                        <Avatar name={employee.name} />
                        <span className="cell-strong">
                          {employee.name}
                          <span className="cell-sub">{employee.email}</span>
                        </span>
                      </div>
                    </td>
                    <td>
                      <RoleBadge role={employee.role} />
                    </td>
                    <td>{employee.department_name ?? <span className="muted">Not assigned</span>}</td>
                    <td>{employee.job_title ?? <span className="muted">—</span>}</td>
                    <td>{employee.manager_name ?? <span className="muted">—</span>}</td>
                    <td>
                      <div className="cell-actions">
                        <button className="icon-btn" aria-label={`View ${employee.name}`} title="View" onClick={() => setViewing(employee)}>
                          <Eye size={17} />
                        </button>
                        <button className="icon-btn" aria-label={`Edit ${employee.name}`} title="Edit" onClick={() => setEditing(employee)}>
                          <Pencil size={17} />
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

      {viewing && <ViewEmployeeModal employee={viewing} onClose={() => setViewing(null)} />}

      {editing && (
        <EditEmployeeModal
          employee={editing}
          isSelf={editing.user_id === user?.id}
          departments={departmentList}
          managers={managerList}
          onClose={() => setEditing(null)}
          onChanged={refreshAll}
        />
      )}

      {creatingUser && (
        <CreateUserModal
          departments={departmentList}
          managers={managerList}
          onClose={() => setCreatingUser(false)}
          onCreated={() => {
            setCreatingUser(false);
            refreshAll();
          }}
        />
      )}

      {creatingDepartment && (
        <CreateDepartmentModal
          onClose={() => setCreatingDepartment(false)}
          onCreated={() => {
            setCreatingDepartment(false);
            departments.reload();
          }}
        />
      )}
    </>
  );
}

// ---------- View (read only, with skills) ----------
function ViewEmployeeModal({ employee, onClose }: { employee: EmployeeRow; onClose: () => void }) {
  const result = useFetch(() => hrApi.getEmployee(employee.employee_id), [employee.employee_id]);

  return (
    <Modal title={employee.name} onClose={onClose} wide>
      {result.loading ? (
        <Loading />
      ) : result.error || !result.data ? (
        <ErrorState message={result.error} onRetry={result.reload} />
      ) : (
        <div className="stack stack-tight">
          <dl className="detail-list">
            <div>
              <dt>Email</dt>
              <dd>{result.data.profile.email}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{result.data.profile.phone ?? <span className="muted">Not added</span>}</dd>
            </div>
            <div>
              <dt>Role</dt>
              <dd>
                <RoleBadge role={result.data.profile.role} />
              </dd>
            </div>
            <div>
              <dt>Job title</dt>
              <dd>{result.data.profile.job_title ?? <span className="muted">Not added</span>}</dd>
            </div>
            <div>
              <dt>Department</dt>
              <dd>{result.data.profile.department_name ?? <span className="muted">Not assigned</span>}</dd>
            </div>
            <div>
              <dt>Manager</dt>
              <dd>{result.data.profile.manager_name ?? <span className="muted">Not assigned</span>}</dd>
            </div>
          </dl>
          <h3 className="subheading">Skills</h3>
          {result.data.skills.length === 0 ? (
            <p className="muted">No skills added yet.</p>
          ) : (
            <ul className="chip-list">
              {result.data.skills.map((skill) => (
                <li key={skill.id} className="chip">
                  {skill.skill_name} <LevelBadge level={skill.proficiency_level} />
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}

// ---------- Edit details + change role ----------
function EditEmployeeModal({
  employee,
  isSelf,
  departments,
  managers,
  onClose,
  onChanged,
}: {
  employee: EmployeeRow;
  isSelf: boolean;
  departments: Department[];
  managers: EmployeeRow[];
  onClose: () => void;
  onChanged: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: employee.name,
    job_title: employee.job_title ?? "",
    phone: employee.phone ?? "",
    department_id: employee.department_id ? String(employee.department_id) : "",
    manager_id: employee.manager_id ? String(employee.manager_id) : "",
  });
  const [errors, setErrors] = useState({ name: "", job_title: "", phone: "" });
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  const [role, setRole] = useState<Role>(employee.role);
  const [roleError, setRoleError] = useState("");
  const [changingRole, setChangingRole] = useState(false);

  async function handleSave(event: FormEvent) {
    event.preventDefault();
    setServerError("");

    const newErrors = {
      name: nameError(form.name),
      job_title: maxLengthError(form.job_title, 100, "Job title"),
      phone: phoneError(form.phone),
    };
    setErrors(newErrors);
    if (!isValid(newErrors)) return;

    setSaving(true);
    try {
      await hrApi.updateEmployee(employee.employee_id, {
        name: form.name.trim(),
        job_title: form.job_title.trim(),
        phone: form.phone.trim(),
        department_id: form.department_id ? Number(form.department_id) : null,
        manager_id: form.manager_id ? Number(form.manager_id) : null,
      });
      toast.success("Employee updated");
      onChanged();
      onClose();
    } catch (err) {
      setServerError((err as Error).message);
      setSaving(false);
    }
  }

  async function handleRoleChange() {
    setRoleError("");
    setChangingRole(true);
    try {
      await hrApi.changeRole(employee.employee_id, role);
      toast.success(`${employee.name} is now ${roleLabel(role)}`);
      onChanged();
      onClose();
    } catch (err) {
      setRoleError((err as Error).message); // e.g. manager still has team members
      setChangingRole(false);
    }
  }

  return (
    <Modal
      title={`Edit ${employee.name}`}
      onClose={onClose}
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="edit-employee-form" loading={saving}>
            Save changes
          </Button>
        </>
      }
    >
      <div className="stack">
        <form id="edit-employee-form" onSubmit={handleSave} noValidate className="stack stack-tight">
          {serverError && <Alert type="error">{serverError}</Alert>}
          <div className="form-grid">
            <TextField label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
            <TextField label="Job title" value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} error={errors.job_title} />
            <TextField label="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} error={errors.phone} />
            <SelectField label="Department" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
              <option value="">Not assigned</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </SelectField>
            <div className="span-2">
              <SelectField label="Manager" value={form.manager_id} onChange={(e) => setForm({ ...form, manager_id: e.target.value })}>
                <option value="">Not assigned</option>
                {managers
                  .filter((m) => m.user_id !== employee.user_id)
                  .map((m) => (
                    <option key={m.user_id} value={m.user_id}>
                      {m.name}
                    </option>
                  ))}
              </SelectField>
            </div>
          </div>
        </form>

        <div className="role-box">
          <h3 className="subheading">Account role</h3>
          <div className="role-row">
            <SelectField
              label="Role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              disabled={isSelf}
              hint={isSelf ? "You cannot change your own role." : "Promote someone to Manager or HR Admin here."}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {roleLabel(r)}
                </option>
              ))}
            </SelectField>
            <Button variant="secondary" onClick={handleRoleChange} loading={changingRole} disabled={isSelf || role === employee.role}>
              Change role
            </Button>
          </div>
          {roleError && <Alert type="error">{roleError}</Alert>}
        </div>
      </div>
    </Modal>
  );
}

// ---------- Create an account with any role ----------
function CreateUserModal({
  departments,
  managers,
  onClose,
  onCreated,
}: {
  departments: Department[];
  managers: EmployeeRow[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "MANAGER" as Role,
    department_id: "",
    manager_id: "",
    job_title: "",
  });
  const [errors, setErrors] = useState({ name: "", email: "", password: "", job_title: "" });
  const [serverError, setServerError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError("");

    const newErrors = {
      name: nameError(form.name),
      email: emailError(form.email),
      password: passwordError(form.password),
      job_title: maxLengthError(form.job_title, 100, "Job title"),
    };
    setErrors(newErrors);
    if (!isValid(newErrors)) return;

    setSaving(true);
    try {
      await hrApi.createUser({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        role: form.role,
        department_id: form.department_id ? Number(form.department_id) : null,
        manager_id: form.manager_id ? Number(form.manager_id) : null,
        job_title: form.job_title.trim(),
      });
      toast.success(`${roleLabel(form.role)} account created`);
      onCreated();
    } catch (err) {
      setServerError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Add account"
      onClose={onClose}
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="create-user-form" loading={saving}>
            Create account
          </Button>
        </>
      }
    >
      <form id="create-user-form" onSubmit={handleSubmit} noValidate className="stack stack-tight">
        <Alert type="info">
          Public sign-up only creates Employee accounts. Manager and HR Admin accounts are created here.
        </Alert>
        {serverError && <Alert type="error">{serverError}</Alert>}
        <div className="form-grid">
          <TextField label="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} />
          <TextField label="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
          <TextField
            label="Temporary password"
            type="password"
            autoComplete="new-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            error={errors.password}
            hint="At least 8 characters, with a letter and a number."
          />
          <SelectField label="Role" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value as Role })}>
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {roleLabel(r)}
              </option>
            ))}
          </SelectField>
          <SelectField label="Department (optional)" value={form.department_id} onChange={(e) => setForm({ ...form, department_id: e.target.value })}>
            <option value="">Not assigned</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </SelectField>
          <SelectField label="Manager (optional)" value={form.manager_id} onChange={(e) => setForm({ ...form, manager_id: e.target.value })}>
            <option value="">Not assigned</option>
            {managers.map((m) => (
              <option key={m.user_id} value={m.user_id}>
                {m.name}
              </option>
            ))}
          </SelectField>
          <div className="span-2">
            <TextField label="Job title (optional)" value={form.job_title} onChange={(e) => setForm({ ...form, job_title: e.target.value })} error={errors.job_title} />
          </div>
        </div>
      </form>
    </Modal>
  );
}

// ---------- Create a department ----------
function CreateDepartmentModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 100) {
      setError("Department name must be between 2 and 100 characters");
      return;
    }
    setError("");
    setSaving(true);
    try {
      await hrApi.createDepartment(trimmed);
      toast.success(`Department "${trimmed}" created`);
      onCreated();
    } catch (err) {
      setError((err as Error).message);
      setSaving(false);
    }
  }

  return (
    <Modal
      title="Add department"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="create-department-form" loading={saving}>
            Create department
          </Button>
        </>
      }
    >
      <form id="create-department-form" onSubmit={handleSubmit} noValidate>
        <TextField label="Department name" value={name} onChange={(e) => setName(e.target.value)} error={error} autoFocus />
      </form>
    </Modal>
  );
}
