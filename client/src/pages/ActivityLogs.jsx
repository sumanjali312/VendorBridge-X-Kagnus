import { useMemo, useState } from "react";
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

const initialActivities = [
  {
    id: "ACT-001",
    user: "Admin User",
    email: "admin@example.com",
    action: "Created",
    module: "Vendor Management",
    description: "Created a new vendor Modern Office Solutions.",
    reference: "VEN-2026-001",
    date: "2026-11-05",
    time: "09:15 AM",
    status: "Success",
    details: "A new vendor record was created successfully.",
  },
  {
    id: "ACT-002",
    user: "Rahul Sharma",
    email: "rahul@example.com",
    action: "Updated",
    module: "Purchase Orders",
    description: "Updated purchase order delivery information.",
    reference: "PO-2026-001",
    date: "2026-11-05",
    time: "09:35 AM",
    status: "Success",
    details: "The expected delivery date was changed.",
  },
  {
    id: "ACT-003",
    user: "Priya Kumar",
    email: "priya@example.com",
    action: "Approved",
    module: "Approvals",
    description: "Approved the laptop procurement request.",
    reference: "APR-2026-002",
    date: "2026-11-04",
    time: "11:20 AM",
    status: "Success",
    details: "The procurement request was approved by the manager.",
  },
  {
    id: "ACT-004",
    user: "Vendor User",
    email: "vendor@example.com",
    action: "Submitted",
    module: "Quotations",
    description: "Submitted a quotation for office furniture.",
    reference: "QUO-2026-001",
    date: "2026-11-04",
    time: "12:10 PM",
    status: "Success",
    details: "The vendor submitted pricing and delivery information.",
  },
  {
    id: "ACT-005",
    user: "Admin User",
    email: "admin@example.com",
    action: "Deleted",
    module: "Vendor Management",
    description: "Deleted an inactive vendor record.",
    reference: "VEN-2026-004",
    date: "2026-11-03",
    time: "02:45 PM",
    status: "Success",
    details: "The inactive vendor record was removed.",
  },
  {
    id: "ACT-006",
    user: "Anil Kumar",
    email: "anil@example.com",
    action: "Login",
    module: "Authentication",
    description: "User signed in to VendorBridge.",
    reference: "SESSION-006",
    date: "2026-11-03",
    time: "08:50 AM",
    status: "Success",
    details: "A new authenticated session was created.",
  },
  {
    id: "ACT-007",
    user: "Vendor User",
    email: "vendor@example.com",
    action: "Submitted",
    module: "Invoices",
    description: "Submitted a vendor invoice.",
    reference: "INV-2026-001",
    date: "2026-11-02",
    time: "03:30 PM",
    status: "Success",
    details: "The invoice was submitted for processing.",
  },
  {
    id: "ACT-008",
    user: "Sneha Reddy",
    email: "sneha@example.com",
    action: "Updated",
    module: "RFQs",
    description: "Updated the RFQ closing date.",
    reference: "RFQ-2026-003",
    date: "2026-11-01",
    time: "10:05 AM",
    status: "Failed",
    details: "The update was rejected because the RFQ was already closed.",
  },
];

const actionOptions = [
  "All",
  "Created",
  "Updated",
  "Deleted",
  "Approved",
  "Submitted",
  "Login",
];

const moduleOptions = [
  "All",
  "Vendor Management",
  "RFQs",
  "Quotations",
  "Approvals",
  "Purchase Orders",
  "Invoices",
  "Authentication",
];

function formatDate(value) {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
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
  return `activity-action activity-action-${action.toLowerCase()}`;
}

function statusClass(status) {
  return `activity-status activity-status-${status.toLowerCase()}`;
}

function csvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

