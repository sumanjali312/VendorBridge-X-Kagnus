
import {
  Building2,
  Users,
  ClipboardCheck,
  Clock,
  Plus,
  ArrowRight,
  FileText,
  ShoppingCart,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function Dashboard() {
  const { user } = useAuth();

  const stats = [
    {
      title: "Total Vendors",
      value: "0",
      icon: Building2,
      description: "Registered vendors",
      color: "blue",
    },
    {
      title: "Active Vendors",
      value: "0",
      icon: Users,
      description: "Currently active",
      color: "green",
    },
    {
      title: "Pending Approvals",
      value: "0",
      icon: Clock,
      description: "Awaiting review",
      color: "orange",
    },
    {
      title: "Completed Requests",
      value: "0",
      icon: ClipboardCheck,
      description: "Successfully completed",
      color: "purple",
    },
  ];

  const shortcuts = [
    {
      title: "Manage Vendors",
      description: "View and manage suppliers.",
      path: "/vendors",
      icon: Building2,
    },
    {
      title: "RFQs",
      description: "Manage quotation requests.",
      path: "/rfqs",
      icon: FileText,
    },
    {
      title: "Purchase Orders",
      description: "Track procurement orders.",
      path: "/purchase-orders",
      icon: ShoppingCart,
    },
  ];

  return (
    <div className="vb-page">
      <section className="vb-welcome">
        <div>
          <div className="vb-eyebrow">WORKSPACE OVERVIEW</div>
          <h1>Welcome, {user?.name || "User"}!</h1>
          <p>
            Here's an overview of your VendorBridge procurement workspace.
          </p>
        </div>

        <Link to="/vendors?new=1" className="vb-primary-button">
          <Plus size={18} />
          Add Vendor
        </Link>
      </section>

      <section className="vb-section">
        <div className="vb-section-heading">
          <div>
            <h2>Business Overview</h2>
            <p>Monitor your procurement activities.</p>
          </div>
        </div>

        <div className="vb-stat-grid">
          {stats.map(({ title, value, icon: Icon, description, color }) => (
            <article className="vb-stat-card" key={title}>
              <div className={`vb-stat-icon ${color}`}>
                <Icon size={22} />
              </div>

              <div className="vb-stat-info">
                <span>{title}</span>
                <h3>{value}</h3>
                <p>{description}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="vb-section">
        <div className="vb-section-heading">
          <div>
            <h2>Quick Access</h2>
            <p>Continue working on your procurement tasks.</p>
          </div>
        </div>

        <div className="vb-module-grid">
          {shortcuts.map(({ title, description, path, icon: Icon }) => (
            <Link to={path} className="vb-module-card" key={title}>
              <div className="vb-module-icon blue">
                <Icon size={23} />
              </div>

              <div className="vb-module-content">
                <h3>{title}</h3>
                <p>{description}</p>
              </div>

              <ArrowRight className="vb-module-arrow" size={19} />
            </Link>
          ))}
        </div>
      </section>

      <section className="vb-panel">
        <div className="vb-panel-heading">
          <div>
            <h2>Vendor Management</h2>
            <p>Manage your supplier information.</p>
          </div>

          <Link to="/vendors" className="vb-text-link">
            View vendors <ArrowRight size={16} />
          </Link>
        </div>

        <div className="vb-empty-state">
          <Building2 size={36} />
          <h3>Welcome to VendorBridge</h3>
          <p>
            Your vendor information will appear here when you add your first
            vendor.
          </p>
          <Link to="/vendors?new=1" className="vb-primary-button">
            <Plus size={17} />
            Add your first vendor
          </Link>
        </div>
      </section>
    </div>
  );
}
