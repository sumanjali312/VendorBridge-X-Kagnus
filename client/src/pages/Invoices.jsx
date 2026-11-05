import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  X,
  Receipt,
  Clock,
  CheckCircle,
  AlertCircle,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./Invoices.css";

const initialInvoices = [
  {
    id: "INV-2026-001",
    invoiceNumber: "MS-2026-101",
    title: "Office Furniture Supply",
    vendorName: "Modern Office Solutions",
    vendorEmail: "vendor@example.com",
    purchaseOrder: "PO-2026-001",
    invoiceDate: "2026-11-01",
    dueDate: "2026-11-15",
    amount: 245000,
    tax: 44100,
    status: "Pending",
    description: "Invoice for office chairs and tables.",
    createdAt: "2026-11-01",
  },
  {
    id: "INV-2026-002",
    invoiceNumber: "TS-2026-205",
    title: "Laptop Supply",
    vendorName: "Tech Solutions India",
    vendorEmail: "vendor@example.com",
    purchaseOrder: "PO-2026-002",
    invoiceDate: "2026-11-02",
    dueDate: "2026-11-20",
    amount: 480000,
    tax: 86400,
    status: "Paid",
    description: "Invoice for business laptops.",
    createdAt: "2026-11-02",
  },
  {
    id: "INV-2026-003",
    invoiceNumber: "CS-2026-310",
    title: "Stationery Supply",
    vendorName: "City Stationery",
    vendorEmail: "vendor@example.com",
    purchaseOrder: "PO-2026-003",
    invoiceDate: "2026-10-20",
    dueDate: "2026-10-30",
    amount: 48000,
    tax: 8640,
    status: "Overdue",
    description: "Invoice for stationery materials.",
    createdAt: "2026-10-20",
  },
];

const emptyForm = {
  invoiceNumber: "",
  title: "",
  vendorName: "",
  vendorEmail: "",
  purchaseOrder: "",
  invoiceDate: "",
  dueDate: "",
  amount: "",
  tax: "",
  description: "",
};

const statuses = ["All", "Pending", "Paid", "Overdue", "Cancelled"];

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value || 0));
}

