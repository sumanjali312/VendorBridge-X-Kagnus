
import { useMemo, useState, useEffect, useCallback } from "react";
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
  RefreshCw,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./Approvals.css";

const API_URL = "/api/approvals";

const formatCurrency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

const formatDate = (date) => {
  if (!date) return "—";

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) return "—";

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const getId = (value) => {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || value.id || "";
};

const getName = (value, fallback = "—") => {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  return value.name || value.fullName || value.email || fallback;
};

const normalizeApproval = (item) => {
  const quotation = item.quotation || {};
  const rfq = item.rfq || {};
  const vendor = item.vendor || {};
  const requester = item.requestedBy || {};
  const decidedBy = item.decidedBy || {};

  const quotationAmount =
    quotation.totalAmount ??
    quotation.totalPrice ??
    quotation.amount ??
    quotation.grandTotal ??
    quotation.quoteAmount ??
    0;

  return {
    id: item._id,
    approvalNumber:
      item.approvalNumber || item.approvalId || item._id,

    title:
      rfq.title ||
      rfq.rfqNumber ||
      quotation.title ||
      "Quotation Approval",

    type: "Quotation",

    requester: getName(requester, "Procurement Officer"),

    department:
      requester.department ||
      "Procurement",

    vendor: getName(vendor, "Vendor"),

    amount: quotationAmount,

    submittedDate:
      item.createdAt ||
      item.submittedDate,

    status: item.status || "Pending",

    description:
      rfq.description ||
      quotation.description ||
      "Quotation submitted for approval.",

    comments: item.remarks || "",

    reviewedBy: getName(decidedBy, "—"),

    reviewedDate: item.decidedAt || null,

    quotationId: getId(quotation),
    rfqId: getId(rfq),
  };
};

export default function Approvals() {
  const { user } = useAuth();

  const canApprove = ["Admin", "Manager/Approver"].includes(
    user?.role
  );

  const [approvals, setApprovals] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedApproval, setSelectedApproval] = useState(null);
  const [comment, setComment] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const loadApprovals = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(API_URL, {
        method: "GET",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load approval records."
        );
      }

      const records = Array.isArray(data)
        ? data
        : data.approvals || data.data || [];

      setApprovals(records.map(normalizeApproval));
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadApprovals();
  }, [loadApprovals]);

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
      const searchText = [
        item.approvalNumber,
        item.title,
        item.requester,
        item.department,
        item.vendor,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(
        search.toLowerCase()
      );

      const matchesStatus =
        statusFilter === "All" ||
        item.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [approvals, search, statusFilter]);

  const updateApproval = async (newStatus) => {
    if (!canApprove || !selectedApproval || submitting) {
      return;
    }

    if (
      newStatus === "Rejected" &&
      !comment.trim()
    ) {
      alert("Please enter a reason before rejecting.");
      return;
    }

    try {
      setSubmitting(true);
      setError("");

      const response = await fetch(
        `${API_URL}/${selectedApproval.id}/decision`,
        {
          method: "PATCH",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            decision: newStatus,
            remarks: comment.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to update approval."
        );
      }

      setSelectedApproval(null);
      setComment("");

      await loadApprovals();
    } catch (err) {
      setError(err.message || "Approval update failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const statusClass = (status) =>
    `approval-status approval-status-${String(
      status
    ).toLowerCase()}`;

  return (
    <div className="approval-page">
      <header className="approval-heading">
        <div>
          <span className="approval-eyebrow">
            PROCUREMENT WORKSPACE
          </span>
          <h1>Approvals</h1>
          <p>
            Review, approve and track procurement requests.
          </p>
        </div>

        <button
          className="approval-view-button"
          onClick={loadApprovals}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {!canApprove && (
        <div className="approval-info">
          <Clock size={18} />
          You have read-only access. Only Admin and
          Manager/Approver roles can approve or reject.
        </div>
      )}

      {error && (
        <div className="approval-error">
          {error}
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
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Search approval, title or vendor..."
            />
          </div>

          <div className="approval-filters">
            <Filter size={17} />

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="All">All statuses</option>
              <option value="Pending">Pending</option>
              <option value="Approved">Approved</option>
              <option value="Rejected">Rejected</option>
            </select>
          </div>
        </div>

        <div className="approval-table-wrap">
          <table className="approval-table">
            <thead>
              <tr>
                <th>Request details</th>
                <th>Vendor</th>
                <th>Requester</th>
                <th>Amount</th>
                <th>Submitted</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="7">
                    <div className="approval-empty">
                      <Clock size={30} />
                      <strong>Loading approvals...</strong>
                    </div>
                  </td>
                </tr>
              ) : filteredApprovals.length === 0 ? (
                <tr>
                  <td colSpan="7">
                    <div className="approval-empty">
                      <FileText size={35} />
                      <strong>
                        No approval requests found
                      </strong>
                      <span>
                        {approvals.length === 0
                          ? "No approval records are available in the database."
                          : "Try changing your search or filter."}
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredApprovals.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.title}</strong>
                      <small>{item.approvalNumber}</small>
                    </td>

                    <td>{item.vendor}</td>

                    <td>
                      <strong>{item.requester}</strong>
                      <small>{item.department}</small>
                    </td>

                    <td>{formatCurrency(item.amount)}</td>

                    <td>{formatDate(item.submittedDate)}</td>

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
                ))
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
                  {selectedApproval.approvalNumber}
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
                <strong>Quotation</strong>
              </div>

              <div>
                <span>Requester</span>
                <strong>{selectedApproval.requester}</strong>
              </div>

              <div>
                <span>Vendor</span>
                <strong>{selectedApproval.vendor}</strong>
              </div>

              <div>
                <span>Department</span>
                <strong>{selectedApproval.department}</strong>
              </div>

              <div>
                <span>Requested amount</span>
                <strong>
                  {formatCurrency(selectedApproval.amount)}
                </strong>
              </div>

              <div>
                <span>Submitted date</span>
                <strong>
                  {formatDate(selectedApproval.submittedDate)}
                </strong>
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
                  {selectedApproval.reviewedBy}
                </p>

                <p>
                  <strong>Review date:</strong>{" "}
                  {formatDate(selectedApproval.reviewedDate)}
                </p>

                <p>
                  <strong>Comments:</strong>{" "}
                  {selectedApproval.comments || "No comments"}
                </p>
              </div>
            )}

            {canApprove &&
              selectedApproval.status === "Pending" && (
                <div className="approval-review">
                  <label htmlFor="approval-comment">
                    <MessageSquare size={17} />
                    Review comment
                  </label>

                  <textarea
                    id="approval-comment"
                    rows="3"
                    value={comment}
                    onChange={(event) =>
                      setComment(event.target.value)
                    }
                    placeholder="Add your review comment. A reason is required for rejection."
                  />

                  <div className="approval-modal-actions">
                    <button
                      className="approval-reject-button"
                      disabled={submitting}
                      onClick={() => updateApproval("Rejected")}
                    >
                      <XCircle size={17} />
                      {submitting ? "Please wait..." : "Reject"}
                    </button>

                    <button
                      className="approval-approve-button"
                      disabled={submitting}
                      onClick={() => updateApproval("Approved")}
                    >
                      <CheckCircle size={17} />
                      {submitting ? "Please wait..." : "Approve"}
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
