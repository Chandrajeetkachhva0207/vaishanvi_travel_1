import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { LogIn, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useAuth } from "./auth";
import { Brand } from "./components";
import { Field } from "./duties";

export function LoginPage() {
  const { user, ready, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && user) {
      void navigate({ to: user.role === "driver" ? "/driver" : "/" });
    }
  }, [ready, user, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Enter your email and password.");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      const signedIn = await login(email.trim(), password);
      toast.success(`Welcome back, ${signedIn.fullName}.`);
      void navigate({ to: signedIn.role === "driver" ? "/driver" : "/" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not sign in.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="auth-card">
        <div className="auth-header">
          <Brand />
          <h1>Sign in to your workspace</h1>
          <p>Access fleet duties, driver workflows, and digital duty slips.</p>
        </div>

        <form onSubmit={submit} className="auth-form">
          <Field label="Email address" required>
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="name@vaishnavitravels.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </Field>
          <Field label="Password" required>
            <input
              type="password"
              required
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </Field>

          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className="auth-submit">
            <LogIn />
            {submitting ? "Signing in…" : "Sign in"}
          </Button>
        </form>

        <div className="auth-footer">
          <span>
            New driver?{" "}
            <Link to="/register" className="text-link">
              Create a driver account
            </Link>
          </span>
        </div>

        <div className="auth-hint">
          <strong>Seeded test accounts</strong>
          <span>Admin: admin@vaishnavitravels.com / Admin@123</span>
          <span>Driver: rajesh@vaishnavitravels.com / Driver@123</span>
        </div>
      </section>
    </div>
  );
}

export function RegisterPage() {
  const { user, ready, register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("");
  const [license, setLicense] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ready && user) {
      void navigate({ to: user.role === "driver" ? "/driver" : "/" });
    }
  }, [ready, user, navigate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const digits = mobile.replace(/\D/g, "").length;
    if (fullName.trim().length < 2) {
      setError("Full name must be at least 2 characters.");
      return;
    }
    if (!email.trim()) {
      setError("Enter a valid email address.");
      return;
    }
    if (!/^\+?[\d\s-]{10,15}$/.test(mobile.trim()) || digits < 10) {
      setError("Enter a valid 10–15 digit mobile number.");
      return;
    }
    if (license.trim().length < 4) {
      setError("Enter your driving licence number.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      const created = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        mobile: mobile.trim(),
        license: license.trim(),
        password,
      });
      toast.success(`Welcome, ${created.fullName}. Your driver account is ready.`);
      void navigate({ to: "/driver" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not complete registration.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell">
      <section className="auth-card auth-card-wide">
        <div className="auth-header">
          <Brand />
          <h1>Register as a driver</h1>
          <p>Create your Vaishnavi Travels driver account to view and manage assigned duties.</p>
        </div>

        <form onSubmit={submit} className="auth-form">
          <div className="form-grid">
            <Field label="Full name" required>
              <input
                required
                placeholder="Rajesh Kumar"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </Field>
            <Field label="Email address" required>
              <input
                type="email"
                required
                autoComplete="email"
                placeholder="driver@vaishnavitravels.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </Field>
            <Field label="Mobile number" required>
              <input
                type="tel"
                required
                placeholder="9876543210"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
              />
            </Field>
            <Field label="Driving licence number" required>
              <input
                required
                placeholder="MH1220210045123"
                value={license}
                onChange={(e) => setLicense(e.target.value)}
              />
            </Field>
            <Field label="Password" required>
              <input
                type="password"
                required
                autoComplete="new-password"
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </Field>
            <Field label="Confirm password" required>
              <input
                type="password"
                required
                autoComplete="new-password"
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </Field>
          </div>

          {error && (
            <p role="alert" className="form-error">
              {error}
            </p>
          )}

          <Button type="submit" disabled={submitting} className="auth-submit">
            <UserPlus />
            {submitting ? "Creating account…" : "Create driver account"}
          </Button>
        </form>

        <div className="auth-footer">
          <span>
            Already have an account?{" "}
            <Link to="/login" className="text-link">
              Sign in
            </Link>
          </span>
        </div>
      </section>
    </div>
  );
}