export default function ActivityLogs() {
  const { user } = useAuth();

  const [activities] = useState(initialActivities);
  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("All");
  const [moduleFilter, setModuleFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [startDate, setStartDate] = useState("2026-10-01");
  const [endDate, setEndDate] = useState("2026-11-30");
  const [selectedActivity, setSelectedActivity] = useState(null);

  const canViewLogs = [
    "Admin",
    "Procurement Officer",
    "Manager/Approver",
    "Vendor",
  ].includes(user?.role);

  const visibleActivities = useMemo(() => {
    return activities.filter((item) => {
      // Vendors see only their own sample activity records.
      const matchesRole =
        user?.role !== "Vendor" ||
        item.email?.toLowerCase() === user?.email?.toLowerCase();

      const searchValue = search.trim().toLowerCase();

      const matchesSearch = [
        item.id,
        item.user,
        item.email,
        item.action,
        item.module,
        item.description,
        item.reference,
      ]
        .join(" ")
        .toLowerCase()
        .includes(searchValue);

      const matchesAction =
        actionFilter === "All" || item.action === actionFilter;

      const matchesModule =
        moduleFilter === "All" || item.module === moduleFilter;

      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;

      const matchesStartDate = !startDate || item.date >= startDate;
      const matchesEndDate = !endDate || item.date <= endDate;

      return (
        matchesRole &&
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
    user,
    search,
    actionFilter,
    moduleFilter,
    statusFilter,
    startDate,
    endDate,
  ]);

  const stats = useMemo(() => {
    return {
      total: visibleActivities.length,
      successful: visibleActivities.filter(
        (item) => item.status === "Success"
      ).length,
      failed: visibleActivities.filter(
        (item) => item.status === "Failed"
      ).length,
      users: new Set(visibleActivities.map((item) => item.email)).size,
    };
  }, [visibleActivities]);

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
      "Action",
      "Module",
      "Description",
      "Reference",
      "Date",
      "Time",
      "Status",
    ];

    const rows = visibleActivities.map((item) => [
      item.id,
      item.user,
      item.email,
      item.action,
      item.module,
      item.description,
      item.reference,
      item.date,
      item.time,
      item.status,
    ]);

    const csv = [headings, ...rows]
      .map((row) => row.map(csvCell).join(","))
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
            <p>Successful</p>
            <h2>{stats.successful}</h2>
          </div>
        </article>

        <article className="activity-stat-card">
          <span className="activity-stat-icon red">
            <AlertCircle size={21} />
          </span>
          <div>
            <p>Failed</p>
            <h2>{stats.failed}</h2>
          </div>
        </article>

        <article className="activity-stat-card">
          <span className="activity-stat-icon purple">
            <LogIn size={21} />
          </span>
          <div>
            <p>Active Users</p>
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
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search user, action or reference..."
              />
            </span>
          </label>

          <label>
            Action
            <select
              value={actionFilter}
              onChange={(event) => setActionFilter(event.target.value)}
            >
              {actionOptions.map((option) => (
                <option key={option} value={option}>
                  {option === "All" ? "All actions" : option}
                </option>
              ))}
            </select>
          </label>

          <label>
            Module
            <select
              value={moduleFilter}
              onChange={(event) => setModuleFilter(event.target.value)}
            >
              {moduleOptions.map((option) => (
                <option key={option} value={option}>
                  {option === "All" ? "All modules" : option}
                </option>
              ))}
            </select>
          </label>

          <label>
            Status
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Success">Success</option>
              <option value="Failed">Failed</option>
            </select>
          </label>

          <label>
            From Date
            <input
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </label>

          <label>
            To Date
            <input
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(event) => setEndDate(event.target.value)}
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

        {visibleActivities.length > 0 ? (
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
                  {visibleActivities.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className={actionClass(item.action)}>
                          {actionIcon(item.action)}
                          {item.action}
                        </span>
                        <span className="activity-reference">
                          {item.reference}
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
                        <strong>{formatDate(item.date)}</strong>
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
                          aria-label={`View ${item.id}`}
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
              {visibleActivities.map((item) => (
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
                    <span>{item.reference}</span>
                    <span>
                      {formatDate(item.date)} · {item.time}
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
            <p>Try changing your search or filters.</p>
            <button onClick={clearFilters}>Clear filters</button>
          </div>
        )}
      </section>

      {selectedActivity && (
        <div
          className="activity-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedActivity(null);
            }
          }}
        >
          <section className="activity-modal">
            <div className="activity-modal-heading">
              <div>
                <p className="activity-eyebrow">ACTIVITY DETAILS</p>
                <h2>{selectedActivity.id}</h2>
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
                <span>Action</span>
                <strong>{selectedActivity.action}</strong>
              </div>
              <div>
                <span>Module</span>
                <strong>{selectedActivity.module}</strong>
              </div>
              <div>
                <span>Reference</span>
                <strong>{selectedActivity.reference}</strong>
              </div>
              <div>
                <span>Date and time</span>
                <strong>
                  {formatDate(selectedActivity.date)} · {selectedActivity.time}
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
              <p>{selectedActivity.details}</p>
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