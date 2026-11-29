
import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Search,
  Download,
  Eye,
  X,
  PlusCircle,
  Pencil,
  Trash2,
  CheckCircle,
  LogIn,
  Send,
  AlertCircle,
  Filter,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./ActivityLogs.css";

const API_URL = "/api";

const moduleNames = {
  RFQ: "RFQs",
  Quotation: "Quotations",
  Approval: "Approvals",
  PurchaseOrder: "Purchase Orders",
  Invoice: "Invoices",
  Vendor: "Vendor Management",
  User: "Authentication",
};

function actionLabel(action = "") {
  const labels = {
    PURCHASE_ORDER_CREATED: "Created",
    PURCHASE_ORDER_STATUS_UPDATED: "Updated",
    INVOICE_CREATED: "Created",
    INVOICE_PAYMENT_RECORDED: "Payment Recorded",
    RFQ_CREATED: "Created",
    RFQ_UPDATED: "Updated",
    RFQ_CLOSED: "Updated",
    QUOTATION_SUBMITTED: "Submitted",
    QUOTATION_SELECTED: "Selected",
    APPROVAL_CREATED: "Created",
    APPROVAL_APPROVED: "Approved",
    APPROVAL_REJECTED: "Rejected",
    VENDOR_CREATED: "Created",
    VENDOR_UPDATED: "Updated",
    USER_CREATED: "Created",
  };

  return labels[action] ||
    action.toLowerCase().replaceAll("_", " ").replace(/\b\w/g, c => c.toUpperCase());
}

function moduleLabel(entityType) {
  return moduleNames[entityType] || entityType || "Other";
}

