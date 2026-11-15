import { useEffect, useMemo, useState } from "react";
import {
  FileText,
  Search,
  Send,
  RefreshCw,
  CheckCircle2,
  Clock,
  IndianRupee,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./Quotations.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

async function apiRequest(endpoint, options = {}) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(data.message || "Something went wrong.");
  }

  return data;
}

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function dateText(value) {
  if (!value) return "—";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function StatusBadge({ status }) {
  const className = String(status || "Submitted")
    .toLowerCase()
    .replaceAll(" ", "-");

  return (
    <span className={`q-status q-status-${className}`}>
      {status || "Submitted"}
    </span>
  );
}

export default function Quotations() {
  const { user } = useAuth();
  const isVendor = user?.role === "Vendor";

  const [rfqs, setRfqs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [comparison, setComparison] = useState([]);
  const [selectedRfqId, setSelectedRfqId] = useState("");
  const [editingQuotation, setEditingQuotation] = useState(null);

  const [form, setForm] = useState({
    unitPrice: "",
    totalPrice: "",
    deliveryDays: "",
    notes: "",
  });

  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // Load RFQs and quotations from MongoDB through backend APIs.
  async function loadData() {
    try {
      setLoading(true);
      setError("");

      const [rfqData, quotationData] = await Promise.all([
        apiRequest("/rfqs"),
        apiRequest("/quotations"),
      ]);

      setRfqs(rfqData.rfqs || []);
      setQuotations(quotationData.quotations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const myQuotations = useMemo(
    () => quotations,
    [quotations]
  );

  const openRfqs = useMemo(() => {
    const submittedRfqIds = new Set(
      quotations.map((q) => q.rfq?._id).filter(Boolean)
    );

    return rfqs.filter((rfq) => {
      return (
        rfq.status === "Published" &&
        new Date(rfq.deadline) > new Date() &&
        !submittedRfqIds.has(rfq._id)
      );
    });
  }, [rfqs, quotations]);

  const filteredQuotations = useMemo(() => {
    const term = search.toLowerCase();

    return quotations.filter((q) => {
      const text = [
        q.rfq?.rfqNumber,
        q.rfq?.title,
        q.vendor?.name,
        q.vendor?.email,
        q.status,
      ]
        .join(" ")
        .toLowerCase();

      return text.includes(term);
    });
  }, [quotations, search]);

  function openSubmitForm(rfq) {
    setEditingQuotation(null);
    setSelectedRfqId(rfq._id);
    setForm({
      unitPrice: "",
      totalPrice: "",
      deliveryDays: "",
      notes: "",
    });
    setError("");
  }

  function openEditForm(quotation) {
    setEditingQuotation(quotation);
    setSelectedRfqId(quotation.rfq?._id || "");
    setForm({
      unitPrice: quotation.unitPrice || "",
      totalPrice: quotation.totalPrice || "",
      deliveryDays: quotation.deliveryDays || "",
      notes: quotation.notes || "",
    });
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (
      Number(form.unitPrice) <= 0 ||
      Number(form.totalPrice) <= 0 ||
      Number(form.deliveryDays) < 1
    ) {
      setError("Enter valid prices and delivery days.");
      return;
    }

    try {
      setSaving(true);
      setError("");

      const payload = {
        unitPrice: Number(form.unitPrice),
        totalPrice: Number(form.totalPrice),
        deliveryDays: Number(form.deliveryDays),
        notes: form.notes,
      };

      if (editingQuotation) {
        await apiRequest(
          `/quotations/${editingQuotation._id}`,
          {
            method: "PATCH",
            body: JSON.stringify(payload),
          }
        );

        setMessage("Quotation updated successfully.");
      } else {
        await apiRequest(
          `/quotations/rfq/${selectedRfqId}`,
          {
            method: "POST",
            body: JSON.stringify(payload),
          }
        );

        setMessage("Quotation submitted successfully.");
      }

      setSelectedRfqId("");
      setEditingQuotation(null);
      await loadData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function compareRfq(rfqId) {
    if (!rfqId) {
      setComparison([]);
      return;
    }

    try {
      setError("");
      setSelectedRfqId(rfqId);

      const data = await apiRequest(
        `/quotations/rfq/${rfqId}/compare`
      );

      setComparison(data.quotations || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function selectQuotation(quotationId) {
    if (!selectedRfqId) return;

    const confirmed = window.confirm(
      "Are you sure you want to select this quotation?"
    );

    if (!confirmed) return;

    try {
      setError("");

      await apiRequest(
        `/quotations/rfq/${selectedRfqId}/select/${quotationId}`,
        { method: "PATCH" }
      );

      setMessage("Quotation selected successfully.");
      setComparison([]);
      await loadData();
    } catch (err) {
      setError(err.message);
    }
  }

  const selectedRfq = rfqs.find(
    (rfq) => rfq._id === selectedRfqId
  );

  const lowestPrice =
    comparison.length > 0
      ? Math.min(...comparison.map((q) => Number(q.totalPrice)))
      : null;

  if (loading) {
    return <div className="q-page">Loading quotations...</div>;
  }

  return (
    <div className="vb-page q-page">
      <section className="vb-welcome q-welcome">
        <div>
          <div className="vb-eyebrow">PROCUREMENT WORKSPACE</div>
          <h1>{isVendor ? "My Quotations" : "Quotations"}</h1>
          <p>
            {isVendor
              ? "View assigned RFQs and submit your quotations."
              : "Review and compare quotations submitted by vendors."}
          </p>
        </div>

        <button
          className="q-secondary-button"
          onClick={loadData}
          type="button"
        >
          <RefreshCw size={16} /> Refresh
        </button>
      </section>

      {message && (
        <div className="q-message">
          <span>{message}</span>
          <button onClick={() => setMessage("")} type="button">
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="q-message" style={{ color: "#c0392b" }}>
          {error}
          <button onClick={() => setError("")} type="button">
            <X size={16} />
          </button>
        </div>
      )}

      {isVendor ? (
        <>
          <section className="q-panel">
            <div className="q-panel-heading">
              <div>
                <h2>Assigned RFQs</h2>
                <p>
                  Only requests assigned to your vendor account are shown.
                </p>
              </div>
              <span className="q-count">
                {openRfqs.length} available
              </span>
            </div>

            <div className="q-rfq-grid">
              {openRfqs.map((rfq) => (
                <article className="q-rfq-card" key={rfq._id}>
                  <div className="q-rfq-card-top">
                    <span className="q-rfq-icon">
                      <FileText size={20} />
                    </span>
                    <span className="q-open-label">Open RFQ</span>
                  </div>

                  <small>{rfq.rfqNumber}</small>
                  <h3>{rfq.title}</h3>
                  <p>{rfq.description}</p>

                  <div className="q-rfq-meta">
                    <span>
                      <Clock size={15} />
                      Deadline: {dateText(rfq.deadline)}
                    </span>
                  </div>

                  {rfq.items?.map((item) => (
                    <p key={item._id}>
                      {item.productName} — Qty: {item.quantity} {item.unit}
                    </p>
                  ))}

                  <button
                    className="q-primary-button q-submit-button"
                    onClick={() => openSubmitForm(rfq)}
                    type="button"
                  >
                    <Send size={16} /> Submit Quotation
                  </button>
                </article>
              ))}

              {openRfqs.length === 0 && (
                <div className="q-empty">
                  <FileText size={30} />
                  <strong>No new assigned RFQs</strong>
                  <span>
                    New RFQs assigned to your vendor account will appear here.
                  </span>
                </div>
              )}
            </div>
          </section>

          <section className="q-panel">
            <div className="q-panel-heading">
              <div>
                <h2>My Submitted Quotations</h2>
                <p>Track quotations submitted by your vendor account.</p>
              </div>
            </div>

            <div className="q-table-wrap">
              <table className="q-table">
                <thead>
                  <tr>
                    <th>RFQ</th>
                    <th>Total Price</th>
                    <th>Delivery</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {myQuotations.map((q) => (
                    <tr key={q._id}>
                      <td>
                        <strong>{q.rfq?.rfqNumber || "—"}</strong>
                        <small>{q.rfq?.title}</small>
                      </td>
                      <td className="q-amount">
                        {money(q.totalPrice)}
                      </td>
                      <td>{q.deliveryDays} days</td>
                      <td>{dateText(q.submittedAt)}</td>
                      <td><StatusBadge status={q.status} /></td>
                      <td>
                        {q.status === "Submitted" &&
                          q.rfq?.status === "Published" &&
                          new Date(q.rfq?.deadline) > new Date() && (
                            <button
                              className="q-secondary-button"
                              onClick={() => openEditForm(q)}
                              type="button"
                            >
                              Edit
                            </button>
                          )}
                      </td>
                    </tr>
                  ))}

                  {myQuotations.length === 0 && (
                    <tr>
                      <td colSpan="6">
                        <div className="q-empty">
                          <strong>No quotations submitted yet.</strong>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : (
        <>
          <section className="q-stat-grid">
            <article className="q-stat-card">
              <div className="q-stat-icon blue">
                <FileText size={21} />
              </div>
              <div>
                <span>Total Quotations</span>
                <strong>{quotations.length}</strong>
              </div>
            </article>

            <article className="q-stat-card">
              <div className="q-stat-icon orange">
                <Clock size={21} />
              </div>
              <div>
                <span>Submitted</span>
                <strong>
                  {quotations.filter((q) => q.status === "Submitted").length}
                </strong>
              </div>
            </article>

            <article className="q-stat-card">
              <div className="q-stat-icon green">
                <CheckCircle2 size={21} />
              </div>
              <div>
                <span>Selected</span>
                <strong>
                  {quotations.filter((q) => q.status === "Selected").length}
                </strong>
              </div>
            </article>

            <article className="q-stat-card">
              <div className="q-stat-icon purple">
                <IndianRupee size={21} />
              </div>
              <div>
                <span>Total Value</span>
                <strong>
                  {money(
                    quotations.reduce(
                      (sum, q) => sum + Number(q.totalPrice || 0),
                      0
                    )
                  )}
                </strong>
              </div>
            </article>
          </section>

          <section className="q-panel">
            <div className="q-panel-heading">
              <div>
                <h2>Supplier Quotations</h2>
                <p>Actual quotations retrieved from the database.</p>
              </div>
              <span className="q-count">
                {filteredQuotations.length} records
              </span>
            </div>

            <div className="q-toolbar">
              <div className="q-search">
                <Search size={18} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search RFQ or vendor..."
                />
              </div>
            </div>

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
                  </tr>
                </thead>
                <tbody>
                  {filteredQuotations.map((q) => (
                    <tr key={q._id}>
                      <td>
                        <strong>{q.rfq?.rfqNumber || "—"}</strong>
                        <small>{q.rfq?.title}</small>
                      </td>
                      <td>{q.vendor?.name || q.vendor?.email || "Vendor"}</td>
                      <td>{money(q.unitPrice)}</td>
                      <td className="q-amount">{money(q.totalPrice)}</td>
                      <td>{q.deliveryDays} days</td>
                      <td><StatusBadge status={q.status} /></td>
                    </tr>
                  ))}

                  {filteredQuotations.length === 0 && (
                    <tr>
                      <td colSpan="6">
                        <div className="q-empty">
                          <strong>No quotations received yet.</strong>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="q-panel">
            <div className="q-panel-heading">
              <div>
                <h2>Compare Quotations</h2>
                <p>Select an RFQ to compare vendor prices and delivery time.</p>
              </div>
            </div>

            <div className="q-toolbar">
              <select
                className="q-filter"
                value={selectedRfqId}
                onChange={(event) => compareRfq(event.target.value)}
              >
                <option value="">Select an RFQ</option>
                {rfqs.map((rfq) => (
                  <option key={rfq._id} value={rfq._id}>
                    {rfq.rfqNumber} — {rfq.title}
                  </option>
                ))}
              </select>
            </div>

            {selectedRfq && (
              <div style={{ padding: "0 24px 15px" }}>
                **{selectedRfq.title}**
              </div>
            )}

            {comparison.length > 0 && (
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
                    {comparison.map((q) => (
                      <tr
                        key={q._id}
                        style={{
                          background:
                            Number(q.totalPrice) === lowestPrice
                              ? "#eaf8ef"
                              : "transparent",
                        }}
                      >
                        <td>
                          <strong>{q.vendor?.name || "Vendor"}</strong>
                          <small>{q.vendor?.email}</small>
                        </td>
                        <td>{money(q.unitPrice)}</td>
                        <td className="q-amount">
                          {money(q.totalPrice)}
                          {Number(q.totalPrice) === lowestPrice && (
                            <small>Lowest price</small>
                          )}
                        </td>
                        <td>{q.deliveryDays} days</td>
                        <td><StatusBadge status={q.status} /></td>
                        <td>
                          {q.status === "Submitted" && (
                            <button
                              className="q-primary-button"
                              onClick={() => selectQuotation(q._id)}
                              type="button"
                            >
                              Select
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {selectedRfqId && comparison.length === 0 && (
              <div className="q-empty">
                <strong>No submitted quotations for this RFQ.</strong>
              </div>
            )}
          </section>
        </>
      )}

      {selectedRfqId && isVendor && (
        <div
          className="q-modal-backdrop"
          onClick={() => setSelectedRfqId("")}
        >
          <section
            className="q-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="q-modal-header">
              <div>
                <span className="vb-eyebrow">
                  {editingQuotation ? "EDIT QUOTATION" : "SUBMIT QUOTATION"}
                </span>
                <h2>
                  {rfqs.find((rfq) => rfq._id === selectedRfqId)?.title ||
                    "Your Quotation"}
                </h2>
              </div>
              <button
                className="q-icon-button"
                onClick={() => setSelectedRfqId("")}
                type="button"
              >
                <X size={18} />
              </button>
            </div>

            <form className="q-form" onSubmit={handleSubmit}>
              <label>
                Unit Price (₹) *
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.unitPrice}
                  onChange={(e) =>
                    setForm({ ...form, unitPrice: e.target.value })
                  }
                />
              </label>

              <label>
                Total Price (₹) *
                <input
                  type="number"
                  min="0.01"
                  step="0.01"
                  required
                  value={form.totalPrice}
                  onChange={(e) =>
                    setForm({ ...form, totalPrice: e.target.value })
                  }
                />
              </label>

              <label>
                Delivery Days *
                <input
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={form.deliveryDays}
                  onChange={(e) =>
                    setForm({ ...form, deliveryDays: e.target.value })
                  }
                />
              </label>

              <label>
                Additional Notes
                <textarea
                  rows="4"
                  value={form.notes}
                  onChange={(e) =>
                    setForm({ ...form, notes: e.target.value })
                  }
                  placeholder="Warranty, payment terms, product details..."
                />
              </label>

              <div className="q-modal-footer">
                <button
                  type="button"
                  className="q-secondary-button"
                  onClick={() => setSelectedRfqId("")}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="q-primary-button"
                  disabled={saving}
                >
                  <Send size={16} />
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