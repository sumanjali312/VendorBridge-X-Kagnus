import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  X,
  ShoppingCart,
  Clock,
  CheckCircle,
  Truck,
  Send,
  Trash2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./PurchaseOrders.css";

const initialOrders = [
  {
    id: "PO-2026-001",
    title: "Office Furniture Procurement",
    vendorName: "Modern Office Solutions",
    vendorEmail: "vendor@example.com",
    date: "2026-11-01",
    deliveryDate: "2026-11-20",
    status: "Approved",
    items: [
      { name: "Office Chairs", quantity: 30, unitPrice: 3500 },
      { name: "Office Tables", quantity: 20, unitPrice: 7000 },
    ],
    notes: "Deliver to the Bengaluru main office.",
  },
  {
    id: "PO-2026-002",
    title: "Laptop Procurement",
    vendorName: "Tech Solutions India",
    vendorEmail: "vendor@example.com",
    date: "2026-11-02",
    deliveryDate: "2026-11-25",
    status: "Pending Approval",
    items: [
      { name: "Business Laptop", quantity: 10, unitPrice: 48000 },
    ],
    notes: "Minimum 16GB RAM and 512GB SSD.",
  },
  {
    id: "PO-2026-003",
    title: "Stationery Supply",
    vendorName: "City Stationery",
    vendorEmail: "vendor@example.com",
    date: "2026-10-25",
    deliveryDate: "2026-11-05",
    status: "Sent",
    items: [
      { name: "Stationery Kit", quantity: 40, unitPrice: 1200 },
    ],
    notes: "Monthly stationery order.",
  },
];

const emptyForm = {
  title: "",
  vendorName: "",
  vendorEmail: "",
  deliveryDate: "",
  itemName: "",
  quantity: "",
  unitPrice: "",
  notes: "",
};

const statuses = [
  "All",
  "Draft",
  "Pending Approval",
  "Approved",
  "Sent",
  "Completed",
  "Cancelled",
];

