import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Feedback";
import { TextField } from "../../components/ui/FormFields";
import { useAuth } from "../../context/AuthContext";
import { usePageTitle } from "../../hooks/usePageTitle";
import { homePathForRole } from "../../utils/roles";
import { emailError, isValid, nameError, passwordError } from "../../utils/validation";

// Public sign-up. It can only create EMPLOYEE accounts:
// this form has no role field, and the backend ignores any role anyway.
export default function Signup() {
  usePageTitle("Create account");
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [errors, setErrors] = useState({ name: "", email: "", password: "", confirm: "" });
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update(field: keyof typeof form, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError("");

    const newErrors = {
      name: nameError(form.name),
      email: emailError(form.email),
      password: passwordError(form.password),
      confirm: !form.confirm
        ? "Please confirm your password"
        : form.confirm !== form.password
          ? "Passwords do not match"
          : "",
    };
    setErrors(newErrors);
    if (!isValid(newErrors)) return;

    setSubmitting(true);
    try {
      const user = await register(form.name.trim(), form.email.trim(), form.password, form.confirm);
      navigate(homePathForRole(user.role), { replace: true });
    } catch (err) {
      setServerError((err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Join TalentOrbit</h1>
      <p className="muted">Create your employee account to explore internal opportunities.</p>

      <form onSubmit={handleSubmit} noValidate>
        {serverError && <Alert type="error">{serverError}</Alert>}

        <TextField
          label="Full name"
          autoComplete="name"
          value={form.name}
          onChange={(e) => update("name", e.target.value)}
          error={errors.name}
        />
        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => update("email", e.target.value)}
          error={errors.email}
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={(e) => update("password", e.target.value)}
          error={errors.password}
          hint="At least 8 characters, with a letter and a number."
        />
        <TextField
          label="Confirm password"
          type="password"
          autoComplete="new-password"
          value={form.confirm}
          onChange={(e) => update("confirm", e.target.value)}
          error={errors.confirm}
        />

        <Button type="submit" loading={submitting}>
          Create account
        </Button>
      </form>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
