
import {
  LayoutDashboard,
  Building2,
  FileText,
  ClipboardList,
  ShoppingCart,
  FileCheck,
  BarChart3,
  Activity,
  LogOut,
  ShieldCheck,
  Menu,
  X,
  Users,
  Settings,
} from "lucide-react";

import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import "../styles/app-dashboard.css";

const navigation = [
  { label: "Dashboard", path: "/dashboard", icon: LayoutDashboard },
  { label: "Vendors", path: "/vendors", icon: Building2 },
  { label: "RFQs", path: "/rfqs", icon: FileText },
  { label: "Quotations", path: "/quotations", icon: ClipboardList },
  { label: "Approvals", path: "/approvals", icon: FileCheck },
  { label: "Purchase Orders", path: "/purchase-orders", icon: ShoppingCart },
  { label: "Invoices", path: "/invoices", icon: FileCheck },
  { label: "Reports", path: "/reports", icon: BarChart3 },
  { label: "Activity Logs", path: "/activity", icon: Activity },
];

export default function DashboardLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user?.role === "Admin";
  const dashboardPath = isAdmin ? "/admin/dashboard" : "/dashboard";

  async function handleLogout() {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  }

  function closeSidebar() {
    setSidebarOpen(false);
  }

  return (
    <div className="vb-shell">
      {sidebarOpen && (
        <button
          className="vb-sidebar-overlay"
          aria-label="Close navigation"
          onClick={closeSidebar}
        />
      )}

      <aside className={`vb-sidebar ${sidebarOpen ? "vb-sidebar-open" : ""}`}>
        <NavLink
          to={dashboardPath}
          className="vb-brand"
          onClick={closeSidebar}
        >
          <span className="vb-brand-icon">V</span>
          <span>
            <strong>VendorBridge</strong>
            <small>PROCUREMENT ERP</small>
          </span>
        </NavLink>

        <div className="vb-sidebar-section">WORKSPACE</div>

        {isAdmin && (
          <NavLink
            to="/admin/dashboard"
            onClick={closeSidebar}
            className={({ isActive }) =>
              `vb-nav-link ${isActive ? "active" : ""}`
            }
          >
            <ShieldCheck size={19} />
            <span>Admin Dashboard</span>
          </NavLink>
        )}

        <nav className="vb-navigation">
          {navigation.map(({ label, path, icon: Icon }) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/dashboard"}
              onClick={closeSidebar}
              className={({ isActive }) =>
                `vb-nav-link ${isActive ? "active" : ""}`
              }
            >
              <Icon size={19} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        {isAdmin && (
          <>
            <div className="vb-sidebar-section vb-admin-section">
              
            </div>

            <NavLink
              to="/admin/users"
              onClick={closeSidebar}
              className={({ isActive }) =>
                `vb-nav-link ${isActive ? "active" : ""}`
              }
            >
              <Users size={19} />
              <span>User Management</span>
            </NavLink>

            <NavLink
              to="/admin/settings"
              onClick={closeSidebar}
              className={({ isActive }) =>
                `vb-nav-link ${isActive ? "active" : ""}`
              }
            >
              <Settings size={19} />
              <span>Settings</span>
            </NavLink>
          </>
        )}

        <div className="vb-sidebar-bottom">
          <div className="vb-user-profile">
            <div className="vb-user-avatar">
              {(user?.name || user?.email || "U")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="vb-user-details">
              <strong>{user?.name || "User"}</strong>
              <span>{user?.role || "Member"}</span>
            </div>
          </div>

          <button className="vb-logout" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Sign out</span>
          </button>
        </div>
      </aside>

      <div className="vb-main">
        <header className="vb-topbar">
          <button
            className="vb-mobile-menu"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            aria-label="Toggle navigation"
          >
            {sidebarOpen ? <X size={22} /> : <Menu size={22} />}
          </button>

          <div className="vb-breadcrumb">
            <span>VendorBridge</span>
            <span>/</span>
            <strong>{isAdmin ? "Administration" : "Workspace"}</strong>
          </div>

          <div className="vb-topbar-user">
            <span className="vb-status-dot" />
            <span>{user?.name || user?.email}</span>
            <span className="vb-role-badge">{user?.role}</span>
          </div>
        </header>

        <main className="vb-content">
          <Outlet />
        </main>

        <footer className="vb-footer">
          VendorBridge Procurement Management System
          <span>© 2026 VendorBridge</span>
        </footer>
      </div>
    </div>
  );
}
