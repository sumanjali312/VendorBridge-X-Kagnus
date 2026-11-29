
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  X,
  ShoppingCart,
  Clock,
  CheckCircle,
  Truck,
  RefreshCw,
  AlertCircle,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./PurchaseOrders.css";

const API_URL = "/api";

const STATUSES = [
  "Issued",
  "Partially Received",
  "Completed",
  "Cancelled",
];

const EMPTY_FORM = {
  approvalId: "",
  taxPercent: "18",
  expectedDeliveryDate: "",
  notes: "",
};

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
  return `po-status po-status-${String(status || "unknown")
    .toLowerCase()
    .replaceAll(" ", "-")}`;
}

function getVendorName(order) {
  return getName(order.vendor, "Vendor");
}

function getRfqName(order) {
  return order.rfq?.title || order.rfq?.rfqNumber || "Purchase Order";
}

function getOrderNumber(order) {
  return order.poNumber || "PO";
}

export default function PurchaseOrders() {
  const { user } = useAuth();

  const canCreate = ["Admin", "Procurement Officer"].includes(user?.role);
  const canManage = ["Admin", "Procurement Officer"].includes(user?.role);

  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updating, setUpdating] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [newStatus, setNewStatus] = useState("");

  // Load actual Purchase Orders from the backend
  const loadOrders = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await apiRequest("/purchase-orders");
      const records = getArray(data, "purchaseOrders");

      setOrders(records);
    } catch (err) {
      setError(err.message || "Unable to load purchase orders.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  // Search and status filter
  const visibleOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    return orders.filter((order) => {
      const searchableText = [
        getOrderNumber(order),
        getRfqName(order),
        getVendorName(order),
        order.status,
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchableText.includes(query);
      const matchesStatus =
        statusFilter === "All" || order.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [orders, search, statusFilter]);

  // Statistics
  const totalOrders = orders.length;
  const issuedCount = orders.filter(
    (order) => order.status === "Issued"
  ).length;
  const receivingCount = orders.filter(
    (order) => order.status === "Partially Received"
  ).length;
  const completedCount = orders.filter(
    (order) => order.status === "Completed"
  ).length;

  const totalValue = orders.reduce(
    (sum, order) => sum + Number(order.grandTotal || 0),
    0
  );

  // Create PO from an approved Approval record
  const handleCreateOrder = async (event) => {
    event.preventDefault();

    if (saving) return;

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      if (!form.approvalId.trim()) {
        throw new Error("Please enter an approved Approval ID.");
      }

      const taxPercent = Number(form.taxPercent);

      if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) {
        throw new Error("Tax percentage must be between 0 and 100.");
      }

      const body = {
        approvalId: form.approvalId.trim(),
        taxPercent,
        expectedDeliveryDate: form.expectedDeliveryDate || undefined,
        notes: form.notes.trim(),
      };

      const data = await apiRequest("/purchase-orders", {
        method: "POST",
        body: JSON.stringify(body),
      });

      setSuccess(
        data.message || "Purchase Order created successfully."
      );

      setForm(EMPTY_FORM);
      setShowForm(false);

      await loadOrders();
    } catch (err) {
      setError(err.message || "Unable to create Purchase Order.");
    } finally {
      setSaving(false);
    }
  };

  // Update PO status through the backend
  const handleStatusUpdate = async () => {
    if (!selectedOrder || !newStatus || updating) return;

    try {
      setUpdating(true);
      setError("");
      setSuccess("");

      const orderId = getId(selectedOrder);

      const data = await apiRequest(
        `/purchase-orders/${orderId}/status`,
        {
          method: "PATCH",
          body: JSON.stringify({ status: newStatus }),
        }
      );

      setSuccess(data.message || "Purchase Order status updated.");

      setSelectedOrder(null);
      await loadOrders();
    } catch (err) {
      setError(err.message || "Unable to update Purchase Order status.");
    } finally {
      setUpdating(false);
    }
  };

  // Open details and initialize status selector
  const openDetails = async (order) => {
    setSelectedOrder(order);
    setNewStatus(order.status || "Issued");

    try {
      const data = await apiRequest(
        `/purchase-orders/${getId(order)}`
      );

      const record = data.purchaseOrder || data;
      setSelectedOrder(record);
      setNewStatus(record.status || "Issued");
    } catch {
      // Keep the list record visible if the detail request fails.
    }
  };

  const closeDetails = () => {
    setSelectedOrder(null);
    setNewStatus("");
  };

  const openCreateForm = () => {
    setForm(EMPTY_FORM);
    setShowForm(true);
    setError("");
    setSuccess("");
  };

  const closeCreateForm = () => {
    if (saving) return;
    setShowForm(false);
    setForm(EMPTY_FORM);
  };

  return (
    <div className="po-page">
      <header className="po-heading">
        <div>
          <span className="po-eyebrow">PROCUREMENT WORKSPACE</span>
          <h1>Purchase Orders</h1>
          <p>
            View, generate and track purchase orders from approved quotations.
          </p>
        </div>

        <div className="po-heading-actions">
          <button
            type="button"
            className="po-secondary-button"
            onClick={loadOrders}
            disabled={loading}
          >
            <RefreshCw size={16} />
            Refresh
          </button>

          {canCreate && (
            <button
              type="button"
              className="po-primary-button"
              onClick={openCreateForm}
            >
              <Plus size={17} />
              Generate Purchase Order
            </button>
          )}
        </div>
      </header>

      {error && (
        <div className="po-message po-error">
          <AlertCircle size={18} />
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="po-message po-success">
          <CheckCircle size={18} />
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      <section className="po-stats">
        <article className="po-stat-card">
          <ShoppingCart />
          <div>
            <span>Total orders</span>
            <strong>{totalOrders}</strong>
          </div>
        </article>

        <article className="po-stat-card">
          <Clock />
          <div>
            <span>Issued</span>
            <strong>{issuedCount}</strong>
          </div>
        </article>

        <article className="po-stat-card">
          <Truck />
          <div>
            <span>Partially received</span>
            <strong>{receivingCount}</strong>
          </div>
        </article>

        <article className="po-stat-card">
          <CheckCircle />
          <div>
            <span>Completed</span>
            <strong>{completedCount}</strong>
          </div>
        </article>
      </section>

      <section className="po-value-summary">
        <span>Total Purchase Order Value</span>
        <strong>{money(totalValue)}</strong>
      </section>

      <section className="po-panel">
        <div className="po-toolbar">
          <div className="po-search">
            <Search size={18} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search PO number, RFQ or vendor..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="po-table-wrap">
          <table className="po-table">
            <thead>
              <tr>
                <th>PO Number</th>
                <th>RFQ</th>
                <th>Vendor</th>
                <th>Order Date</th>
                <th>Delivery Date</th>
                <th>Grand Total</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8">
                    <div className="po-empty">
                      <Clock size={32} />
                      <strong>Loading purchase orders...</strong>
                    </div>
                  </td>
                </tr>
              ) : visibleOrders.length === 0 ? (
                <tr>
                  <td colSpan="8">
                    <div className="po-empty">
                      <ShoppingCart size={36} />
                      <strong>No purchase orders found</strong>
                      <span>
                        Purchase Orders generated from approved requests will
                        appear here.
                      </span>
                    </div>
                  </td>
                </tr>
              ) : (
                visibleOrders.map((order) => (
                  <tr key={getId(order)}>
                    <td>
                      <strong>{getOrderNumber(order)}</strong>
                    </td>
                    <td>{getRfqName(order)}</td>
                    <td>{getVendorName(order)}</td>
                    <td>{dateText(order.orderDate)}</td>
                    <td>{dateText(order.expectedDeliveryDate)}</td>
                    <td>
                      <strong>
                        {money(order.grandTotal, order.currency || "INR")}
                      </strong>
                    </td>
                    <td>
                      <span className={statusClass(order.status)}>
                        {order.status}
                      </span>
                    </td>
                    <td>
                      <button
                        type="button"
                        className="po-view-button"
                        onClick={() => openDetails(order)}
                      >
                        <Eye size={15} />
                        View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="po-table-footer">
          Showing {visibleOrders.length} of {orders.length} purchase orders
        </div>
      </section>

      {showForm && canCreate && (
        <div className="po-modal-backdrop">
          <section className="po-modal">
            <div className="po-modal-heading">
              <div>
                <span className="po-eyebrow">APPROVED PROCUREMENT</span>
                <h2>Generate Purchase Order</h2>
                <p>
                  Enter the ID of an approved request whose RFQ has been
                  awarded.
                </p>
              </div>

              <button
                type="button"
                className="po-close-button"
                onClick={closeCreateForm}
                aria-label="Close"
              >
                <X />
              </button>
            </div>

            <form className="po-form" onSubmit={handleCreateOrder}>
              <label>
                Approved Approval ID
                <input
                  required
                  value={form.approvalId}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      approvalId: event.target.value,
                    }))
                  }
                  placeholder="Paste the approved Approval record ID"
                />
              </label>

              <div className="po-form-grid">
                <label>
                  Tax Percentage (%)
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.taxPercent}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        taxPercent: event.target.value,
                      }))
                    }
                    required
                  />
                </label>

                <label>
                  Expected Delivery Date
                  <input
                    type="date"
                    value={form.expectedDeliveryDate}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        expectedDeliveryDate: event.target.value,
                      }))
                    }
                  />
                </label>

                <label className="po-full-field">
                  Notes
                  <textarea
                    rows="4"
                    value={form.notes}
                    onChange={(event) =>
                      setForm((previous) => ({
                        ...previous,
                        notes: event.target.value,
                      }))
                    }
                    placeholder="Enter delivery instructions or order terms..."
                  />
                </label>
              </div>

              <p className="po-form-hint">
                The backend will retrieve the selected quotation, vendor and
                RFQ details. You do not need to enter them manually.
              </p>

              <div className="po-form-actions">
                <button
                  type="button"
                  className="po-secondary-button"
                  onClick={closeCreateForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="po-primary-button"
                  disabled={saving}
                >
                  <Plus size={16} />
                  {saving ? "Generating..." : "Generate PO"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedOrder && (
        <div className="po-modal-backdrop">
          <section className="po-modal">
            <div className="po-modal-heading">
              <div>
                <span className="po-eyebrow">
                  {getOrderNumber(selectedOrder)}
                </span>
                <h2>{getRfqName(selectedOrder)}</h2>
              </div>

              <button
                type="button"
                className="po-close-button"
                onClick={closeDetails}
                aria-label="Close"
              >
                <X />
              </button>
            </div>

            <div className="po-details-grid">
              <div>
                <span>Vendor</span>
                <strong>{getVendorName(selectedOrder)}</strong>
              </div>
              <div>
                <span>Order date</span>
                <strong>{dateText(selectedOrder.orderDate)}</strong>
              </div>
              <div>
                <span>Expected delivery</span>
                <strong>{dateText(selectedOrder.expectedDeliveryDate)}</strong>
              </div>
              <div>
                <span>Currency</span>
                <strong>{selectedOrder.currency || "INR"}</strong>
              </div>
              <div>
                <span>Subtotal</span>
                <strong>
                  {money(selectedOrder.subtotal, selectedOrder.currency || "INR")}
                </strong>
              </div>
              <div>
                <span>Tax ({Number(selectedOrder.taxPercent || 0)}%)</span>
                <strong>
                  {money(selectedOrder.taxAmount, selectedOrder.currency || "INR")}
                </strong>
              </div>
            </div>

            <h3 className="po-items-heading">Order items</h3>

            <div className="po-table-wrap">
              <table className="po-items-table">
                <thead>
                  <tr>
                    <th>Product</th>
                    <th>Quantity</th>
                    <th>Unit</th>
                    <th>Unit Price</th>
                    <th>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedOrder.items || []).map((item, index) => (
                    <tr key={`${item.productName}-${index}`}>
                      <td>{item.productName || "—"}</td>
                      <td>{item.quantity ?? "—"}</td>
                      <td>{item.unit || "—"}</td>
                      <td>
                        {money(item.unitPrice, selectedOrder.currency || "INR")}
                      </td>
                      <td>
                        {money(item.totalPrice, selectedOrder.currency || "INR")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="po-total-row">
              Grand Total:
              <strong>
                {money(selectedOrder.grandTotal, selectedOrder.currency || "INR")}
              </strong>
            </div>

            {selectedOrder.notes && (
              <div className="po-notes">
                <strong>Notes</strong>
                <p>{selectedOrder.notes}</p>
              </div>
            )}

            <div className="po-current-status">
              Current status:
              <span className={statusClass(selectedOrder.status)}>
                {selectedOrder.status}
              </span>
            </div>

            {canManage && !["Completed", "Cancelled"].includes(selectedOrder.status) && (
              <div className="po-status-update">
                <label htmlFor="po-new-status">Update order status</label>
                <select
                  id="po-new-status"
                  value={newStatus}
                  onChange={(event) => setNewStatus(event.target.value)}
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="po-primary-button"
                  onClick={handleStatusUpdate}
                  disabled={updating || newStatus === selectedOrder.status}
                >
                  {updating ? "Updating..." : "Save Status"}
                </button>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
