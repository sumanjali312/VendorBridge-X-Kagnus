
import {
  Users,
  Building2,
  ShieldCheck,
  Activity,
  FileText,
  ClipboardList,
  ShoppingCart,
  FileCheck,
  BarChart3,
  ArrowUpRight,
  Clock,
  Plus,
  Settings,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const stats = [
  {
    label: "Total Users",
    value: "0",
    description: "Registered accounts",
    icon: Users,
    color: "blue",
  },
  {
    label: "Total Vendors",
    value: "0",
    description: "Registered suppliers",
    icon: Building2,
    color: "purple",
  },
  {
    label: "Active Users",
    value: "0",
    description: "Currently enabled",
    icon: Activity,
    color: "green",
  },
  {
    label: "Pending Approvals",
    value: "0",
    description: "Awaiting review",
    icon: Clock,
    color: "orange",
  },
];

const modules = [
  {
    title: "Vendor Management",
    description: "Manage suppliers and vendor information.",
    icon: Building2,
    path: "/vendors",
    color: "blue",
  },
  {
    title: "Request for Quotation",
    description: "Create and manage procurement requests.",
    icon: FileText,
    path: "/rfqs",
    color: "purple",
  },
  {
    title: "Quotations",
    description: "Review and compare supplier quotations.",
    icon: ClipboardList,
    path: "/quotations",
    color: "green",
  },
  {
    title: "Approvals",
    description: "Review pending procurement approvals.",
    icon: FileCheck,
    path: "/approvals",
    color: "orange",
  },
  {
    title: "Purchase Orders",
    description: "Track and manage purchase orders.",
    icon: ShoppingCart,
    path: "/purchase-orders",
    color: "blue",
  },
  {
    title: "Invoices",
    description: "Manage supplier invoices.",
    icon: FileCheck,
    path: "/invoices",
    color: "purple",
  },
  {
    title: "Reports",
    description: "View procurement reports and insights.",
    icon: BarChart3,
    path: "/reports",
    color: "green",
  },
  {
    title: "Activity Logs",
    description: "Monitor system activities.",
    icon: Activity,
    path: "/activity",
    color: "orange",
  },
];

export default function AdminDashboard() {
  const { user } = useAuth();

  return (
    <div className="vb-page">
      <section className="vb-welcome">
        <div>
          <div className="vb-eyebrow">
            <ShieldCheck size={15} />
            ADMINISTRATION
          </div>

          <h1>Admin Dashboard</h1>

          <p>
            Welcome back, {user?.name || "Administrator"}.
            Here's what's happening in your workspace.
          </p>
        </div>

        <div className="vb-welcome-actions">
          <Link to="/vendors?new=1" className="vb-primary-button">
            <Plus size={18} />
            Add Vendor
          </Link>
        </div>
      </section>

      <section className="vb-section">
        <div className="vb-section-heading">
          <div>
            <h2>Overview</h2>
            <p>Your system at a glance.</p>
          </div>
          <span className="vb-live-label">
            <span className="vb-status-dot" />
            System overview
          </span>
        </div>

        <div className="vb-stat-grid">
          {stats.map(({ label, value, description, icon: Icon, color }) => (
            <article className="vb-stat-card" key={label}>
              <div className={`vb-stat-icon ${color}`}>
                <Icon size={22} />
              </div>

              <div className="vb-stat-info">
                <span>{label}</span>
                <h3>{value}</h3>
                <p>{description}</p>
              </div>

              <ArrowUpRight className="vb-stat-arrow" size={18} />
            </article>
          ))}
        </div>
      </section>

      <section className="vb-section">
        <div className="vb-section-heading">
          <div>
            <h2>Procurement Workspace</h2>
            <p>Access and manage all your procurement operations.</p>
          </div>
        </div>

        <div className="vb-module-grid">
          {modules.map(({ title, description, icon: Icon, path, color }) => (
            <Link to={path} className="vb-module-card" key={title}>
              <div className={`vb-module-icon ${color}`}>
                <Icon size={23} />
              </div>

              <div className="vb-module-content">
                <h3>{title}</h3>
                <p>{description}</p>
              </div>

              <ArrowUpRight className="vb-module-arrow" size={19} />
            </Link>
          ))}
        </div>
      </section>

      <section className="vb-bottom-grid">
        <article className="vb-panel">
          <div className="vb-panel-heading">
            <div>
              <h2>Recent Activity</h2>
              <p>Latest workspace updates.</p>
            </div>
            <Activity size={21} />
          </div>

          <div className="vb-empty-state">
            <Activity size={32} />
            <h3>No recent activity</h3>
            <p>System activities will appear here when available.</p>
          </div>
        </article>

        <article className="vb-panel">
          <div className="vb-panel-heading">
            <div>
              <h2>Quick Actions</h2>
              <p>Common administration tasks.</p>
            </div>
            <Settings size={21} />
          </div>

          <div className="vb-quick-actions">
            <Link to="/vendors?new=1">
              <Plus size={18} />
              Register a new vendor
              <ArrowUpRight size={16} />
            </Link>

            <Link to="/vendors">
              <Building2 size={18} />
              View all vendors
              <ArrowUpRight size={16} />
            </Link>

            <Link to="/reports">
              <BarChart3 size={18} />
              Open reports
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
