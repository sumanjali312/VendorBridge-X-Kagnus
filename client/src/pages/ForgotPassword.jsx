
import { useState } from "react";
import { Link } from "react-router-dom";
import { forgotPassword } from "../services/authService.js";
import { Mail, ArrowLeft } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    try {
      setLoading(true);

      const result = await forgotPassword(email.trim().toLowerCase());

      setMessage(
        result.message ||
        "If an account exists, password reset instructions will be sent."
      );
    } catch (err) {
      setError(err.message || "Unable to process your request.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Mail size={35} />

        <h1>Forgot Password?</h1>

        <p>Enter your registered email address to request a password reset.</p>

        <form onSubmit={handleSubmit}>
          <label htmlFor="email">Email Address</label>

          <input
            id="email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="Enter your email"
            required
          />

          {message && <p className="success-message">{message}</p>}
          {error && <p className="error-message">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading ? "Please wait..." : "Send Reset Request"}
          </button>
        </form>

        <Link to="/login">
          <ArrowLeft size={16} /> Back to Login
        </Link>
      </section>
    </main>
  );
}