function money(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function dateText(value) {
  if (!value) return "Not set";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function orderTotal(order) {
  return order.items.reduce(
    (total, item) =>
      total + Number(item.quantity) * Number(item.unitPrice),
    0
  );
}

export default function PurchaseOrders() {
  const { user } = useAuth();

  const isVendor = user?.role === "Vendor";
  const canCreate = ["Admin", "Procurement Officer"].includes(user?.role);
  const canApprove = ["Admin", "Manager/Approver"].includes(user?.role);
  const canManage = ["Admin", "Procurement Officer"].includes(user?.role);

  const [orders, setOrders] = useState(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const visibleOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesSearch =
        `${order.id} ${order.title} ${order.vendorName}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || order.status === statusFilter;

      const matchesVendor =
        !isVendor ||
        order.vendorEmail?.toLowerCase() === user?.email?.toLowerCase();

      return matchesSearch && matchesStatus && matchesVendor;
    });
  }, [orders, search, statusFilter, isVendor, user]);

  const updateStatus = (id, status) => {
    setOrders((previous) =>
      previous.map((order) =>
        order.id === id ? { ...order, status } : order
      )
    );

    setSelectedOrder((previous) =>
      previous?.id === id ? { ...previous, status } : previous
    );
  };

  const createOrder = (event) => {
    event.preventDefault();

    const newOrder = {
      id: `PO-2026-${String(orders.length + 1).padStart(3, "0")}`,
      title: form.title.trim(),
      vendorName: form.vendorName.trim(),
      vendorEmail: form.vendorEmail.trim().toLowerCase(),
      date: new Date().toISOString().slice(0, 10),
      deliveryDate: form.deliveryDate,
      status: "Draft",
      items: [
        {
          name: form.itemName.trim(),
          quantity: Number(form.quantity),
          unitPrice: Number(form.unitPrice),
        },
      ],
      notes: form.notes.trim(),
    };

    setOrders((previous) => [newOrder, ...previous]);
    setForm(emptyForm);
    setShowForm(false);
  };

  const deleteOrder = (id) => {
    if (!window.confirm("Delete this draft purchase order?")) return;

    setOrders((previous) =>
      previous.filter((order) => order.id !== id)
    );
    setSelectedOrder(null);
  };

  const statusClass = (status) =>
    `po-status po-status-${status
      .toLowerCase()
      .replaceAll(" ", "-")}`;

  const count = (status) =>
    visibleOrders.filter((order) => order.status === status).length;

  return (
    <div className="po-page">
      <header className="po-heading">
        <div>
          <span className="po-eyebrow">PROCUREMENT WORKSPACE</span>
          <h1>Purchase Orders</h1>
          <p>
            {isVendor
              ? "View purchase orders assigned to your company."
              : "Create, manage and track purchase orders."}
          </p>
        </div>

        {canCreate && (
          <button
            className="po-primary-button"
            onClick={() => setShowForm(true)}
          >
            <Plus size={18} />
            Create Purchase Order
          </button>
        )}
      </header>

      <section className="po-stats">
        <article className="po-stat-card">
          <ShoppingCart />
          <div>
            <span>Total orders</span>
            <strong>{visibleOrders.length}</strong>
          </div>
        </article>

        <article className="po-stat-card">
          <Clock />
          <div>
            <span>Pending approval</span>
            <strong>{count("Pending Approval")}</strong>
          </div>
        </article>

        <article className="po-stat-card">
          <CheckCircle />
          <div>
            <span>Approved</span>
            <strong>{count("Approved")}</strong>
          </div>
        </article>

        <article className="po-stat-card">
          <Truck />
          <div>
            <span>Completed</span>
            <strong>{count("Completed")}</strong>
          </div>
        </article>
      </section>

      <section className="po-panel">
        <div className="po-toolbar">
          <div className="po-search">
            <Search size={18} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search PO number, title or vendor..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status === "All" ? "All statuses" : status}
              </option>
            ))}
          </select>
        </div>

        <div className="po-table-wrap">
          <table className="po-table">
            <thead>
              <tr>
                <th>PO Details</th>
                <th>Vendor</th>
                <th>Order Date</th>
                <th>Delivery Date</th>
                <th>Total Amount</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {visibleOrders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <strong>{order.title}</strong>
                    <small>{order.id}</small>
                  </td>
                  <td>{order.vendorName}</td>
                  <td>{dateText(order.date)}</td>
                  <td>{dateText(order.deliveryDate)}</td>
                  <td>{money(orderTotal(order))}</td>
                  <td>
                    <span className={statusClass(order.status)}>
                      {order.status}
                    </span>
                  </td>
                  <td>
                    <button
                      className="po-view-button"
                      onClick={() => setSelectedOrder(order)}
                    >
                      <Eye size={16} />
                      View
                    </button>
                  </td>
                </tr>
              ))}

              {visibleOrders.length === 0 && (
                <tr>
                  <td colSpan="7">
                    <div className="po-empty">
                      <ShoppingCart size={36} />
                      <strong>No purchase orders found</strong>
                      <span>Try changing your search or status filter.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div className="po-modal-backdrop">
          <section className="po-modal">
            <div className="po-modal-heading">
              <div>
                <span className="po-eyebrow">NEW PROCUREMENT ORDER</span>
                <h2>Create Purchase Order</h2>
              </div>
              <button
                className="po-close-button"
                onClick={() => setShowForm(false)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>

            <form className="po-form" onSubmit={createOrder}>
              <label>
                Purchase Order Title
                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="Example: Laptop Procurement"
                />
              </label>

              <div className="po-form-grid">
                <label>
                  Vendor Name
                  <input
                    required
                    value={form.vendorName}
                    onChange={(event) =>
                      setForm({ ...form, vendorName: event.target.value })
                    }
                    placeholder="Vendor company name"
                  />
                </label>

                <label>
                  Vendor Email
                  <input
                    required
                    type="email"
                    value={form.vendorEmail}
                    onChange={(event) =>
                      setForm({ ...form, vendorEmail: event.target.value })
                    }
                    placeholder="vendor@example.com"
                  />
                </label>

                <label className="po-full-field">
                  Expected Delivery Date
                  <input
                    required
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={form.deliveryDate}
                    onChange={(event) =>
                      setForm({ ...form, deliveryDate: event.target.value })
                    }
                  />
                </label>

                <label className="po-full-field">
                  Item / Product Description
                  <input
                    required
                    value={form.itemName}
                    onChange={(event) =>
                      setForm({ ...form, itemName: event.target.value })
                    }
                    placeholder="Example: Business Laptop"
                  />
                </label>

                <label>
                  Quantity
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.quantity}
                    onChange={(event) =>
                      setForm({ ...form, quantity: event.target.value })
                    }
                    placeholder="10"
                  />
                </label>

                <label>
                  Unit Price (₹)
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.unitPrice}
                    onChange={(event) =>
                      setForm({ ...form, unitPrice: event.target.value })
                    }
                    placeholder="25000"
                  />
                </label>

                <label className="po-full-field">
                  Notes
                  <textarea
                    rows="3"
                    value={form.notes}
                    onChange={(event) =>
                      setForm({ ...form, notes: event.target.value })
                    }
                    placeholder="Delivery instructions or other terms..."
                  />
                </label>
              </div>

              {form.quantity && form.unitPrice && (
                <div className="po-total-preview">
                  Estimated total:{" "}
                  <strong>
                    {money(Number(form.quantity) * Number(form.unitPrice))}
                  </strong>
                </div>
              )}

              <div className="po-form-actions">
                <button
                  type="button"
                  className="po-secondary-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="po-primary-button">
                  <Plus size={17} />
                  Save as Draft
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
                <span className="po-eyebrow">{selectedOrder.id}</span>
                <h2>{selectedOrder.title}</h2>
              </div>
              <button
                className="po-close-button"
                onClick={() => setSelectedOrder(null)}
                aria-label="Close"
              >
                <X />
              </button>
            </div>

            <div className="po-details-grid">
              <div>
                <span>Vendor</span>
                <strong>{selectedOrder.vendorName}</strong>
              </div>
              <div>
                <span>Vendor email</span>
                <strong>{selectedOrder.vendorEmail}</strong>
              </div>
              <div>
                <span>Order date</span>
                <strong>{dateText(selectedOrder.date)}</strong>
              </div>
              <div>
                <span>Expected delivery</span>
                <strong>{dateText(selectedOrder.deliveryDate)}</strong>
              </div>
            </div>

            <h3 className="po-items-heading">Order items</h3>
            <div className="po-table-wrap">
              <table className="po-items-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Quantity</th>
                    <th>Unit price</th>
                    <th>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedOrder.items.map((item, index) => (
                    <tr key={`${item.name}-${index}`}>
                      <td>{item.name}</td>
                      <td>{item.quantity}</td>
                      <td>{money(item.unitPrice)}</td>
                      <td>{money(item.quantity * item.unitPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="po-total-row">
              Total: <strong>{money(orderTotal(selectedOrder))}</strong>
            </div>

            {selectedOrder.notes && (
              <div className="po-notes">
                <strong>Notes</strong>
                <p>{selectedOrder.notes}</p>
              </div>
            )}

            <div className="po-current-status">
              Current status:{" "}
              <span className={statusClass(selectedOrder.status)}>
                {selectedOrder.status}
              </span>
            </div>

            <div className="po-modal-actions">
              {canCreate && selectedOrder.status === "Draft" && (
                <button
                  className="po-secondary-button"
                  onClick={() =>
                    updateStatus(selectedOrder.id, "Pending Approval")
                  }
                >
                  <Send size={16} />
                  Submit for Approval
                </button>
              )}

              {canApprove &&
                selectedOrder.status === "Pending Approval" && (
                  <button
                    className="po-approve-button"
                    onClick={() =>
                      updateStatus(selectedOrder.id, "Approved")
                    }
                  >
                    <CheckCircle size={16} />
                    Approve Order
                  </button>
                )}

              {canManage && selectedOrder.status === "Approved" && (
                <button
                  className="po-primary-button"
                  onClick={() => updateStatus(selectedOrder.id, "Sent")}
                >
                  <Send size={16} />
                  Mark as Sent
                </button>
              )}

              {canManage && selectedOrder.status === "Sent" && (
                <button
                  className="po-approve-button"
                  onClick={() => updateStatus(selectedOrder.id, "Completed")}
                >
                  <CheckCircle size={16} />
                  Mark Completed
                </button>
              )}

              {canManage && selectedOrder.status === "Draft" && (
                <button
                  className="po-delete-button"
                  onClick={() => deleteOrder(selectedOrder.id)}
                >
                  <Trash2 size={16} />
                  Delete Draft
                </button>
              )}

              {canManage &&
                !["Completed", "Cancelled"].includes(selectedOrder.status) && (
                  <button
                    className="po-delete-button"
                    onClick={() => updateStatus(selectedOrder.id, "Cancelled")}
                  >
                    Cancel Order
                  </button>
                )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}