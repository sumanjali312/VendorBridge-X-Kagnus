
import { useState } from "react";
import {
  Eye,
  EyeOff,
  Globe,
  LockKeyhole,
  Mail,
  Phone,
  UserRound,
  UserPlus,
} from "lucide-react";

import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import AuthFrame from "./AuthFrame.jsx";

const ROLES = [
  "Procurement Officer",
  "Manager/Approver",
  "Vendor",
];

export default function Register() {
  const navigate = useNavigate();
  const { register } = useAuth();

  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    role: "Procurement Officer",
    country: "India",
    additionalInfo: "",
    password: "",
    confirmPassword: "",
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

    const firstName = form.firstName.trim();
    const lastName = form.lastName.trim();
    const email = form.email.trim().toLowerCase();
    const phone = form.phone.trim();

    const phoneDigits = phone.replace(/\D/g, "");

    if (!firstName || !lastName) {
      setError("Please enter your first and last name.");
      return;
    }

    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      setError("Enter a valid phone number with 10 to 15 digits.");
      return;
    }

    if (form.password.length < 8 || form.password.length > 10) {
      setError("Password must contain 8 to 10 characters.");
      return;
    }

    if (form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      // User model expects a single "name" field.
      const details = {
        name: `${firstName} ${lastName}`,
        email,
        phone,
        role: form.role,
        country: form.country.trim(),
        additionalInfo: form.additionalInfo.trim(),
        password: form.password,
      };

      const user = await register(details);

      if (user.role === "Admin") {
        navigate("/admin/dashboard", { replace: true });
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch (requestError) {
      setError(
        requestError.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthFrame
      title="Create your account"
      subtitle="Start managing procurement with VendorBridge."
    >
      <form className="auth-form register-form" onSubmit={handleSubmit}>
        {error && (
          <div className="auth-error" role="alert">
            {error}
          </div>
        )}

        <div className="auth-row">
          <label className="auth-field">
            First name

            <span className="auth-input">
              <UserRound size={17} />
              <input
                name="firstName"
                autoComplete="given-name"
                placeholder="First name"
                maxLength={50}
                value={form.firstName}
                onChange={update}
                required
              />
            </span>
          </label>

          <label className="auth-field">
            Last name

            <span className="auth-input">
              <UserRound size={17} />
              <input
                name="lastName"
                autoComplete="family-name"
                placeholder="Last name"
                maxLength={50}
                value={form.lastName}
                onChange={update}
                required
              />
            </span>
          </label>
        </div>

        <div className="auth-row">
          <label className="auth-field">
            Email address

            <span className="auth-input">
              <Mail size={17} />
              <input
                type="email"
                name="email"
                autoComplete="email"
                placeholder="you@company.com"
                value={form.email}
                onChange={update}
                required
              />
            </span>
          </label>

          <label className="auth-field">
            Phone number

            <span className="auth-input">
              <Phone size={17} />
              <input
                type="tel"
                name="phone"
                autoComplete="tel"
                placeholder="9876543210"
                maxLength={15}
                value={form.phone}
                onChange={update}
                required
              />
            </span>
          </label>
        </div>

        <div className="auth-row">
          <label className="auth-field">
            Role

            <span className="auth-input">
              <UserRound size={17} />

              <select
                name="role"
                value={form.role}
                onChange={update}
              >
                {ROLES.map((role) => (
                  <option key={role} value={role}>
                    {role}
                  </option>
                ))}
              </select>
            </span>
          </label>

          <label className="auth-field">
            Country

            <span className="auth-input">
              <Globe size={17} />

              <input
                name="country"
                autoComplete="country-name"
                placeholder="India"
                maxLength={60}
                value={form.country}
                onChange={update}
                required
              />
            </span>
          </label>
        </div>

        <label className="auth-field">
          Additional information
          <span className="optional-label">(Optional)</span>

          <textarea
            name="additionalInfo"
            rows={3}
            maxLength={500}
            placeholder="Company, department or anything we should know..."
            value={form.additionalInfo}
            onChange={update}
          />
        </label>

        <label className="auth-field">
          Password

          <span className="auth-input">
            <LockKeyhole size={17} />

            <input
              type={showPassword ? "text" : "password"}
              name="password"
              autoComplete="new-password"
              placeholder="At least 8 to 10 characters"
              minLength={8}
              maxLength={10}
              value={form.password}
              onChange={update}
              required
            />

            <button
              type="button"
              className="password-toggle"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? (
                <EyeOff size={17} />
              ) : (
                <Eye size={17} />
              )}
            </button>
          </span>
        </label>

        <label className="auth-field">
          Confirm password

          <span className="auth-input">
            <LockKeyhole size={17} />

            <input
              type={showPassword ? "text" : "password"}
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Repeat your password"
              value={form.confirmPassword}
              onChange={update}
              required
            />
          </span>
        </label>

        <button
          type="submit"
          className="auth-submit"
          disabled={submitting}
        >
          <UserPlus size={18} />
          {submitting ? "Creating account..." : "Create account"}
        </button>

        <p className="auth-switch">
          Already registered?
          <Link to="/login"> Sign in</Link>
        </p>
      </form>
    </AuthFrame>
  );
}
