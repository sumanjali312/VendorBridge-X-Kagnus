
import { Link } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import "./Authentication.css";

export default function AuthFrame({ title, subtitle, children }) {
  return (
    <main className="auth-page">
      <header className="auth-topbar">
        <Link to="/login" className="auth-brand">
          <span className="brand-mark">V</span>
          <span>VendorBridge</span>
        </Link>

        <span className="auth-topbar-label">
          PROCUREMENT CLOUD
        </span>
      </header>

      <section className="auth-layout">
        <div className="auth-intro">
          <span className="intro-tag">
            PROCUREMENT, CONNECTED
          </span>

          <h1>
            Better vendor relationships
            <span> start here.</span>
          </h1>

          <p>
            Keep supplier information and procurement
            work connected in one workspace.
          </p>

          <div className="intro-footer">
            <ShieldCheck size={19} />
            <span>Secure procurement workspace</span>
          </div>
        </div>

        <div className="auth-card">
          <div className="auth-card-header">
            <div className="auth-avatar">
              <span>V</span>
            </div>

            <span className="secure-label">
              SECURE WORKSPACE
            </span>

            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>

          {children}
        </div>
      </section>

      <footer className="auth-footer">
        VendorBridge · Procurement, connected.
      </footer>
    </main>
  );
}
