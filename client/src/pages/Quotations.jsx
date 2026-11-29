
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  RefreshCw,
  FileText,
  CheckCircle,
  Clock,
  XCircle,
  Eye,
  Send,
  Edit,
  X,
  Trophy,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import "./Quotations.css";

const API_URL = "/api";

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    credentials: "include",
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed (${response.status})`
    );
  }

  return data;
}

const currency = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);

const formatDate = (value) => {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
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
  return value.name || value.email || fallback;
};

const getArray = (data, key) => {
  if (Array.isArray(data)) return data;
  return Array.isArray(data?.[key]) ? data[key] : [];
};

export default function Quotations() {
  const { user } = useAuth();

  const isVendor = user?.role === "Vendor";
  const canSelect = ["Admin", "Procurement Officer"].includes(
    user?.role
  );

  // --------------------------------------------------
  // STATE
  // --------------------------------------------------

  const [rfqs, setRfqs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [comparison, setComparison] = useState([]);

  const [selectedRfqId, setSelectedRfqId] = useState("");
  const [selectedQuotation, setSelectedQuotation] = useState(null);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [selecting, setSelecting] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingQuotation, setEditingQuotation] = useState(null);

  const [form, setForm] = useState({
    unitPrice: "",
    totalPrice: "",
    deliveryDays: "",
    notes: "",
  });

  // --------------------------------------------------
  // LOAD RFQS AND QUOTATIONS
  // --------------------------------------------------

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [rfqData, quotationData] = await Promise.all([
        apiRequest("/rfqs"),
        apiRequest("/quotations"),
      ]);

      const rfqRecords = getArray(rfqData, "rfqs");
      const quotationRecords = getArray(
        quotationData,
        "quotations"
      );

      setRfqs(rfqRecords);
      setQuotations(quotationRecords);

      setSelectedRfqId((current) => {
        if (
          current &&
          rfqRecords.some((rfq) => getId(rfq) === current)
        ) {
          return current;
        }

        return "";
      });
    } catch (err) {
      setError(err.message || "Unable to load quotations.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // --------------------------------------------------
  // STATISTICS
  // --------------------------------------------------

  const totalQuotations = quotations.length;

  const submittedCount = quotations.filter(
    (item) => item.status === "Submitted"
  ).length;

  const selectedCount = quotations.filter(
    (item) => item.status === "Selected"
  ).length;

  const totalValue = quotations.reduce(
    (sum, item) => sum + Number(item.totalPrice || 0),
    0
  );

  // --------------------------------------------------
  // SEARCH
  // --------------------------------------------------

  const filteredQuotations = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return quotations;

    return quotations.filter((item) => {
      const rfqName =
        item.rfq?.title ||
        item.rfq?.rfqNumber ||
        "";

      const vendorName = getName(item.vendor, "");

      return (
        rfqName.toLowerCase().includes(query) ||
        vendorName.toLowerCase().includes(query) ||
        String(item.status).toLowerCase().includes(query)
      );
    });
  }, [quotations, search]);

  // --------------------------------------------------
  // SELECT RFQ AND LOAD COMPARISON
  // --------------------------------------------------

  const handleRfqChange = async (rfqId) => {
    setSelectedRfqId(rfqId);
    setComparison([]);
    setSelectedQuotation(null);
    setError("");
    setSuccess("");

    if (!rfqId) return;

    try {
      setLoading(true);

      const data = await apiRequest(
        `/quotations/rfq/${rfqId}/compare`
      );

      setComparison(getArray(data, "quotations"));
    } catch (err) {
      setError(err.message || "Unable to compare quotations.");
    } finally {
      setLoading(false);
    }
  };

  // --------------------------------------------------
  // FORM HANDLING
  // --------------------------------------------------

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const openSubmitForm = () => {
    setEditingQuotation(null);

    setForm({
      unitPrice: "",
      totalPrice: "",
      deliveryDays: "",
      notes: "",
    });

    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const openEditForm = (quotation) => {
    setEditingQuotation(quotation);

    setForm({
      unitPrice: quotation.unitPrice ?? "",
      totalPrice: quotation.totalPrice ?? "",
      deliveryDays: quotation.deliveryDays ?? "",
      notes: quotation.notes ?? "",
    });

    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const closeForm = () => {
    setShowForm(false);
    setEditingQuotation(null);
  };

  // --------------------------------------------------
  // SUBMIT OR UPDATE VENDOR QUOTATION
  // --------------------------------------------------

  const handleSubmitQuotation = async (event) => {
    event.preventDefault();

    if (saving) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const body = {
        unitPrice: Number(form.unitPrice),
        totalPrice: Number(form.totalPrice),
        deliveryDays: Number(form.deliveryDays),
        notes: form.notes.trim(),
      };

      if (
        !Number.isFinite(body.unitPrice) ||
        body.unitPrice <= 0 ||
        !Number.isFinite(body.totalPrice) ||
        body.totalPrice <= 0 ||
        !Number.isInteger(body.deliveryDays) ||
        body.deliveryDays < 1
      ) {
        throw new Error("Please enter valid quotation details.");
      }

      let endpoint;
      let method;

      if (editingQuotation) {
        endpoint = `/quotations/${editingQuotation._id}`;
        method = "PATCH";
      } else {
        if (!selectedRfqId) {
          throw new Error("Please select an RFQ first.");
        }

        endpoint = `/quotations/rfq/${selectedRfqId}`;
        method = "POST";
      }

      const data = await apiRequest(endpoint, {
        method,
        body: JSON.stringify(body),
      });

      setSuccess(
        data.message ||
          (editingQuotation
            ? "Quotation updated successfully."
            : "Quotation submitted successfully.")
      );

      closeForm();
      await loadData();

      if (selectedRfqId && !editingQuotation) {
        const comparisonData = await apiRequest(
          `/quotations/rfq/${selectedRfqId}/compare`
        );

        setComparison(
          getArray(comparisonData, "quotations")
        );
      }
    } catch (err) {
      setError(err.message || "Unable to save quotation.");
    } finally {
      setSaving(false);
    }
  };

  // --------------------------------------------------
  // SELECT QUOTATION AND AUTOMATICALLY CREATE APPROVAL
  // --------------------------------------------------

  const selectQuotation = async (quotationId) => {
    if (!selectedRfqId || selecting || !canSelect) return;

    const confirmed = window.confirm(
      "Do you want to select this quotation and send it for Manager approval?"
    );

    if (!confirmed) return;

    try {
      setSelecting(true);
      setError("");
      setSuccess("");

      // IMPORTANT:
      // Backend selectQuotation now performs BOTH actions:
      // 1. Changes quotation status to Selected.
      // 2. Creates a Pending Approval record in MongoDB.
      //
      // Do not call POST /api/approvals separately.

      const data = await apiRequest(
        `/quotations/rfq/${selectedRfqId}/select/${quotationId}`,
        {
          method: "PATCH",
        }
      );

      setSuccess(
        data.message ||
          "Quotation selected and approval request created successfully."
      );

      setSelectedQuotation(null);

      // Refresh quotations
      await loadData();

      // Refresh comparison
      const comparisonData = await apiRequest(
        `/quotations/rfq/${selectedRfqId}/compare`
      );

      setComparison(
        getArray(comparisonData, "quotations")
      );
    } catch (err) {
      setError(err.message || "Unable to select quotation.");
    } finally {
      setSelecting(false);
    }
  };

  // --------------------------------------------------
  // STATUS CLASS
  // --------------------------------------------------

  const statusClass = (status) => {
    return `q-status q-status-${String(
      status || "unknown"
    ).toLowerCase()}`;
  };

  // --------------------------------------------------
  // RFQ LOOKUP
  // --------------------------------------------------

  const selectedRfq = rfqs.find(
    (rfq) => getId(rfq) === selectedRfqId
  );

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  return (
    <div className="q-page">

      {/* PAGE HEADER */}

      <header className="q-welcome">
        <div>
          <span className="q-eyebrow">
            PROCUREMENT WORKSPACE
          </span>

          <h1>Quotations</h1>

          <p>
            {isVendor
              ? "Submit and manage your supplier quotations."
              : "Review and compare quotations submitted by vendors."}
          </p>
        </div>

        <button
          type="button"
          className="q-refresh-button"
          onClick={loadData}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </header>

      {/* ALERTS */}

      {error && (
        <div className="q-message q-error">
          <AlertCircle size={18} />
          <span>{error}</span>

          <button
            type="button"
            onClick={() => setError("")}
            aria-label="Close error"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="q-message q-success">
          <CheckCircle size={18} />
          <span>{success}</span>

          <button
            type="button"
            onClick={() => setSuccess("")}
            aria-label="Close message"
          >
            <X size={16} />
          </button>
        </div>
      )}

      {/* STATISTICS */}

      <section className="q-stats">
        <article className="q-stat-card">
          <div className="q-stat-icon q-icon-total">
            <FileText size={22} />
          </div>

          <div>
            <span>Total Quotations</span>
            <strong>{totalQuotations}</strong>
          </div>
        </article>

        <article className="q-stat-card">
          <div className="q-stat-icon q-icon-submitted">
            <Clock size={22} />
          </div>

          <div>
            <span>Submitted</span>
            <strong>{submittedCount}</strong>
          </div>
        </article>

        <article className="q-stat-card">
          <div className="q-stat-icon q-icon-selected">
            <CheckCircle size={22} />
          </div>

          <div>
            <span>Selected</span>
            <strong>{selectedCount}</strong>
          </div>
        </article>

        <article className="q-stat-card">
          <div className="q-stat-icon q-icon-value">
            <Trophy size={22} />
          </div>

          <div>
            <span>Total Value</span>
            <strong>{currency(totalValue)}</strong>
          </div>
        </article>
      </section>

      {/* RFQ SELECTION */}

      <section className="q-panel">
        <div className="q-section-heading">
          <div>
            <h2>
              {isVendor ? "Available RFQs" : "Supplier Quotations"}
            </h2>

            <p>
              Actual quotations retrieved from the database.
            </p>
          </div>
        </div>

        {isVendor && (
          <div className="q-rfq-select">
            <label htmlFor="vendor-rfq">
              Select RFQ to submit quotation
            </label>

            <select
              id="vendor-rfq"
              value={selectedRfqId}
              onChange={(event) =>
                handleRfqChange(event.target.value)
              }
            >
              <option value="">Select an RFQ</option>

              {rfqs
                .filter(
                  (rfq) =>
                    rfq.status === "Published" &&
                    new Date(rfq.deadline) > new Date()
                )
                .map((rfq) => (
                  <option
                    key={getId(rfq)}
                    value={getId(rfq)}
                  >
                    {rfq.rfqNumber} — {rfq.title}
                  </option>
                ))}
            </select>

            {selectedRfq && (
              <button
                type="button"
                className="q-primary-button"
                onClick={openSubmitForm}
              >
                <Send size={16} />
                Submit Quotation
              </button>
            )}
          </div>
        )}

        {/* SEARCH */}

        <div className="q-toolbar">
          <div className="q-search">
            <Search size={18} />

            <input
              type="text"
              placeholder="Search RFQ, vendor or status..."
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
            />
          </div>

          <span className="q-record-count">
            {filteredQuotations.length} records
          </span>
        </div>

        {/* QUOTATION TABLE */}

        <div className="q-table-wrap">
          <table className="q-table">
            <thead>
              <tr>
                <th>RFQ</th>
                <th>Vendor</th>
                <th>Unit Price</th>
                <th>Total Price</th>
                <th>Delivery</th>
                <th>Status</th>
                {isVendor && <th>Action</th>}
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isVendor ? 7 : 6}>
                    <div className="q-empty">
                      <Clock size={30} />
                      <strong>Loading quotations...</strong>
                    </div>
                  </td>
                </tr>
              ) : filteredQuotations.length === 0 ? (
                <tr>
                  <td colSpan={isVendor ? 7 : 6}>
                    <div className="q-empty">
                      <FileText size={34} />
                      <strong>No quotations found</strong>
                      <span>
                        No quotation records are available.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                filteredQuotations.map((item) => (
                  <tr key={item._id}>
                    <td>
                      <strong>
                        {item.rfq?.rfqNumber || "—"}
                      </strong>

                      <small>
                        {item.rfq?.title || "Untitled RFQ"}
                      </small>
                    </td>

                    <td>
                      {getName(item.vendor)}
                    </td>

                    <td>{currency(item.unitPrice)}</td>

                    <td>
                      <strong>
                        {currency(item.totalPrice)}
                      </strong>
                    </td>

                    <td>
                      {item.deliveryDays
                        ? `${item.deliveryDays} days`
                        : "—"}
                    </td>

                    <td>
                      <span className={statusClass(item.status)}>
                        {item.status}
                      </span>
                    </td>

                    {isVendor && (
                      <td>
                        {item.status === "Submitted" &&
                          item.rfq?.status === "Published" &&
                          new Date(item.rfq?.deadline) > new Date() && (
                            <button
                              type="button"
                              className="q-edit-button"
                              onClick={() => openEditForm(item)}
                            >
                              <Edit size={15} />
                              Edit
                            </button>
                          )}
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* PROCUREMENT COMPARISON */}

      {canSelect && (
        <section className="q-panel q-comparison-panel">
          <div className="q-section-heading">
            <div>
              <h2>Compare Quotations</h2>

              <p>
                Select an RFQ to compare vendor prices and delivery time.
              </p>
            </div>
          </div>

          <div className="q-rfq-select">
            <label htmlFor="comparison-rfq">
              Select an RFQ
            </label>

            <select
              id="comparison-rfq"
              value={selectedRfqId}
              onChange={(event) =>
                handleRfqChange(event.target.value)
              }
            >
              <option value="">Select an RFQ</option>

              {rfqs.map((rfq) => (
                <option
                  key={getId(rfq)}
                  value={getId(rfq)}
                >
                  {rfq.rfqNumber} — {rfq.title}
                </option>
              ))}
            </select>
          </div>

          {selectedRfq && (
            <div className="q-selected-rfq">
              <h3>{selectedRfq.title}</h3>

              <span>{selectedRfq.rfqNumber}</span>
            </div>
          )}

          <div className="q-table-wrap">
            <table className="q-table">
              <thead>
                <tr>
                  <th>Vendor</th>
                  <th>Unit Price</th>
                  <th>Total Price</th>
                  <th>Delivery Days</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {!selectedRfqId ? (
                  <tr>
                    <td colSpan="6">
                      <div className="q-empty">
                        <Eye size={30} />
                        <strong>Select an RFQ</strong>
                        <span>
                          Choose an RFQ to compare supplier quotations.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : loading ? (
                  <tr>
                    <td colSpan="6">
                      <div className="q-empty">
                        <Clock size={30} />
                        <strong>Loading comparison...</strong>
                      </div>
                    </td>
                  </tr>
                ) : comparison.length === 0 ? (
                  <tr>
                    <td colSpan="6">
                      <div className="q-empty">
                        <FileText size={30} />
                        <strong>No quotations available</strong>
                        <span>
                          Vendors have not submitted quotations for this RFQ.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  comparison.map((item, index) => {
                    const lowestPrice = Math.min(
                      ...comparison.map(
                        (quote) => Number(quote.totalPrice || 0)
                      )
                    );

                    const isLowest =
                      Number(item.totalPrice) === lowestPrice;

                    return (
                      <tr key={item._id}>
                        <td>
                          <strong>
                            {getName(item.vendor)}
                          </strong>

                          <small>
                            {item.vendor?.email || ""}
                          </small>
                        </td>

                        <td>{currency(item.unitPrice)}</td>

                        <td>
                          <strong>
                            {currency(item.totalPrice)}
                          </strong>

                          {isLowest && (
                            <span className="q-lowest-label">
                              Lowest price
                            </span>
                          )}
                        </td>

                        <td>
                          {item.deliveryDays} days
                        </td>

                        <td>
                          <span className={statusClass(item.status)}>
                            {item.status}
                          </span>
                        </td>

                        <td>
                          {item.status === "Approved" ? (
                            <span className="q-approved-label">
                              <CheckCircle size={15} />
                              Approved
                            </span>
                          ) : item.status === "Rejected" ? (
                            <span className="q-rejected-label">
                              <XCircle size={15} />
                              Rejected
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="q-select-button"
                              disabled={selecting}
                              onClick={() =>
                                selectQuotation(item._id)
                              }
                            >
                              {selecting
                                ? "Please wait..."
                                : item.status === "Selected"
                                  ? "Create / Retry Approval"
                                  : "Select"}
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <p className="q-workflow-note">
            <Clock size={15} />
            Selecting a quotation automatically creates a Pending
            approval request for the Manager/Approver.
          </p>
        </section>
      )}

      {/* QUOTATION DETAILS MODAL */}

      {selectedQuotation && (
        <div className="q-modal-backdrop">
          <section className="q-modal">
            <div className="q-modal-heading">
              <h2>Quotation Details</h2>

              <button
                type="button"
                onClick={() => setSelectedQuotation(null)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>

            <p>
              Vendor: {getName(selectedQuotation.vendor)}
            </p>

            <p>
              Unit price: {currency(selectedQuotation.unitPrice)}
            </p>

            <p>
              Total price: {currency(selectedQuotation.totalPrice)}
            </p>

            <p>
              Delivery: {selectedQuotation.deliveryDays} days
            </p>

            <p>
              Notes: {selectedQuotation.notes || "No notes"}
            </p>
          </section>
        </div>
      )}

      {/* VENDOR SUBMIT / EDIT MODAL */}

      {showForm && isVendor && (
        <div className="q-modal-backdrop">
          <section className="q-modal">
            <div className="q-modal-heading">
              <div>
                <span className="q-eyebrow">
                  SUPPLIER WORKSPACE
                </span>

                <h2>
                  {editingQuotation
                    ? "Edit Quotation"
                    : "Submit Quotation"}
                </h2>
              </div>

              <button
                type="button"
                onClick={closeForm}
                aria-label="Close form"
              >
                <X />
              </button>
            </div>

            <form
              className="q-form"
              onSubmit={handleSubmitQuotation}
            >
              <div className="q-form-group">
                <label htmlFor="unitPrice">
                  Unit Price (₹)
                </label>

                <input
                  id="unitPrice"
                  name="unitPrice"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.unitPrice}
                  onChange={handleFormChange}
                  required
                />
              </div>

              <div className="q-form-group">
                <label htmlFor="totalPrice">
                  Total Price (₹)
                </label>

                <input
                  id="totalPrice"
                  name="totalPrice"
                  type="number"
                  min="0.01"
                  step="0.01"
                  value={form.totalPrice}
                  onChange={handleFormChange}
                  required
                />
              </div>

              <div className="q-form-group">
                <label htmlFor="deliveryDays">
                  Delivery Days
                </label>

                <input
                  id="deliveryDays"
                  name="deliveryDays"
                  type="number"
                  min="1"
                  step="1"
                  value={form.deliveryDays}
                  onChange={handleFormChange}
                  required
                />
              </div>

              <div className="q-form-group">
                <label htmlFor="notes">
                  Additional Notes
                </label>

                <textarea
                  id="notes"
                  name="notes"
                  rows="4"
                  value={form.notes}
                  onChange={handleFormChange}
                  placeholder="Enter quotation details..."
                />
              </div>

              <div className="q-modal-actions">
                <button
                  type="button"
                  className="q-cancel-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="q-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingQuotation
                      ? "Update Quotation"
                      : "Submit Quotation"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

    </div>
  );
}