function dateText(value) {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function invoiceTotal(invoice) {
  return Number(invoice.amount || 0) + Number(invoice.tax || 0);
}

function statusClass(status) {
  return `invoice-status invoice-status-${status
    .toLowerCase()
    .replaceAll(" ", "-")}`;
}

export default function Invoices() {
  const { user } = useAuth();

  const [invoices, setInvoices] = useState(initialInvoices);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");

  const isVendor = user?.role === "Vendor";
  const canCreate = ["Admin", "Procurement Officer"].includes(user?.role);
  const canManage = ["Admin", "Procurement Officer"].includes(user?.role);

  const visibleInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const matchesVendor =
        !isVendor ||
        invoice.vendorEmail?.toLowerCase() === user?.email?.toLowerCase();

      const searchText = search.toLowerCase();

      const matchesSearch = [
        invoice.id,
        invoice.invoiceNumber,
        invoice.title,
        invoice.vendorName,
        invoice.purchaseOrder,
      ]
        .join(" ")
        .toLowerCase()
        .includes(searchText);

      const matchesStatus =
        statusFilter === "All" || invoice.status === statusFilter;

      return matchesVendor && matchesSearch && matchesStatus;
    });
  }, [invoices, search, statusFilter, isVendor, user]);

  const stats = useMemo(() => {
    const records = invoices.filter((invoice) => {
      return (
        !isVendor ||
        invoice.vendorEmail?.toLowerCase() === user?.email?.toLowerCase()
      );
    });

    return {
      total: records.length,
      pending: records.filter((item) => item.status === "Pending").length,
      paid: records.filter((item) => item.status === "Paid").length,
      overdue: records.filter((item) => item.status === "Overdue").length,
    };
  }, [invoices, isVendor, user]);

  function updateForm(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  }

  function createInvoice(event) {
    event.preventDefault();
    setError("");

    if (
      !form.invoiceNumber.trim() ||
      !form.title.trim() ||
      !form.vendorName.trim() ||
      !form.vendorEmail.trim() ||
      !form.invoiceDate ||
      !form.dueDate ||
      !form.amount
    ) {
      setError("Please complete all required fields.");
      return;
    }

    if (new Date(form.dueDate) < new Date(form.invoiceDate)) {
      setError("Due date cannot be earlier than the invoice date.");
      return;
    }

    if (Number(form.amount) <= 0 || Number(form.tax || 0) < 0) {
      setError("Enter a valid amount and tax.");
      return;
    }

    const duplicate = invoices.some(
      (item) =>
        item.invoiceNumber.toLowerCase() ===
        form.invoiceNumber.trim().toLowerCase()
    );

    if (duplicate) {
      setError("This invoice number already exists.");
      return;
    }

    const newInvoice = {
      ...form,
      id: `INV-${Date.now()}`,
      amount: Number(form.amount),
      tax: Number(form.tax || 0),
      status: "Pending",
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setInvoices((previous) => [newInvoice, ...previous]);
    setForm(emptyForm);
    setShowForm(false);
  }

  function updateStatus(invoiceId, newStatus) {
    setInvoices((previous) =>
      previous.map((invoice) =>
        invoice.id === invoiceId
          ? { ...invoice, status: newStatus }
          : invoice
      )
    );

    setSelectedInvoice((previous) =>
      previous?.id === invoiceId
        ? { ...previous, status: newStatus }
        : previous
    );
  }

  function deleteInvoice(invoice) {
    if (!window.confirm(`Delete invoice ${invoice.invoiceNumber}?`)) return;

    setInvoices((previous) =>
      previous.filter((item) => item.id !== invoice.id)
    );
    setSelectedInvoice(null);
  }

  return (
    <div className="invoices-page">
      <div className="invoices-heading">
        <div>
          <p className="invoices-eyebrow">FINANCE WORKSPACE</p>
          <h1>Invoices</h1>
          <p>Manage vendor invoices and track payment status.</p>
        </div>

        {canCreate && (
          <button
            className="invoice-primary-button"
            onClick={() => {
              setError("");
              setShowForm(true);
            }}
          >
            <Plus size={18} />
            Create Invoice
          </button>
        )}
      </div>

      <div className="invoice-stats">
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
            <p>Pending</p>
            <h2>{stats.pending}</h2>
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
      </div>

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
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {visibleInvoices.map((invoice) => (
                <tr key={invoice.id}>
                  <td>
                    <strong>{invoice.invoiceNumber}</strong>
                    <span className="invoice-subtext">{invoice.title}</span>
                  </td>
                  <td>{invoice.vendorName}</td>
                  <td>{invoice.purchaseOrder || "—"}</td>
                  <td>{dateText(invoice.invoiceDate)}</td>
                  <td>{dateText(invoice.dueDate)}</td>
                  <td className="invoice-amount">
                    {money(invoiceTotal(invoice))}
                  </td>
                  <td>
                    <span className={statusClass(invoice.status)}>
                      {invoice.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="invoice-view-button"
                      onClick={() => setSelectedInvoice(invoice)}
                      title="View invoice"
                    >
                      <Eye size={17} />
                    </button>
                  </td>
                </tr>
              ))}

              {visibleInvoices.length === 0 && (
                <tr>
                  <td colSpan="8" className="invoice-empty">
                    No invoices found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div
          className="invoice-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <section className="invoice-modal">
            <div className="invoice-modal-heading">
              <div>
                <h2>Create Invoice</h2>
                <p>Enter the vendor invoice information.</p>
              </div>
              <button
                className="invoice-close-button"
                onClick={() => setShowForm(false)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={createInvoice} className="invoice-form">
              <div className="invoice-form-grid">
                <label>
                  Invoice Number *
                  <input
                    name="invoiceNumber"
                    value={form.invoiceNumber}
                    onChange={updateForm}
                    placeholder="e.g. INV-2026-004"
                    required
                  />
                </label>

                <label>
                  Invoice Title *
                  <input
                    name="title"
                    value={form.title}
                    onChange={updateForm}
                    placeholder="Enter invoice title"
                    required
                  />
                </label>

                <label>
                  Vendor Name *
                  <input
                    name="vendorName"
                    value={form.vendorName}
                    onChange={updateForm}
                    placeholder="Vendor name"
                    required
                  />
                </label>

                <label>
                  Vendor Email *
                  <input
                    type="email"
                    name="vendorEmail"
                    value={form.vendorEmail}
                    onChange={updateForm}
                    placeholder="vendor@example.com"
                    required
                  />
                </label>

                <label>
                  Purchase Order Number
                  <input
                    name="purchaseOrder"
                    value={form.purchaseOrder}
                    onChange={updateForm}
                    placeholder="e.g. PO-2026-001"
                  />
                </label>

                <label>
                  Invoice Date *
                  <input
                    type="date"
                    name="invoiceDate"
                    value={form.invoiceDate}
                    onChange={updateForm}
                    required
                  />
                </label>

                <label>
                  Due Date *
                  <input
                    type="date"
                    name="dueDate"
                    value={form.dueDate}
                    onChange={updateForm}
                    required
                  />
                </label>

                <label>
                  Amount before tax (₹) *
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    name="amount"
                    value={form.amount}
                    onChange={updateForm}
                    placeholder="0.00"
                    required
                  />
                </label>

                <label>
                  Tax (₹)
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    name="tax"
                    value={form.tax}
                    onChange={updateForm}
                    placeholder="0.00"
                  />
                </label>
              </div>

              <label>
                Description
                <textarea
                  name="description"
                  value={form.description}
                  onChange={updateForm}
                  placeholder="Invoice details..."
                  rows="3"
                />
              </label>

              {error && <p className="invoice-form-error">{error}</p>}

              <div className="invoice-form-actions">
                <button
                  type="button"
                  className="invoice-secondary-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="invoice-primary-button">
                  Create Invoice
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedInvoice && (
        <div
          className="invoice-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedInvoice(null);
            }
          }}
        >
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
                className="invoice-close-button"
                onClick={() => setSelectedInvoice(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="invoice-details-grid">
              <div>
                <span>Invoice Title</span>
                <strong>{selectedInvoice.title}</strong>
              </div>
              <div>
                <span>Vendor</span>
                <strong>{selectedInvoice.vendorName}</strong>
              </div>
              <div>
                <span>Vendor Email</span>
                <strong>{selectedInvoice.vendorEmail}</strong>
              </div>
              <div>
                <span>Purchase Order</span>
                <strong>{selectedInvoice.purchaseOrder || "—"}</strong>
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
                <span>Amount</span>
                <strong>{money(selectedInvoice.amount)}</strong>
              </div>
              <div>
                <span>Tax</span>
                <strong>{money(selectedInvoice.tax)}</strong>
              </div>
            </div>

            <div className="invoice-total-box">
              <span>Total Invoice Amount</span>
              <strong>{money(invoiceTotal(selectedInvoice))}</strong>
            </div>

            {selectedInvoice.description && (
              <div className="invoice-description">
                <strong>Description</strong>
                <p>{selectedInvoice.description}</p>
              </div>
            )}

            {canManage && (
              <div className="invoice-detail-actions">
                {selectedInvoice.status === "Pending" && (
                  <>
                    <button
                      className="invoice-paid-button"
                      onClick={() =>
                        updateStatus(selectedInvoice.id, "Paid")
                      }
                    >
                      <CheckCircle size={17} />
                      Mark as Paid
                    </button>

                    <button
                      className="invoice-overdue-button"
                      onClick={() =>
                        updateStatus(selectedInvoice.id, "Overdue")
                      }
                    >
                      <Clock size={17} />
                      Mark Overdue
                    </button>
                  </>
                )}

                {selectedInvoice.status !== "Paid" &&
                  selectedInvoice.status !== "Cancelled" && (
                    <button
                      className="invoice-secondary-button"
                      onClick={() =>
                        updateStatus(selectedInvoice.id, "Cancelled")
                      }
                    >
                      Cancel Invoice
                    </button>
                  )}

                <button
                  className="invoice-delete-button"
                  onClick={() => deleteInvoice(selectedInvoice)}
                >
                  <Trash2 size={17} />
                  Delete
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}