function dateKey(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatTime(value) {
  if (!value) return "—";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function actionIcon(action) {
  switch (action) {
    case "Created":
      return <PlusCircle size={17} />;
    case "Updated":
      return <Pencil size={17} />;
    case "Deleted":
      return <Trash2 size={17} />;
    case "Approved":
      return <CheckCircle size={17} />;
    case "Submitted":
      return <Send size={17} />;
    case "Login":
      return <LogIn size={17} />;
    default:
      return <Activity size={17} />;
  }
}

function actionClass(action) {
  return `activity-action activity-action-${action.toLowerCase().replaceAll(" ", "-")}`;
}

function statusClass(status) {
  return `activity-status activity-status-${status.toLowerCase()}`;
}

function csvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function normalizeActivity(log) {
  const createdAt = log.createdAt;

  return {
    id: log._id,
    displayId: log._id ? `ACT-${log._id.slice(-8).toUpperCase()}` : "ACTIVITY",
    user: log.actor?.name || "Unknown User",
    email: log.actor?.email || "—",
    role: log.actor?.role || "—",
    rawAction: log.action || "",
    action: actionLabel(log.action),
    entityType: log.entityType || "",
    module: moduleLabel(log.entityType),
    description: log.description || "No description available.",
    reference: log.entityId || "—",
    date: dateKey(createdAt),
    time: formatTime(createdAt),
    createdAt,
    status: "Success",
    details: log.metadata
      ? JSON.stringify(log.metadata, null, 2)
      : "No additional details available.",
  };
}

export default function ActivityLogs() {
  const { user } = useAuth();

  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("All");
  const [moduleFilter, setModuleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [selectedActivity, setSelectedActivity] = useState(null);

  const canViewLogs = [
    "Admin",
    "Procurement Officer",
    "Manager/Approver",
    "Vendor",
  ].includes(user?.role);

  useEffect(() => {
    if (!canViewLogs) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    async function loadActivities() {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(`${API_URL}/activity-logs`, {
          method: "GET",
          credentials: "include",
          headers: {
            Accept: "application/json",
          },
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Unable to load activity logs.");
        }

        if (!cancelled) {
          const logs = Array.isArray(data.activityLogs)
            ? data.activityLogs
            : [];

          setActivities(logs.map(normalizeActivity));
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message || "Something went wrong while loading logs.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadActivities();

    return () => {
      cancelled = true;
    };
  }, [canViewLogs]);

  const actionOptions = useMemo(() => {
    return [...new Set(activities.map(item => item.rawAction).filter(Boolean))];
  }, [activities]);

  const moduleOptions = useMemo(() => {
    return [...new Set(activities.map(item => item.entityType).filter(Boolean))];
  }, [activities]);

  const visibleActivities = useMemo(() => {
    return activities.filter(item => {
      const searchValue = search.trim().toLowerCase();

      const matchesSearch = [
        item.displayId,
        item.user,
        item.email,
        item.role,
        item.rawAction,
        item.action,
        item.module,
        item.description,
        item.reference,
      ]
        .join(" ")
        .toLowerCase()
        .includes(searchValue);

      const matchesAction =
        actionFilter === "All" || item.rawAction === actionFilter;

      const matchesModule =
        moduleFilter === "All" || item.entityType === moduleFilter;

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      const matchesStartDate = !startDate || item.date >= startDate;
      const matchesEndDate = !endDate || item.date <= endDate;

      return (
        matchesSearch &&
        matchesAction &&
        matchesModule &&
        matchesStatus &&
        matchesStartDate &&
        matchesEndDate
      );
    });
  }, [
    activities,
    search,
    actionFilter,
    moduleFilter,
    statusFilter,
    startDate,
    endDate,
  ]);

  const stats = useMemo(() => ({
    total: visibleActivities.length,
    successful: visibleActivities.length,
    failed: 0,
    users: new Set(visibleActivities.map(item => item.email)).size,
  }), [visibleActivities]);

  function clearFilters() {
    setSearch("");
    setActionFilter("All");
    setModuleFilter("All");
    setStatusFilter("All");
    setStartDate("");
    setEndDate("");
  }

  function exportCSV() {
    const headings = [
      "Activity ID",
      "User",
      "Email",
      "Role",
      "Action",
      "Module",
      "Description",
      "Reference",
      "Date",
      "Time",
      "Status",
    ];

    const rows = visibleActivities.map(item => [
      item.displayId,
      item.user,
      item.email,
      item.role,
      item.action,
      item.module,
      item.description,
      item.reference,
      item.date,
      item.time,
      item.status,
    ]);

    const csv = [headings, ...rows]
      .map(row => row.map(csvCell).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "vendorbridge-activity-logs.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  if (!canViewLogs) {
    return (
      <div className="activity-page">
        <div className="activity-access-denied">
          <AlertCircle size={36} />
          <h2>Access Restricted</h2>
          <p>You do not have permission to view activity logs.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="activity-page">
      <header className="activity-heading">
        <div>
          <p className="activity-eyebrow">SYSTEM MONITORING</p>
          <h1>Activity Logs</h1>
          <p>Track user actions and monitor activity across VendorBridge.</p>
        </div>

        <button
          className="activity-export-button"
          onClick={exportCSV}
          disabled={visibleActivities.length === 0}
        >
          <Download size={18} />
          Export CSV
        </button>
      </header>

      {error && (
        <div className="activity-error">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      <section className="activity-stats">
        <article className="activity-stat-card">
          <span className="activity-stat-icon blue">
            <Activity size={21} />
          </span>
          <div>
            <p>Total Activities</p>
            <h2>{stats.total}</h2>
          </div>
        </article>

        <article className="activity-stat-card">
          <span className="activity-stat-icon green">
            <CheckCircle size={21} />
          </span>
          <div>
            <p>Recorded Activities</p>
            <h2>{stats.successful}</h2>
          </div>
        </article>

        <article className="activity-stat-card">
          <span className="activity-stat-icon red">
            <AlertCircle size={21} />
          </span>
          <div>
            <p>Failed Records</p>
            <h2>{stats.failed}</h2>
          </div>
        </article>

        <article className="activity-stat-card">
          <span className="activity-stat-icon purple">
            <LogIn size={21} />
          </span>
          <div>
            <p>Users</p>
            <h2>{stats.users}</h2>
          </div>
        </article>
      </section>

      <section className="activity-filter-panel">
        <div className="activity-filter-heading">
          <div>
            <Filter size={18} />
            <strong>Filter Activities</strong>
          </div>

          <button
            type="button"
            className="activity-clear-button"
            onClick={clearFilters}
          >
            Clear filters
          </button>
        </div>

        <div className="activity-filter-grid">
          <label className="activity-search-field">
            Search
            <span className="activity-search-box">
              <Search size={17} />
              <input
                value={search}
                onChange={event => setSearch(event.target.value)}
                placeholder="Search user, action or reference..."
              />
            </span>
          </label>

          <label>
            Action
            <select
              value={actionFilter}
              onChange={event => setActionFilter(event.target.value)}
            >
              <option value="All">All actions</option>
              {actionOptions.map(option => (
                <option key={option} value={option}>
                  {actionLabel(option)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Module
            <select
              value={moduleFilter}
              onChange={event => setModuleFilter(event.target.value)}
            >
              <option value="All">All modules</option>
              {moduleOptions.map(option => (
                <option key={option} value={option}>
                  {moduleLabel(option)}
                </option>
              ))}
            </select>
          </label>

          <label>
            Status
            <select
              value={statusFilter}
              onChange={event => setStatusFilter(event.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Success">Recorded</option>
            </select>
          </label>

          <label>
            From Date
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={event => setStartDate(event.target.value)}
            />
          </label>

          <label>
            To Date
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={event => setEndDate(event.target.value)}
            />
          </label>
        </div>
      </section>

      <section className="activity-list-panel">
        <div className="activity-list-heading">
          <div>
            <h2>Recent Activities</h2>
            <p>{visibleActivities.length} activity records found</p>
          </div>
        </div>

        {loading ? (
          <div className="activity-empty">
            <Activity size={32} />
            <h3>Loading activities...</h3>
            <p>Please wait while we fetch your activity records.</p>
          </div>
        ) : visibleActivities.length > 0 ? (
          <>
            <div className="activity-table-wrapper">
              <table className="activity-table">
                <thead>
                  <tr>
                    <th>Activity</th>
                    <th>User</th>
                    <th>Module</th>
                    <th>Date & Time</th>
                    <th>Status</th>
                    <th>Details</th>
                  </tr>
                </thead>

                <tbody>
                  {visibleActivities.map(item => (
                    <tr key={item.id}>
                      <td>
                        <span className={actionClass(item.action)}>
                          {actionIcon(item.action)}
                          {item.action}
                        </span>
                        <span className="activity-reference">
                          {item.displayId}
                        </span>
                      </td>

                      <td>
                        <strong className="activity-user-name">
                          {item.user}
                        </strong>
                        <span className="activity-user-email">
                          {item.email}
                        </span>
                      </td>

                      <td>{item.module}</td>

                      <td>
                        <strong>{formatDate(item.createdAt)}</strong>
                        <span className="activity-time">{item.time}</span>
                      </td>

                      <td>
                        <span className={statusClass(item.status)}>
                          {item.status}
                        </span>
                      </td>

                      <td>
                        <button
                          className="activity-view-button"
                          onClick={() => setSelectedActivity(item)}
                        >
                          <Eye size={17} />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="activity-mobile-list">
              {visibleActivities.map(item => (
                <article className="activity-mobile-card" key={item.id}>
                  <div className="activity-mobile-card-top">
                    <span className={actionClass(item.action)}>
                      {actionIcon(item.action)}
                      {item.action}
                    </span>
                    <span className={statusClass(item.status)}>
                      {item.status}
                    </span>
                  </div>

                  <h3>{item.description}</h3>

                  <p className="activity-mobile-user">
                    {item.user} · {item.module}
                  </p>

                  <div className="activity-mobile-meta">
                    <span>{item.displayId}</span>
                    <span>
                      {formatDate(item.createdAt)} · {item.time}
                    </span>
                  </div>

                  <button
                    className="activity-mobile-view"
                    onClick={() => setSelectedActivity(item)}
                  >
                    <Eye size={16} />
                    View details
                  </button>
                </article>
              ))}
            </div>
          </>
        ) : (
          <div className="activity-empty">
            <Activity size={32} />
            <h3>No activities found</h3>
            <p>
              {error
                ? "Check your backend connection and try again."
                : "No matching activity records were found."}
            </p>
            <button onClick={clearFilters}>Clear filters</button>
          </div>
        )}
      </section>

      {selectedActivity && (
        <div
          className="activity-modal-backdrop"
          onMouseDown={event => {
            if (event.target === event.currentTarget) {
              setSelectedActivity(null);
            }
          }}
        >
          <section className="activity-modal">
            <div className="activity-modal-heading">
              <div>
                <p className="activity-eyebrow">ACTIVITY DETAILS</p>
                <h2>{selectedActivity.displayId}</h2>
              </div>

              <button
                className="activity-close-button"
                onClick={() => setSelectedActivity(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="activity-modal-content">
              <div>
                <span>User</span>
                <strong>{selectedActivity.user}</strong>
              </div>
              <div>
                <span>Email</span>
                <strong>{selectedActivity.email}</strong>
              </div>
              <div>
                <span>Role</span>
                <strong>{selectedActivity.role}</strong>
              </div>
              <div>
                <span>Action</span>
                <strong>{selectedActivity.action}</strong>
              </div>
              <div>
                <span>Module</span>
                <strong>{selectedActivity.module}</strong>
              </div>
              <div>
                <span>Reference ID</span>
                <strong>{selectedActivity.reference}</strong>
              </div>
              <div>
                <span>Date and time</span>
                <strong>
                  {formatDate(selectedActivity.createdAt)} · {selectedActivity.time}
                </strong>
              </div>
              <div>
                <span>Status</span>
                <strong>
                  <span className={statusClass(selectedActivity.status)}>
                    {selectedActivity.status}
                  </span>
                </strong>
              </div>
            </div>

            <div className="activity-description-box">
              <strong>Activity description</strong>
              <p>{selectedActivity.description}</p>
              <strong>Additional details</strong>
              <pre>{selectedActivity.details}</pre>
            </div>

            <div className="activity-modal-actions">
              <button
                className="activity-close-modal-button"
                onClick={() => setSelectedActivity(null)}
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
