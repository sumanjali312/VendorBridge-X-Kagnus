
import { useEffect, useState } from "react";
import {
  Building2,
  Users,
  ClipboardCheck,
  Clock,
  Plus,
  ArrowRight,
  FileText,
  ShoppingCart,
  Send,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function fetchDashboardData(endpoint) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
    headers: { Accept: "application/json" },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || `Unable to load ${endpoint}`);
  }

  return data;
}

export default function Dashboard() {
  const { user } = useAuth();

  const isVendor = user?.role === "Vendor";

  const [stats, setStats] = useState({
    totalVendors: 0,
    activeVendors: 0,
    pendingVendors: 0,
    inactiveVendors: 0,
    publishedRFQs: 0,
    closedRFQs: 0,
    awardedRFQs: 0,
  });

  const [loadingStats, setLoadingStats] = useState(true);
  const [dashboardError, setDashboardError] = useState("");

  useEffect(() => {
    if (!user || isVendor) {
      setLoadingStats(false);
      return;
    }

    let cancelled = false;

    async function loadDashboard() {
      setLoadingStats(true);
      setDashboardError("");

      try {
        const [vendorData, rfqData] = await Promise.all([
          fetchDashboardData("/vendors"),
          fetchDashboardData("/rfqs"),
        ]);

        const vendors = Array.isArray(vendorData.vendors)
          ? vendorData.vendors
          : [];

        const rfqs = Array.isArray(rfqData.rfqs)
          ? rfqData.rfqs
          : [];

        const nextStats = {
          totalVendors: vendors.length,
          activeVendors: vendors.filter(
            (vendor) => vendor.status === "Active"
          ).length,
          pendingVendors: vendors.filter(
            (vendor) => vendor.status === "Pending"
          ).length,
          inactiveVendors: vendors.filter(
            (vendor) => vendor.status === "Inactive"
          ).length,
          publishedRFQs: rfqs.filter(
            (rfq) => rfq.status === "Published"
          ).length,
          closedRFQs: rfqs.filter(
            (rfq) => rfq.status === "Closed"
          ).length,
          awardedRFQs: rfqs.filter(
            (rfq) => rfq.status === "Awarded"
          ).length,
        };

        if (!cancelled) {
          setStats(nextStats);
        }
      } catch (error) {
        if (!cancelled) {
          setDashboardError(
            error.message || "Unable to load dashboard statistics."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingStats(false);
        }
      }
    }

    loadDashboard();

    return () => {
      cancelled = true;
    };
  }, [user, isVendor]);

  // Vendor dashboard
  if (isVendor) {
    const vendorShortcuts = [
      {
        title: "My RFQs",
        description: "View quotation requests assigned to you.",
        path: "/rfqs",
        icon: FileText,
      },
      {
        title: "My Quotations",
        description: "Submit and track your quotations.",
        path: "/quotations",
        icon: Send,
      },
    ];

    return (
      <div className="vb-page">
        <section className="vb-welcome">
          <div>
            <div className="vb-eyebrow">VENDOR WORKSPACE</div>
            <h1>Welcome, {user?.name || "Vendor"}!</h1>
            <p>
              Manage your assigned RFQs and quotations from your
              VendorBridge workspace.
            </p>
          </div>
        </section>

        <section className="vb-section">
          <div className="vb-section-heading">
            <div>
              <h2>My Procurement Activities</h2>
              <p>Access your quotation requests and submissions.</p>
            </div>
          </div>

          <div className="vb-module-grid">
            {vendorShortcuts.map(
              ({ title, description, path, icon: Icon }) => (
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
              )
            )}
          </div>
        </section>

        <section className="vb-panel">
          <div className="vb-panel-heading">
            <div>
              <h2>Vendor Account</h2>
              <p>Your VendorBridge account information.</p>
            </div>
          </div>

          <div className="vb-empty-state">
            <Building2 size={36} />
            <h3>Welcome to your Vendor Workspace</h3>
            <p>
              RFQs assigned to your vendor account will appear in
              My RFQs. You can submit and track quotations there.
            </p>
            <Link to="/rfqs" className="vb-primary-button">
              <FileText size={17} />
              View My RFQs
            </Link>
          </div>
        </section>
      </div>
    );
  }

  // Procurement Officer / Admin / Manager dashboard
  const statCards = [
    {
      title: "Total Vendors",
      value: stats.totalVendors,
      icon: Building2,
      description: "All registered vendors",
      color: "blue",
    },
    {
      title: "Active Vendors",
      value: stats.activeVendors,
      icon: Users,
      description: "Currently active",
      color: "green",
    },
    {
      title: "Pending Vendors",
      value: stats.pendingVendors,
      icon: Clock,
      description: "Awaiting approval",
      color: "orange",
    },
    {
      title: "Inactive Vendors",
      value: stats.inactiveVendors,
      icon: ClipboardCheck,
      description: "Currently inactive",
      color: "purple",
    },
    {
      title: "Published RFQs",
      value: stats.publishedRFQs,
      icon: FileText,
      description: "Open quotation requests",
      color: "blue",
    },
    {
      title: "Closed RFQs",
      value: stats.closedRFQs,
      icon: Clock,
      description: "RFQs closed",
      color: "orange",
    },
    {
      title: "Awarded RFQs",
      value: stats.awardedRFQs,
      icon: ClipboardCheck,
      description: "Quotation selected",
      color: "green",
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
            <p>Monitor your vendor and procurement activities.</p>
          </div>
        </div>

        {dashboardError && (
          <div className="vb-error-message" role="alert">
            <AlertCircle size={18} />
            <span>{dashboardError}</span>
          </div>
        )}

        <div className="vb-stat-grid">
          {statCards.map(
            ({ title, value, icon: Icon, description, color }) => (
              <article className="vb-stat-card" key={title}>
                <div className={`vb-stat-icon ${color}`}>
                  <Icon size={22} />
                </div>

                <div className="vb-stat-info">
                  <span>{title}</span>
                  <h3>
                    {loadingStats ? "..." : value}
                  </h3>
                  <p>{description}</p>
                </div>
              </article>
            )
          )}
        </div>

        <div style={{ marginTop: 16 }}>
          <button
            type="button"
            className="vb-text-link"
            onClick={() => window.location.reload()}
          >
            <RefreshCw size={15} />
            Refresh dashboard
          </button>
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
          <h3>Manage your vendors</h3>
          <p>
            View vendor details, check approval status and manage
            your supplier records.
          </p>
          <Link to="/vendors" className="vb-primary-button">
            <Building2 size={17} />
            Open Vendor Management
          </Link>
        </div>
      </section>
    </div>
  );
}
