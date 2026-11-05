import { useMemo, useState } from "react";
import {
  Users,
  Search,
  UserPlus,
  Eye,
  Pencil,
  X,
  ShieldCheck,
  UserCheck,
  UserX,
  MoreVertical,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./UserManagement.css";

const roles = [
  "Admin",
  "Procurement Officer",
  "Manager/Approver",
  "Vendor",
];

const initialUsers = [
  {
    id: "USR-001",
    name: "Admin User",
    email: "admin@example.com",
    phone: "9876543210",
    country: "India",
    role: "Admin",
    disabled: false,
    createdAt: "2026-10-20",
  },
  {
    id: "USR-002",
    name: "Rahul Sharma",
    email: "rahul@example.com",
    phone: "9876543211",
    country: "India",
    role: "Procurement Officer",
    disabled: false,
    createdAt: "2026-10-22",
  },
  {
    id: "USR-003",
    name: "Priya Kumar",
    email: "priya@example.com",
    phone: "9876543212",
    country: "India",
    role: "Manager/Approver",
    disabled: false,
    createdAt: "2026-10-23",
  },
  {
    id: "USR-004",
    name: "Vendor User",
    email: "vendor@example.com",
    phone: "9876543213",
    country: "India",
    role: "Vendor",
    disabled: false,
    createdAt: "2026-10-25",
  },
  {
    id: "USR-005",
    name: "Anil Kumar",
    email: "anil@example.com",
    phone: "9876543214",
    country: "India",
    role: "Vendor",
    disabled: true,
    createdAt: "2026-10-28",
  },
];

function formatDate(value) {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function initials(name = "") {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function roleClass(role) {
  return `user-role user-role-${role
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")}`;
}

export default function UserManagement() {
  const { user } = useAuth();

  const [users, setUsers] = useState(initialUsers);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedUser, setSelectedUser] = useState(null);
  const [editingUser, setEditingUser] = useState(null);
  const [newRole, setNewRole] = useState("");
  const [message, setMessage] = useState("");

  const isAdmin = user?.role === "Admin";

  const currentEmail = user?.email?.toLowerCase();

  const visibleUsers = useMemo(() => {
    return users.filter((item) => {
      const query = search.trim().toLowerCase();

      const matchesSearch =
        item.name.toLowerCase().includes(query) ||
        item.email.toLowerCase().includes(query) ||
        item.id.toLowerCase().includes(query);

      const matchesRole =
        roleFilter === "All" || item.role === roleFilter;

      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && !item.disabled) ||
        (statusFilter === "Disabled" && item.disabled);

      return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, search, roleFilter, statusFilter]);

  const stats = useMemo(() => ({
    total: users.length,
    admins: users.filter((item) => item.role === "Admin").length,
    procurement: users.filter(
      (item) => item.role === "Procurement Officer"
    ).length,
    managers: users.filter(
      (item) => item.role === "Manager/Approver"
    ).length,
    vendors: users.filter((item) => item.role === "Vendor").length,
    disabled: users.filter((item) => item.disabled).length,
  }), [users]);

  function openEdit(userRecord) {
    setMessage("");
    setEditingUser(userRecord);
    setNewRole(userRecord.role);
  }

  function saveRole() {
    if (!editingUser || !roles.includes(newRole)) return;

    if (editingUser.email.toLowerCase() === currentEmail) {
      setMessage("You cannot change your own account role.");
      return;
    }

    setUsers((previous) =>
      previous.map((item) =>
        item.id === editingUser.id
          ? { ...item, role: newRole }
          : item
      )
    );

    setEditingUser(null);
    setMessage("User role updated in this demo.");
  }

  function toggleAccount(userRecord) {
    if (userRecord.email.toLowerCase() === currentEmail) {
      setMessage("You cannot disable your own account.");
      return;
    }

    const action = userRecord.disabled ? "activate" : "deactivate";

    if (!window.confirm(`Are you sure you want to ${action} this account?`)) {
      return;
    }

    setUsers((previous) =>
      previous.map((item) =>
        item.id === userRecord.id
          ? { ...item, disabled: !item.disabled }
          : item
      )
    );

    setSelectedUser(null);
    setMessage(`Account ${action}d in this demo.`);
  }

  if (!isAdmin) {
    return (
      <div className="user-management-page">
        <div className="user-access-denied">
          <ShieldCheck size={38} />
          <h2>Access Restricted</h2>
          <p>Only an Admin can manage user accounts and roles.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="user-management-page">
      <header className="user-management-heading">
        <div>
          <p className="user-management-eyebrow">ADMINISTRATION</p>
          <h1>User Management</h1>
          <p>Manage registered users, account access and system roles.</p>
        </div>

        <div className="user-management-heading-icon">
          <Users size={22} />
          <span>{stats.total} Users</span>
        </div>
      </header>

      {message && (
        <div className="user-management-message">
          <span>{message}</span>
          <button onClick={() => setMessage("")} aria-label="Dismiss message">
            <X size={16} />
          </button>
        </div>
      )}

      <section className="user-management-stats">
        <article className="user-stat-card">
          <span className="user-stat-icon blue"><Users size={20} /></span>
          <div>
            <p>Total Users</p>
            <h2>{stats.total}</h2>
          </div>
        </article>

        <article className="user-stat-card">
          <span className="user-stat-icon purple"><ShieldCheck size={20} /></span>
          <div>
            <p>Admins</p>
            <h2>{stats.admins}</h2>
          </div>
        </article>

        <article className="user-stat-card">
          <span className="user-stat-icon orange"><UserCheck size={20} /></span>
          <div>
            <p>Procurement Officers</p>
            <h2>{stats.procurement}</h2>
          </div>
        </article>

        <article className="user-stat-card">
          <span className="user-stat-icon green"><Users size={20} /></span>
          <div>
            <p>Managers / Vendors</p>
            <h2>{stats.managers + stats.vendors}</h2>
          </div>
        </article>
      </section>

      <section className="user-management-panel">
        <div className="user-management-toolbar">
          <div>
            <h2>Registered Users</h2>
            <p>Search and manage user accounts.</p>
          </div>
          <span className="user-disabled-count">
            <UserX size={15} />
            {stats.disabled} Disabled
          </span>
        </div>

        <div className="user-management-filters">
          <label className="user-management-search">
            <Search size={18} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search name, email or user ID..."
            />
          </label>

          <select
            value={roleFilter}
            onChange={(event) => setRoleFilter(event.target.value)}
            aria-label="Filter by role"
          >
            <option value="All">All roles</option>
            {roles.map((role) => (
              <option value={role} key={role}>{role}</option>
            ))}
          </select>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter by account status"
          >
            <option value="All">All account statuses</option>
            <option value="Active">Active</option>
            <option value="Disabled">Disabled</option>
          </select>
        </div>

        <div className="user-management-table-wrapper">
          <table className="user-management-table">
            <thead>
              <tr>
                <th>User</th>
                <th>User ID</th>
                <th>Role</th>
                <th>Joined</th>
                <th>Account Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {visibleUsers.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="user-table-profile">
                      <span className="user-avatar">{initials(item.name)}</span>
                      <span>
                        <strong>{item.name}</strong>
                        <small>{item.email}</small>
                      </span>
                    </div>
                  </td>

                  <td>{item.id}</td>

                  <td>
                    <span className={roleClass(item.role)}>{item.role}</span>
                  </td>

                  <td>{formatDate(item.createdAt)}</td>

                  <td>
                    <span className={
                      item.disabled
                        ? "user-account-status disabled"
                        : "user-account-status active"
                    }>
                      <span />
                      {item.disabled ? "Disabled" : "Active"}
                    </span>
                  </td>

                  <td>
                    <div className="user-table-actions">
                      <button
                        className="user-action-button view"
                        onClick={() => setSelectedUser(item)}
                        title="View user"
                      >
                        <Eye size={16} />
                      </button>

                      <button
                        className="user-action-button edit"
                        onClick={() => openEdit(item)}
                        title="Change role"
                        disabled={item.email.toLowerCase() === currentEmail}
                      >
                        <Pencil size={16} />
                      </button>

                      <button
                        className="user-action-button more"
                        onClick={() => setSelectedUser(item)}
                        title="More options"
                      >
                        <MoreVertical size={17} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {visibleUsers.length === 0 && (
                <tr>
                  <td colSpan="6" className="user-management-empty">
                    No users found. Try changing your search or filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="user-management-mobile-list">
          {visibleUsers.map((item) => (
            <article className="user-mobile-card" key={item.id}>
              <div className="user-mobile-top">
                <div className="user-table-profile">
                  <span className="user-avatar">{initials(item.name)}</span>
                  <span>
                    <strong>{item.name}</strong>
                    <small>{item.email}</small>
                  </span>
                </div>

                <span className={
                  item.disabled
                    ? "user-account-status disabled"
                    : "user-account-status active"
                }>
                  <span />
                  {item.disabled ? "Disabled" : "Active"}
                </span>
              </div>

              <div className="user-mobile-details">
                <span>User ID: {item.id}</span>
                <span>Joined: {formatDate(item.createdAt)}</span>
              </div>

              <div className="user-mobile-bottom">
                <span className={roleClass(item.role)}>{item.role}</span>
                <div className="user-table-actions">
                  <button
                    className="user-action-button view"
                    onClick={() => setSelectedUser(item)}
                    aria-label="View user"
                  >
                    <Eye size={16} />
                  </button>
                  <button
                    className="user-action-button edit"
                    onClick={() => openEdit(item)}
                    aria-label="Change role"
                    disabled={item.email.toLowerCase() === currentEmail}
                  >
                    <Pencil size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        <div className="user-management-footer">
          Showing {visibleUsers.length} of {users.length} users
        </div>
      </section>

      {editingUser && (
        <div
          className="user-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setEditingUser(null);
            }
          }}
        >
          <section className="user-modal">
            <div className="user-modal-heading">
              <div>
                <p className="user-management-eyebrow">USER PERMISSIONS</p>
                <h2>Change User Role</h2>
              </div>
              <button
                className="user-modal-close"
                onClick={() => setEditingUser(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="user-modal-user">
              <span className="user-avatar">{initials(editingUser.name)}</span>
              <span>
                <strong>{editingUser.name}</strong>
                <small>{editingUser.email}</small>
              </span>
            </div>

            <label className="user-modal-label">
              Select Role
              <select
                value={newRole}
                onChange={(event) => setNewRole(event.target.value)}
              >
                {roles.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </select>
            </label>

            <p className="user-modal-warning">
              Changing a role changes the permissions assigned to this user.
              Only assign Admin access to trusted accounts.
            </p>

            <div className="user-modal-actions">
              <button
                className="user-cancel-button"
                onClick={() => setEditingUser(null)}
              >
                Cancel
              </button>
              <button
                className="user-save-button"
                onClick={saveRole}
                disabled={newRole === editingUser.role}
              >
                Save Role
              </button>
            </div>
          </section>
        </div>
      )}

      {selectedUser && (
        <div
          className="user-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedUser(null);
            }
          }}
        >
          <section className="user-modal">
            <div className="user-modal-heading">
              <div>
                <p className="user-management-eyebrow">ACCOUNT INFORMATION</p>
                <h2>User Details</h2>
              </div>
              <button
                className="user-modal-close"
                onClick={() => setSelectedUser(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="user-detail-profile">
              <span className="user-avatar large">
                {initials(selectedUser.name)}
              </span>
              <h3>{selectedUser.name}</h3>
              <p>{selectedUser.email}</p>
              <span className={roleClass(selectedUser.role)}>
                {selectedUser.role}
              </span>
            </div>

            <div className="user-detail-grid">
              <div>
                <span>User ID</span>
                <strong>{selectedUser.id}</strong>
              </div>
              <div>
                <span>Phone</span>
                <strong>{selectedUser.phone || "—"}</strong>
              </div>
              <div>
                <span>Country</span>
                <strong>{selectedUser.country || "—"}</strong>
              </div>
              <div>
                <span>Joined</span>
                <strong>{formatDate(selectedUser.createdAt)}</strong>
              </div>
              <div>
                <span>Account Status</span>
                <strong>{selectedUser.disabled ? "Disabled" : "Active"}</strong>
              </div>
            </div>

            <div className="user-modal-actions">
              {selectedUser.email.toLowerCase() !== currentEmail && (
                <button
                  className={
                    selectedUser.disabled
                      ? "user-save-button"
                      : "user-deactivate-button"
                  }
                  onClick={() => toggleAccount(selectedUser)}
                >
                  {selectedUser.disabled ? "Activate Account" : "Deactivate Account"}
                </button>
              )}

              <button
                className="user-cancel-button"
                onClick={() => setSelectedUser(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}