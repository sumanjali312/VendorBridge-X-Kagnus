
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  X,
  Receipt,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  CreditCard,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./Invoices.css";

const API_URL = "/api";

const emptyForm = {
  purchaseOrder: "",
  invoiceDate: new Date().toISOString().slice(0, 10),
  dueDate: "",
  notes: "",
};

const statuses = [
  "All",
  "Draft",
  "Issued",
  "Partially Paid",
  "Paid",
  "Overdue",
  "Cancelled",
];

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
    throw new Error(data.message || `Request failed (${response.status})`);
  }

  return data;
}

function getArray(data, key) {
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.[key])) return data[key];
  return [];
}

function getId(value) {
  if (!value) return "";
  if (typeof value === "string") return value;
  return value._id || value.id || "";
}

function getName(value, fallback = "—") {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  return value.name || value.companyName || value.email || fallback;
}

function money(value, currency = "INR") {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);
}

function dateText(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusClass(status) {
  return `invoice-status invoice-status-${String(status || "unknown")
    .toLowerCase()
    .replaceAll(" ", "-")}`;
}

function getInvoiceTotal(invoice) {
  return Number(invoice.totalAmount || 0);
}

function getVendorName(invoice) {
  return getName(invoice.vendor, "Vendor");
}

function getPONumber(invoice) {
  return invoice.purchaseOrder?.poNumber || "Purchase Order";
}

export default function Invoices() {
  const { user } = useAuth();

  const canCreate = ["Admin", "Procurement Officer", "Vendor"].includes(
    user?.role
  );

  const canManage = ["Admin", "Procurement Officer"].includes(user?.role);

  const [invoices, setInvoices] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [paymentSaving, setPaymentSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const [form, setForm] = useState(emptyForm);
  const [paymentAmount, setPaymentAmount] = useState("");

  // Load invoices and Purchase Orders from the backend
  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const [invoiceData, poData] = await Promise.all([
        apiRequest("/invoices"),
        apiRequest("/purchase-orders"),
      ]);

      setInvoices(getArray(invoiceData, "invoices"));
      setPurchaseOrders(getArray(poData, "purchaseOrders"));
    } catch (err) {
      setError(err.message || "Unable to load invoice data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Purchase Orders that do not already have an invoice
  const availableOrders = useMemo(() => {
    const invoicedPOIds = new Set(
      invoices.map((invoice) => getId(invoice.purchaseOrder))
    );

    return purchaseOrders.filter((order) => {
      return (
        order.status !== "Cancelled" &&
        !invoicedPOIds.has(getId(order))
      );
    });
  }, [purchaseOrders, invoices]);

  // Search and status filtering
  const visibleInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();

    return invoices.filter((invoice) => {
      const searchableText = [
        invoice.invoiceNumber,
        getVendorName(invoice),
        getPONumber(invoice),
        invoice.status,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(query);

      const matchesStatus =
        statusFilter === "All" || invoice.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [invoices, search, statusFilter]);

  // Dashboard statistics
  const stats = useMemo(() => {
    return {
      total: invoices.length,
      issued: invoices.filter((item) => item.status === "Issued").length,
      partiallyPaid: invoices.filter(
        (item) => item.status === "Partially Paid"
      ).length,
      paid: invoices.filter((item) => item.status === "Paid").length,
      overdue: invoices.filter((item) => item.status === "Overdue").length,
      outstanding: invoices.reduce(
        (sum, item) => sum + Number(item.balanceAmount || 0),
        0
      ),
    };
  }, [invoices]);

  const selectedPO = purchaseOrders.find(
    (order) => getId(order) === form.purchaseOrder
  );

  // Create invoice from a Purchase Order
  const createInvoice = async (event) => {
    event.preventDefault();

    if (saving) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (!form.purchaseOrder) {
        throw new Error("Please select a Purchase Order.");
      }

      if (!form.dueDate) {
        throw new Error("Please select an invoice due date.");
      }

      if (new Date(form.dueDate) < new Date(form.invoiceDate)) {
        throw new Error("Due date cannot be earlier than invoice date.");
      }

      const body = {
        purchaseOrder: form.purchaseOrder,
        invoiceDate: form.invoiceDate,
        dueDate: form.dueDate,
        notes: form.notes.trim(),
      };

      const data = await apiRequest("/invoices", {
        method: "POST",
        body: JSON.stringify(body),
      });

      setSuccess(data.message || "Invoice created successfully.");
      setForm(emptyForm);
      setShowForm(false);

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to create invoice.");
    } finally {
      setSaving(false);
    }
  };

  // View full invoice details from the backend
  const openInvoice = async (invoice) => {
    setSelectedInvoice(invoice);
    setPaymentAmount("");

    try {
      const data = await apiRequest(`/invoices/${getId(invoice)}`);
      setSelectedInvoice(data.invoice || invoice);
    } catch (err) {
      setError(err.message || "Unable to load invoice details.");
    }
  };

  // Record a payment through the backend
  const recordPayment = async (event) => {
    event.preventDefault();

    if (!selectedInvoice || paymentSaving) return;

    try {
      setPaymentSaving(true);
      setError("");
      setSuccess("");

      const amount = Number(paymentAmount);

      if (!Number.isFinite(amount) || amount <= 0) {
        throw new Error("Enter a valid payment amount.");
      }

      if (amount > Number(selectedInvoice.balanceAmount || 0)) {
        throw new Error("Payment cannot exceed the outstanding balance.");
      }

      const data = await apiRequest(
        `/invoices/${getId(selectedInvoice)}/payment`,
        {
          method: "PATCH",
          body: JSON.stringify({ paymentAmount: amount }),
        }
      );

      setSelectedInvoice(data.invoice || selectedInvoice);
      setPaymentAmount("");
      setSuccess(data.message || "Payment recorded successfully.");

      await loadData();

      // Refresh selected invoice after reloading the list
      const refreshed = await apiRequest(
        `/invoices/${getId(selectedInvoice)}`
      );

      setSelectedInvoice(refreshed.invoice || selectedInvoice);
    } catch (err) {
      setError(err.message || "Unable to record payment.");
    } finally {
      setPaymentSaving(false);
    }
  };

  const closeForm = () => {
    if (saving) return;
    setShowForm(false);
    setForm(emptyForm);
  };

  return (
    <div className="invoices-page">
      <header className="invoices-heading">
        <div>
          <p className="invoices-eyebrow">FINANCE WORKSPACE</p>
          <h1>Invoices</h1>
          <p>Manage vendor invoices and track payment status.</p>
        </div>

        <div className="invoice-heading-actions">
          <button
            type="button"
            className="invoice-secondary-button"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canCreate && (
            <button
              type="button"
              className="invoice-primary-button"
              onClick={() => {
                setError("");
                setSuccess("");
                setForm(emptyForm);
                setShowForm(true);
              }}
            >
              <Plus size={18} />
              Create Invoice
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="invoice-message invoice-error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="invoice-message invoice-success">
          <CheckCircle size={18} />
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <section className="invoice-stats">
        <div className="invoice-stat-card">
          <span className="invoice-stat-icon blue">
            <Receipt size={20} />
          </span>
          <div>
            <p>Total Invoices</p>
            <h2>{stats.total}</h2>
          </div>
        </div>

        <div className="invoice-stat-card">
          <span className="invoice-stat-icon orange">
            <Clock size={20} />
          </span>
          <div>
            <p>Issued</p>
            <h2>{stats.issued}</h2>
          </div>
        </div>

        <div className="invoice-stat-card">
          <span className="invoice-stat-icon blue">
            <CreditCard size={20} />
          </span>
          <div>
            <p>Partially Paid</p>
            <h2>{stats.partiallyPaid}</h2>
          </div>
        </div>

        <div className="invoice-stat-card">
          <span className="invoice-stat-icon green">
            <CheckCircle size={20} />
          </span>
          <div>
            <p>Paid</p>
            <h2>{stats.paid}</h2>
          </div>
        </div>

        <div className="invoice-stat-card">
          <span className="invoice-stat-icon red">
            <AlertCircle size={20} />
          </span>
          <div>
            <p>Overdue</p>
            <h2>{stats.overdue}</h2>
          </div>
        </div>
      </section>

      <section className="invoice-outstanding">
        <span>Total Outstanding Balance</span>
        <strong>{money(stats.outstanding)}</strong>
      </section>

      <section className="invoice-panel">
        <div className="invoice-toolbar">
          <div className="invoice-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search invoice, vendor or PO..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            aria-label="Filter invoices by status"
          >
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status === "All" ? "All statuses" : status}
              </option>
            ))}
          </select>
        </div>

        <div className="invoice-table-wrapper">
          <table className="invoice-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Vendor</th>
                <th>Purchase Order</th>
                <th>Invoice Date</th>
                <th>Due Date</th>
                <th>Total Amount</th>
                <th>Balance</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="invoice-empty">
                    Loading invoices...
                  </td>
                </tr>
              ) : visibleInvoices.length === 0 ? (
                <tr>
                  <td colSpan="9" className="invoice-empty">
                    No invoices found.
                  </td>
                </tr>
              ) : (
                visibleInvoices.map((invoice) => (
                  <tr key={getId(invoice)}>
                    <td>
                      <strong>{invoice.invoiceNumber}</strong>
                    </td>
                    <td>{getVendorName(invoice)}</td>
                    <td>{getPONumber(invoice)}</td>
                    <td>{dateText(invoice.invoiceDate)}</td>
                    <td>{dateText(invoice.dueDate)}</td>
                    <td className="invoice-amount">
                      {money(getInvoiceTotal(invoice), invoice.currency)}
                    </td>
                    <td>
                      {money(invoice.balanceAmount, invoice.currency)}
                    </td>
                    <td>
                      <span className={statusClass(invoice.status)}>
                        {invoice.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="invoice-view-button"
                        onClick={() => openInvoice(invoice)}
                        title="View invoice"
                      >
                        <Eye size={17} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div className="invoice-modal-backdrop">
          <section className="invoice-modal">
            <div className="invoice-modal-heading">
              <div>
                <h2>Create Invoice</h2>
                <p>Select a Purchase Order to generate its invoice.</p>
              </div>

              <button
                type="button"
                className="invoice-close-button"
                onClick={closeForm}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={createInvoice} className="invoice-form">
              <label>
                Purchase Order *
                <select
                  value={form.purchaseOrder}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      purchaseOrder: event.target.value,
                    }))
                  }
                  required
                >
                  <option value="">Select Purchase Order</option>

                  {availableOrders.map((order) => (
                    <option key={getId(order)} value={getId(order)}>
                      {order.poNumber} — {getName(order.vendor, "Vendor")} —{" "}
                      {money(order.grandTotal, order.currency || "INR")}
                    </option>
                  ))}
                </select>
              </label>

              {availableOrders.length === 0 && (
                <p className="invoice-form-hint">
                  No eligible Purchase Orders are available. A PO may already
                  have an invoice, or all your POs may be cancelled.
                </p>
              )}

              {selectedPO && (
                <div className="invoice-po-preview">
                  <strong>Selected Purchase Order Details</strong>
                  <p>PO: {selectedPO.poNumber}</p>
                  <p>Vendor: {getName(selectedPO.vendor, "Vendor")}</p>
                  <p>
                    Subtotal:{" "}
                    {money(selectedPO.subtotal, selectedPO.currency || "INR")}
                  </p>
                  <p>
                    Tax:{" "}
                    {money(selectedPO.taxAmount, selectedPO.currency || "INR")}
                  </p>
                  <p>
                    Grand Total:{" "}
                    <strong>
                      {money(selectedPO.grandTotal, selectedPO.currency || "INR")}
                    </strong>
                  </p>
                </div>
              )}

              <div className="invoice-form-grid">
                <label>
                  Invoice Date *
                  <input
                    type="date"
                    value={form.invoiceDate}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        invoiceDate: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Due Date *
                  <input
                    type="date"
                    value={form.dueDate}
                    min={form.invoiceDate}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        dueDate: event.target.value,
                      }))
                    }
                    required
                  />
                </label>
              </div>

              <label>
                Notes
                <textarea
                  rows="3"
                  value={form.notes}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      notes: event.target.value,
                    }))
                  }
                  placeholder="Enter invoice notes..."
                />
              </label>

              <p className="invoice-form-hint">
                Invoice number, vendor, subtotal, tax and total amount are
                generated from the selected Purchase Order by your backend.
              </p>

              <div className="invoice-form-actions">
                <button
                  type="button"
                  className="invoice-secondary-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="invoice-primary-button"
                  disabled={saving || availableOrders.length === 0}
                >
                  {saving ? "Creating..." : "Create Invoice"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedInvoice && (
        <div className="invoice-modal-backdrop">
          <section className="invoice-modal">
            <div className="invoice-modal-heading">
              <div>
                <p className="invoices-eyebrow">INVOICE DETAILS</p>
                <h2>{selectedInvoice.invoiceNumber}</h2>
                <span className={statusClass(selectedInvoice.status)}>
                  {selectedInvoice.status}
                </span>
              </div>

              <button
                type="button"
                className="invoice-close-button"
                onClick={() => setSelectedInvoice(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="invoice-details-grid">
              <div>
                <span>Vendor</span>
                <strong>{getVendorName(selectedInvoice)}</strong>
              </div>

              <div>
                <span>Purchase Order</span>
                <strong>{getPONumber(selectedInvoice)}</strong>
              </div>

              <div>
                <span>Invoice Date</span>
                <strong>{dateText(selectedInvoice.invoiceDate)}</strong>
              </div>

              <div>
                <span>Due Date</span>
                <strong>{dateText(selectedInvoice.dueDate)}</strong>
              </div>

              <div>
                <span>Subtotal</span>
                <strong>
                  {money(selectedInvoice.subtotal, selectedInvoice.currency)}
                </strong>
              </div>

              <div>
                <span>Tax</span>
                <strong>
                  {money(selectedInvoice.taxAmount, selectedInvoice.currency)}
                </strong>
              </div>

              <div>
                <span>Paid Amount</span>
                <strong>
                  {money(selectedInvoice.paidAmount, selectedInvoice.currency)}
                </strong>
              </div>

              <div>
                <span>Outstanding Balance</span>
                <strong>
                  {money(selectedInvoice.balanceAmount, selectedInvoice.currency)}
                </strong>
              </div>
            </div>

            <div className="invoice-total-box">
              <span>Total Invoice Amount</span>
              <strong>
                {money(selectedInvoice.totalAmount, selectedInvoice.currency)}
              </strong>
            </div>

            {selectedInvoice.notes && (
              <div className="invoice-description">
                <strong>Notes</strong>
                <p>{selectedInvoice.notes}</p>
              </div>
            )}

            {canManage &&
              !["Paid", "Cancelled"].includes(selectedInvoice.status) && (
                <form
                  className="invoice-payment-form"
                  onSubmit={recordPayment}
                >
                  <h3>Record Payment</h3>

                  <p>
                    Outstanding:{" "}
                    <strong>
                      {money(
                        selectedInvoice.balanceAmount,
                        selectedInvoice.currency
                      )}
                    </strong>
                  </p>

                  <label>
                    Payment Amount *
                    <input
                      type="number"
                      min="0.01"
                      max={selectedInvoice.balanceAmount}
                      step="0.01"
                      value={paymentAmount}
                      onChange={(event) =>
                        setPaymentAmount(event.target.value)
                      }
                      placeholder="Enter payment amount"
                      required
                    />
                  </label>

                  <button
                    type="submit"
                    className="invoice-paid-button"
                    disabled={paymentSaving}
                  >
                    <CheckCircle size={17} />
                    {paymentSaving ? "Saving..." : "Record Payment"}
                  </button>
                </form>
              )}
          </section>
        </div>
      )}
    </div>
  );
}
