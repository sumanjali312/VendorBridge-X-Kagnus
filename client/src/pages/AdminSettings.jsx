import { useEffect, useState } from "react";
import {
  Building2,
  Globe,
  ShieldCheck,
  Save,
  RotateCcw,
  Settings,
  CheckCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./AdminSettings.css";

const defaultSettings = {
  companyName: "VendorBridge",
  companyEmail: "admin@vendorbridge.com",
  companyPhone: "",
  companyAddress: "",
  currency: "INR",
  timezone: "Asia/Kolkata",
  dateFormat: "DD/MM/YYYY",
  sessionTimeout: "30",
  passwordMinLength: "12",
  requireUppercase: true,
  requireNumber: true,
  requireSpecial: true,
};

export default function AdminSettings() {
  const { user } = useAuth();

  const [settings, setSettings] = useState(defaultSettings);
  const [message, setMessage] = useState("");

  useEffect(() => {
    try {
      const saved = localStorage.getItem("vendorbridge-admin-settings");

      if (saved) {
        setSettings({
          ...defaultSettings,
          ...JSON.parse(saved),
        });
      }
    } catch {
      setSettings(defaultSettings);
    }
  }, []);

  function handleChange(event) {
    const { name, value, type, checked } = event.target;

    setSettings((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));

    setMessage("");
  }

  function handleSave(event) {
    event.preventDefault();

    try {
      localStorage.setItem(
        "vendorbridge-admin-settings",
        JSON.stringify(settings)
      );

      setMessage("Settings saved successfully.");
    } catch {
      setMessage("Unable to save settings in this browser.");
    }
  }

  function handleReset() {
    setSettings(defaultSettings);
    localStorage.removeItem("vendorbridge-admin-settings");
    setMessage("Settings have been reset.");
  }

  if (user?.role !== "Admin") {
    return (
      <div className="settings-access-denied">
        <ShieldCheck size={42} />
        <h2>Access Restricted</h2>
        <p>Only administrators can access these settings.</p>
      </div>
    );
  }

  return (
    <div className="admin-settings-page">
      <div className="settings-heading">
        <div>
          <span className="settings-eyebrow">ADMINISTRATION</span>
          <h1>System Settings</h1>
          <p>Manage your company details and system preferences.</p>
        </div>

        <div className="settings-heading-icon">
          <Settings size={25} />
        </div>
      </div>

      {message && (
        <div className="settings-message">
          <CheckCircle size={18} />
          {message}
        </div>
      )}

      <form onSubmit={handleSave}>
        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-section-icon">
              <Building2 size={20} />
            </div>
            <div>
              <h2>Company Information</h2>
              <p>Update your organization details.</p>
            </div>
          </div>

          <div className="settings-grid">
            <label className="settings-field">
              Company Name
              <input
                name="companyName"
                value={settings.companyName}
                onChange={handleChange}
                required
              />
            </label>

            <label className="settings-field">
              Company Email
              <input
                type="email"
                name="companyEmail"
                value={settings.companyEmail}
                onChange={handleChange}
                required
              />
            </label>

            <label className="settings-field">
              Phone Number
              <input
                type="tel"
                name="companyPhone"
                value={settings.companyPhone}
                onChange={handleChange}
                placeholder="Enter company phone number"
              />
            </label>

            <label className="settings-field settings-full-width">
              Company Address
              <textarea
                name="companyAddress"
                value={settings.companyAddress}
                onChange={handleChange}
                placeholder="Enter company address"
                rows="3"
              />
            </label>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-section-icon">
              <Globe size={20} />
            </div>
            <div>
              <h2>General Preferences</h2>
              <p>Configure currency, timezone and date display.</p>
            </div>
          </div>

          <div className="settings-grid">
            <label className="settings-field">
              Currency
              <select
                name="currency"
                value={settings.currency}
                onChange={handleChange}
              >
                <option value="INR">INR - Indian Rupee</option>
                <option value="USD">USD - US Dollar</option>
                <option value="EUR">EUR - Euro</option>
                <option value="GBP">GBP - British Pound</option>
              </select>
            </label>

            <label className="settings-field">
              Timezone
              <select
                name="timezone"
                value={settings.timezone}
                onChange={handleChange}
              >
                <option value="Asia/Kolkata">India (IST)</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">New York</option>
                <option value="Europe/London">London</option>
              </select>
            </label>

            <label className="settings-field">
              Date Format
              <select
                name="dateFormat"
                value={settings.dateFormat}
                onChange={handleChange}
              >
                <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                <option value="YYYY-MM-DD">YYYY-MM-DD</option>
              </select>
            </label>
          </div>
        </section>

        <section className="settings-card">
          <div className="settings-card-heading">
            <div className="settings-section-icon">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h2>Security Preferences</h2>
              <p>Configure the intended security policy.</p>
            </div>
          </div>

          <div className="settings-grid">
            <label className="settings-field">
              Session Timeout
              <select
                name="sessionTimeout"
                value={settings.sessionTimeout}
                onChange={handleChange}
              >
                <option value="15">15 minutes</option>
                <option value="30">30 minutes</option>
                <option value="60">60 minutes</option>
                <option value="120">120 minutes</option>
              </select>
            </label>

            <label className="settings-field">
              Minimum Password Length
              <select
                name="passwordMinLength"
                value={settings.passwordMinLength}
                onChange={handleChange}
              >
                <option value="8">8 characters</option>
                <option value="10">10 characters</option>
                <option value="12">12 characters</option>
                <option value="14">14 characters</option>
              </select>
            </label>
          </div>

          <div className="settings-checkboxes">
            <label>
              <input
                type="checkbox"
                name="requireUppercase"
                checked={settings.requireUppercase}
                onChange={handleChange}
              />
              Require uppercase letters
            </label>

            <label>
              <input
                type="checkbox"
                name="requireNumber"
                checked={settings.requireNumber}
                onChange={handleChange}
              />
              Require numbers
            </label>

            <label>
              <input
                type="checkbox"
                name="requireSpecial"
                checked={settings.requireSpecial}
                onChange={handleChange}
              />
              Require special characters
            </label>
          </div>
        </section>

        <div className="settings-actions">
          <button
            type="button"
            className="settings-reset-btn"
            onClick={handleReset}
          >
            <RotateCcw size={17} />
            Reset
          </button>

          <button type="submit" className="settings-save-btn">
            <Save size={17} />
            Save Settings
          </button>
        </div>
      </form>
    </div>
  );
}