
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from "react-router-dom";

import { AuthProvider, useAuth } from "./context/AuthContext.jsx";

import DashboardLayout from "./components/DashboardLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";

import Dashboard from "./pages/Dashboard.jsx";
import AdminDashboard from "./pages/AdminDashboard.jsx";
import ForgotPassword from "./pages/ForgotPassword.jsx";
import Login from "./pages/Login.jsx";
import NotFound from "./pages/NotFound.jsx";
import Register from "./pages/Register.jsx";
import Vendors from "./pages/Vendors.jsx";

import Profile from "./pages/Profile.jsx";

import "./App.css";
import Quotations from "./pages/Quotations.jsx";
import RFQs from "./pages/RFQs.jsx";
import Approvals from "./pages/Approvals.jsx";
import PurchaseOrders from "./pages/PurchaseOrders.jsx";
import Invoices from "./pages/Invoices.jsx";
import Reports from "./pages/Reports.jsx";
import ActivityLogs from "./pages/ActivityLogs.jsx";
import UserManagement from "./pages/UserManagement.jsx";
import AdminSettings from "./pages/AdminSettings.jsx";

function getDashboardPath(user) {
  return user?.role === "Admin"
    ? "/admin/dashboard"
    : "/dashboard";
}

function RootRedirect() {
  const { user, loading } = useAuth();

  if (loading) return null;

  return (
    <Navigate
      to={user ? getDashboardPath(user) : "/login"}
      replace
    />
  );
}

function PublicOnly({ children }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (user) {
    return (
      <Navigate
        to={getDashboardPath(user)}
        replace
      />
    );
  }

  return children;
}

function AdminOnly({ children }) {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (!user || user.role !== "Admin") {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />

      {/* Public pages */}
      <Route
        path="/login"
        element={
          <PublicOnly>
            <Login />
          </PublicOnly>
        }
      />

      <Route
        path="/register"
        element={
          <PublicOnly>
            <Register />
          </PublicOnly>
        }
      />

      <Route
        path="/forgot-password"
        element={<ForgotPassword />}
      />

      {/* Protected application */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          <Route path="/dashboard" element={<Dashboard />} />

          {/* Admin dashboard */}
          <Route
            path="/admin/dashboard"
            element={
              <AdminOnly>
                <AdminDashboard />
              </AdminOnly>
            }
          />

          {/* User profile */}
          <Route path="/profile" element={<Profile />} />

          {/* Vendor management */}
          <Route path="/vendors" element={<Vendors />} />
          <Route path="/vendors/:vendorId" element={<Vendors />} />
          

          {/* Procurement pages */}
          <Route
            path="/rfqs"
            element={<RFQs/>}
          />

          <Route
            path="/quotations"
            element={<Quotations/>}
          />

          <Route
            path="/approvals" element={<Approvals/>}
            
          />

          <Route
            path="/purchase-orders"  element={<PurchaseOrders />}
            
          />

          <Route
            path="/invoices" element={<Invoices />}
        
          />

          <Route
            path="/reports" element={<Reports/>}
            
          />

          <Route
            path="/activity" element={<ActivityLogs/>}
          
          />

          {/* Admin-only modules */}
          <Route
            path="/admin/users"
            element={
              <AdminOnly>
                <UserManagement/>
        
              </AdminOnly>
            }
          />

          <Route
            path="/admin/settings"
            element={
              <AdminOnly>
                <AdminSettings/>
        
              </AdminOnly>
            }
          />
        </Route>
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
