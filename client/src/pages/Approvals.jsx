
import { useMemo, useState } from "react";
import {
  Search,
  CheckCircle,
  XCircle,
  Clock,
  FileText,
  Eye,
  X,
  MessageSquare,
  Filter,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./Approvals.css";

const initialApprovals = [
  {
    id: "APR-2026-001",
    title: "Office Furniture Procurement",
    type: "Purchase Request",
    requester: "Rahul Sharma",
    department: "Administration",
    amount: 250000,
    submittedDate: "2026-11-01",
    status: "Pending",
    priority: "High",
    description:
      "Approval requested for purchasing 50 office chairs, tables and storage cabinets.",
    comments: "",
  },
  {
    id: "APR-2026-002",
    title: "Laptop Procurement",
    type: "Purchase Order",
    requester: "Priya Kumar",
    department: "Information Technology",
    amount: 1200000,
    submittedDate: "2026-11-02",
    status: "Pending",
    priority: "Medium",
    description:
      "Approval requested for purchasing 25 business laptops for the IT department.",
    comments: "",
  },
  {
    id: "APR-2026-003",
    title: "Stationery Supplier Quotation",
    type: "Quotation",
    requester: "Anil Kumar",
    department: "Administration",
    amount: 48000,
    submittedDate: "2026-10-28",
    status: "Approved",
    priority: "Low",
    description:
      "Quotation approval for monthly office stationery supplies.",
    comments: "Quotation reviewed and approved.",
  },
  {
    id: "APR-2026-004",
    title: "Software License Renewal",
    type: "Purchase Request",
    requester: "Sneha Reddy",
    department: "Information Technology",
    amount: 85000,
    submittedDate: "2026-10-25",
    status: "Rejected",
    priority: "Medium",
    description:
      "Request for renewal of software licenses for the next financial year.",
    comments: "Please provide an updated quotation and cost breakdown.",
  },
];

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(amount || 0);

const formatDate = (date) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

export default function Approvals() {
  const { user } = useAuth();

  const canApprove = ["Admin", "Manager/Approver"].includes(user?.role);

  const [approvals, setApprovals] = useState(initialApprovals);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [typeFilter, setTypeFilter] = useState("All");
  const [selectedApproval, setSelectedApproval] = useState(null);
  const [comment, setComment] = useState("");

  const pendingCount = approvals.filter(
    (item) => item.status === "Pending"
  ).length;

  const approvedCount = approvals.filter(
    (item) => item.status === "Approved"
  ).length;

  const rejectedCount = approvals.filter(
    (item) => item.status === "Rejected"
  ).length;

  const filteredApprovals = useMemo(() => {
    return approvals.filter((item) => {
      const searchText =
        `${item.id} ${item.title} ${item.requester} ${item.department}`.toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());
      const matchesStatus =
        statusFilter === "All" || item.status === statusFilter;
      const matchesType =
        typeFilter === "All" || item.type === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [approvals, search, statusFilter, typeFilter]);

  const updateApproval = (id, newStatus) => {
    if (!canApprove) return;

    if (newStatus === "Rejected" && !comment.trim()) {
      alert("Please enter a reason before rejecting this request.");
      return;
    }

    const updated = approvals.map((item) =>
      item.id === id
        ? {
            ...item,
            status: newStatus,
            comments: comment.trim(),
            reviewedBy: user?.name || user?.email || "Approver",
            reviewedDate: new Date().toISOString().slice(0, 10),
          }
        : item
    );

    setApprovals(updated);
    setSelectedApproval(null);
    setComment("");
  };

  const statusClass = (status) =>
    `approval-status approval-status-${status.toLowerCase()}`;

  return (
    <div className="approval-page">
      <header className="approval-heading">
        <div>
          <span className="approval-eyebrow">PROCUREMENT WORKSPACE</span>
          <h1>Approvals</h1>
          <p>Review, approve and track procurement requests.</p>
        </div>
      </header>

      {!canApprove && (
        <div className="approval-info">
          <Clock size={18} />
          You have read-only access to approval records. Only Admin and
          Manager/Approver roles can approve or reject requests.
        </div>
      )}

      <section className="approval-stats">
        <article className="approval-stat-card">
          <div className="approval-stat-icon pending-icon">
            <Clock />
          </div>
          <div>
            <span>Pending approvals</span>
            <strong>{pendingCount}</strong>
          </div>
        </article>

        <article className="approval-stat-card">
          <div className="approval-stat-icon approved-icon">
            <CheckCircle />
          </div>
          <div>
            <span>Approved</span>
            <strong>{approvedCount}</strong>
          </div>
        </article>

        <article className="approval-stat-card">
          <div className="approval-stat-icon rejected-icon">
            <XCircle />
          </div>
          <div>
            <span>Rejected</span>
            <strong>{rejectedCount}</strong>
          </div>
        </article>

        <article className="approval-stat-card">
          <div className="approval-stat-icon total-icon">
            <FileText />
          </div>
          <div>
            <span>Total requests</span>
            <strong>{approvals.length}</strong>
          </div>
        </article>
      </section>

      <section className="approval-panel">
        <div className="approval-toolbar">
          <div className="approval-search">
            <Search size={18} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search request number, title or requester..."
            />
          </div>

          <div className="approval-filters">
            <Filter size={17} />
            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>

            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="All">All types</option>
              <option value="Purchase Request">Purchase Request</option>
              <option value="Purchase Order">Purchase Order</option>
              <option value="Quotation">Quotation</option>
            </select>
          </div>
        </div>

        <div className="approval-table-wrap">
          <table className="approval-table">
            <thead>
              <tr>
                <th>Request details</th>
                <th>Type</th>
                <th>Requester</th>
                <th>Amount</th>
                <th>Submitted</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredApprovals.map((item) => (
                <tr key={item.id}>
                  <td>
                    <strong>{item.title}</strong>
                    <small>{item.id}</small>
                  </td>
                  <td>{item.type}</td>
                  <td>
                    <strong>{item.requester}</strong>
                    <small>{item.department}</small>
                  </td>
                  <td>{formatCurrency(item.amount)}</td>
                  <td>{formatDate(item.submittedDate)}</td>
                  <td>
                    <span
                      className={`approval-priority approval-priority-${item.priority.toLowerCase()}`}
                    >
                      {item.priority}
                    </span>
                  </td>
                  <td>
                    <span className={statusClass(item.status)}>
                      {item.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="approval-view-button"
                      onClick={() => {
                        setSelectedApproval(item);
                        setComment(item.comments || "");
                      }}
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {filteredApprovals.length === 0 && (
                <tr>
                  <td colSpan="8">
                    <div className="approval-empty">
                      <FileText size={35} />
                      <strong>No approval requests found</strong>
                      <span>Try changing your search or filters.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedApproval && (
        <div className="approval-modal-backdrop">
          <section className="approval-modal">
            <div className="approval-modal-heading">
              <div>
                <span className="approval-eyebrow">
                  {selectedApproval.id}
                </span>
                <h2>{selectedApproval.title}</h2>
              </div>

              <button
                className="approval-close-button"
                onClick={() => setSelectedApproval(null)}
                aria-label="Close details"
              >
                <X />
              </button>
            </div>

            <div className="approval-detail-grid">
              <div>
                <span>Request type</span>
                <strong>{selectedApproval.type}</strong>
              </div>
              <div>
                <span>Requester</span>
                <strong>{selectedApproval.requester}</strong>
              </div>
              <div>
                <span>Department</span>
                <strong>{selectedApproval.department}</strong>
              </div>
              <div>
                <span>Requested amount</span>
                <strong>{formatCurrency(selectedApproval.amount)}</strong>
              </div>
              <div>
                <span>Submitted date</span>
                <strong>{formatDate(selectedApproval.submittedDate)}</strong>
              </div>
              <div>
                <span>Priority</span>
                <strong>{selectedApproval.priority}</strong>
              </div>
            </div>

            <div className="approval-description">
              <h3>Request description</h3>
              <p>{selectedApproval.description}</p>
            </div>

            <div className="approval-description">
              <h3>Current status</h3>
              <span className={statusClass(selectedApproval.status)}>
                {selectedApproval.status}
              </span>
            </div>

            {selectedApproval.status !== "Pending" && (
              <div className="approval-history">
                <h3>Review information</h3>
                <p>
                  <strong>Reviewed by:</strong>{" "}
                  {selectedApproval.reviewedBy || "Sample approver"}
                </p>
                <p>
                  <strong>Review date:</strong>{" "}
                  {selectedApproval.reviewedDate
                    ? formatDate(selectedApproval.reviewedDate)
                    : "Sample record"}
                </p>
                <p>
                  <strong>Comments:</strong>{" "}
                  {selectedApproval.comments || "No comments"}
                </p>
              </div>
            )}

            {canApprove && selectedApproval.status === "Pending" && (
              <div className="approval-review">
                <label htmlFor="approval-comment">
                  <MessageSquare size={17} />
                  Review comment
                </label>
                <textarea
                  id="approval-comment"
                  rows="3"
                  value={comment}
                  onChange={(event) => setComment(event.target.value)}
                  placeholder="Add your review comment. A reason is required for rejection."
                />

                <div className="approval-modal-actions">
                  <button
                    className="approval-reject-button"
                    onClick={() =>
                      updateApproval(selectedApproval.id, "Rejected")
                    }
                  >
                    <XCircle size={17} />
                    Reject
                  </button>

                  <button
                    className="approval-approve-button"
                    onClick={() =>
                      updateApproval(selectedApproval.id, "Approved")
                    }
                  >
                    <CheckCircle size={17} />
                    Approve
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
