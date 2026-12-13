import { FormEvent, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Feedback";
import { TextField } from "../../components/ui/FormFields";
import { useAuth } from "../../context/AuthContext";
import { usePageTitle } from "../../hooks/usePageTitle";
import { emailError, isValid } from "../../utils/validation";
import { canVisit, homePathForRole } from "../../utils/roles";

export default function Login() {
  usePageTitle("Sign in");
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState({ email: "", password: "" });
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setServerError("");

    // 1. check the form in the browser
    const newErrors = {
      email: emailError(email),
      password: password ? "" : "Password is required",
    };
    setErrors(newErrors);
    if (!isValid(newErrors)) return;

    // 2. ask the backend to log in
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      // 3. go to the page the user wanted (if their role may open it) or their own dashboard
      const from = (location.state as { from?: string } | null)?.from;
      navigate(from && canVisit(user.role, from) ? from : homePathForRole(user.role), { replace: true });
    } catch (err) {
      setServerError((err as Error).message);
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <h1>Welcome back</h1>
      <p className="muted">Sign in to continue to TalentOrbit.</p>

      <form onSubmit={handleSubmit} noValidate>
        {serverError && <Alert type="error">{serverError}</Alert>}

        <TextField
          label="Email address"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.email}
          placeholder="you@company.com"
        />
        <TextField
          label="Password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.password}
        />

        <Button type="submit" loading={submitting}>
          Sign in
        </Button>
      </form>

      <p className="auth-switch">
        New employee? <Link to="/signup">Create an account</Link>
      </p>
    </AuthLayout>
  );
}
