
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

import { useState, useEffect } from "react";
import {
  NavLink,
  Outlet,
  useNavigate,
  useLocation
} from "react-router-dom";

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
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isAdmin = user?.role === "Admin";
  const isVendor = user?.role === "Vendor";

  const dashboardPath = isAdmin
    ? "/admin/dashboard"
    : "/dashboard";

  // Vendor accounts only see their own workspace.
  const visibleNavigation = isVendor
    ? navigation.filter(item =>
        ["Dashboard", "RFQs", "Quotations"].includes(item.label)
      )
    : navigation;

  // Redirect vendors away from Vendor Management.
  useEffect(() => {
    if (
      isVendor &&
      location.pathname.startsWith("/vendors")
    ) {
      navigate("/rfqs", { replace: true });
    }
  }, [isVendor, location.pathname, navigate]);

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

        <div className="vb-sidebar-section">
          WORKSPACE
        </div>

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

          {visibleNavigation.map(({ label, path, icon: Icon }) => (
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
              <span>{isVendor && label === "RFQs" ? "My RFQs" : label}</span>
            </NavLink>
          ))}

        </nav>

        {isAdmin && (
          <>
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

          <button
            className="vb-logout"
            onClick={handleLogout}
          >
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
            <strong>
              {isAdmin
                ? "Administration"
                : isVendor
                ? "Vendor Workspace"
                : "Workspace"}
            </strong>
          </div>

          <div className="vb-topbar-user">
            <span className="vb-status-dot" />
            <span>{user?.name || user?.email}</span>
            <span className="vb-role-badge">
              {user?.role}
            </span>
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
