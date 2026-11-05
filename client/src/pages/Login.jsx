
import { useState } from "react";
import {
  Eye,
  EyeOff,
  Mail,
  LockKeyhole,
  LogIn,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import AuthFrame from "./AuthFrame.jsx";

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  function update(event) {
    const { name, value } = event.target;

    setForm((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    if (!form.email.trim() || !form.password) {
      setError("Please enter your email and password.");
      return;
    }

    setSubmitting(true);

    try {
      const user = await login({
        email: form.email.trim().toLowerCase(),
        password: form.password,
      });

      if (user.role === "Admin") {
        navigate("/admin/dashboard", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (requestError) {
      setError(
        requestError.message || "Login failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFrame
      title="Welcome back"
      subtitle="Sign in to continue to VendorBridge."
    >
      <form className="auth-form" onSubmit={handleSubmit}>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <label className="auth-field">
          Email address

          <span className="auth-input">
            <Mail size={18} />

            <input
              type="email"
              name="email"
              autoComplete="username"
              placeholder="you@company.com"
              value={form.email}
              onChange={update}
              required
            />
          </span>
        </label>

        <label className="auth-field">
          Password

          <span className="auth-input">
            <LockKeyhole size={18} />

            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="current-password"
              placeholder="Enter your password"
              value={form.password}
              onChange={update}
              required
            />

            <button
              type="button"
              className="password-toggle"
              aria-label={
                showPassword ? "Hide password" : "Show password"
              }
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff size={18} />
              ) : (
                <Eye size={18} />
              )}
            </button>
          </span>
        </label>

        <div className="auth-forgot">
          <Link to="/forgot-password">
            Forgot password?
          </Link>
        </div>

        <button
          type="submit"
          className="auth-submit"
          disabled={submitting}
        >
          <LogIn size={18} />
          {submitting ? "Signing in..." : "Sign in"}
        </button>

        <p className="auth-switch">
          Don't have an account?
          <Link to="/register"> Create account</Link>
        </p>
      </form>
    </AuthFrame>
  );
}
