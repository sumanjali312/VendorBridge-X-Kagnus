
import { useMemo, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  X,
  FileText,
  CalendarDays,
  Package,
  Send,
  Trash2,
  CheckCircle,
  Clock,
  Building2,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./RFQs.css";

const initialRFQs = [
  {
    id: "RFQ-2026-001",
    title: "Office Furniture Procurement",
    category: "Furniture",
    quantity: 50,
    unit: "Units",
    budget: 250000,
    deadline: "2026-11-20",
    status: "Published",
    description:
      "Procurement of office chairs, tables and storage cabinets for the new office.",
    invitedVendors: ["vendor@example.com"],
    createdAt: "2026-11-01",
  },
  {
    id: "RFQ-2026-002",
    title: "Laptop Procurement",
    category: "IT Equipment",
    quantity: 25,
    unit: "Units",
    budget: 1200000,
    deadline: "2026-11-25",
    status: "Published",
    description:
      "Requirement for business laptops with minimum 16GB RAM and 512GB SSD.",
    invitedVendors: ["vendor@example.com"],
    createdAt: "2026-11-02",
  },
  {
    id: "RFQ-2026-003",
    title: "Office Stationery",
    category: "Stationery",
    quantity: 100,
    unit: "Sets",
    budget: 50000,
    deadline: "2026-11-10",
    status: "Closed",
    description:
      "Monthly stationery supplies including notebooks, pens and printer paper.",
    invitedVendors: ["vendor@example.com"],
    createdAt: "2026-10-28",
  },
];

const emptyForm = {
  title: "",
  category: "",
  quantity: "",
  unit: "Units",
  budget: "",
  deadline: "",
  description: "",
};

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function formatDate(value) {
  if (!value) return "Not set";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function RFQs() {
  const { user } = useAuth();

  const isVendor = user?.role === "Vendor";
  const canManage = ["Admin", "Procurement Officer"].includes(user?.role);

  const [rfqs, setRfqs] = useState(initialRFQs);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showForm, setShowForm] = useState(false);
  const [selectedRFQ, setSelectedRFQ] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [quotationForm, setQuotationForm] = useState({
    amount: "",
    deliveryDays: "",
    notes: "",
  });
  const [submitted, setSubmitted] = useState([]);

  const visibleRFQs = useMemo(() => {
    return rfqs.filter((rfq) => {
      const matchesSearch =
        `${rfq.id} ${rfq.title} ${rfq.category}`
          .toLowerCase()
          .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || rfq.status === statusFilter;

      const invited =
        !isVendor ||
        rfq.invitedVendors.includes(user?.email?.toLowerCase());

      return matchesSearch && matchesStatus && invited;
    });
  }, [rfqs, search, statusFilter, isVendor, user]);

  const handleCreate = (event) => {
    event.preventDefault();

    const newRFQ = {
      ...form,
      id: `RFQ-2026-${String(rfqs.length + 1).padStart(3, "0")}`,
      quantity: Number(form.quantity),
      budget: Number(form.budget),
      status: "Draft",
      invitedVendors: [],
      createdAt: new Date().toISOString().slice(0, 10),
    };

    setRfqs((previous) => [newRFQ, ...previous]);
    setForm(emptyForm);
    setShowForm(false);
  };

  const publishRFQ = (id) => {
    setRfqs((previous) =>
      previous.map((rfq) =>
        rfq.id === id ? { ...rfq, status: "Published" } : rfq
      )
    );
  };

  const closeRFQ = (id) => {
    setRfqs((previous) =>
      previous.map((rfq) =>
        rfq.id === id ? { ...rfq, status: "Closed" } : rfq
      )
    );
  };

  const deleteRFQ = (id) => {
    if (!window.confirm("Are you sure you want to delete this RFQ?")) return;

    setRfqs((previous) => previous.filter((rfq) => rfq.id !== id));
    setSelectedRFQ(null);
  };

  const submitQuotation = (event) => {
    event.preventDefault();

    if (!selectedRFQ) return;

    setSubmitted((previous) => [
      ...previous,
      {
        rfqId: selectedRFQ.id,
        vendorEmail: user?.email,
        amount: Number(quotationForm.amount),
        deliveryDays: Number(quotationForm.deliveryDays),
        notes: quotationForm.notes,
      },
    ]);

    setQuotationForm({
      amount: "",
      deliveryDays: "",
      notes: "",
    });

    setSelectedRFQ(null);
    alert("Your quotation has been submitted successfully.");
  };

  const hasSubmitted = (rfqId) =>
    submitted.some(
      (item) =>
        item.rfqId === rfqId &&
        item.vendorEmail === user?.email
    );

  const statusClass = (status) =>
    `rfq-status rfq-status-${status.toLowerCase()}`;

  return (
    <div className="rfq-page">
      <div className="rfq-heading">
        <div>
          <span className="rfq-eyebrow">PROCUREMENT WORKSPACE</span>
          <h1>Request for Quotations</h1>
          <p>
            {isVendor
              ? "View your invited procurement requests and submit quotations."
              : "Create, manage and track procurement requests."}
          </p>
        </div>

        {canManage && (
          <button
            className="rfq-primary-button"
            onClick={() => setShowForm(true)}
          >
            <Plus size={18} />
            Create RFQ
          </button>
        )}
      </div>

      <div className="rfq-stats">
        <div className="rfq-stat-card">
          <FileText />
          <div>
            <span>Total RFQs</span>
            <strong>{rfqs.length}</strong>
          </div>
        </div>

        <div className="rfq-stat-card">
          <Send />
          <div>
            <span>Published</span>
            <strong>
              {rfqs.filter((rfq) => rfq.status === "Published").length}
            </strong>
          </div>
        </div>

        <div className="rfq-stat-card">
          <Clock />
          <div>
            <span>Drafts</span>
            <strong>
              {rfqs.filter((rfq) => rfq.status === "Draft").length}
            </strong>
          </div>
        </div>

        <div className="rfq-stat-card">
          <CheckCircle />
          <div>
            <span>Closed</span>
            <strong>
              {rfqs.filter((rfq) => rfq.status === "Closed").length}
            </strong>
          </div>
        </div>
      </div>

      <section className="rfq-panel">
        <div className="rfq-toolbar">
          <div className="rfq-search">
            <Search size={18} />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search RFQ number, title or category..."
            />
          </div>

          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Draft">Draft</option>
            <option value="Published">Published</option>
            <option value="Closed">Closed</option>
            <option value="Awarded">Awarded</option>
          </select>
        </div>

        <div className="rfq-table-wrap">
          <table className="rfq-table">
            <thead>
              <tr>
                <th>RFQ Details</th>
                <th>Category</th>
                <th>Quantity</th>
                <th>Budget</th>
                <th>Deadline</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {visibleRFQs.map((rfq) => (
                <tr key={rfq.id}>
                  <td>
                    <strong>{rfq.title}</strong>
                    <small>{rfq.id}</small>
                  </td>
                  <td>{rfq.category}</td>
                  <td>{rfq.quantity} {rfq.unit}</td>
                  <td>{formatCurrency(rfq.budget)}</td>
                  <td>{formatDate(rfq.deadline)}</td>
                  <td>
                    <span className={statusClass(rfq.status)}>
                      {rfq.status}
                    </span>
                  </td>
                  <td>
                    <div className="rfq-actions">
                      <button
                        className="rfq-icon-button"
                        title="View details"
                        onClick={() => setSelectedRFQ(rfq)}
                      >
                        <Eye size={17} />
                      </button>

                      {canManage && rfq.status === "Draft" && (
                        <button
                          className="rfq-small-button"
                          onClick={() => publishRFQ(rfq.id)}
                        >
                          Publish
                        </button>
                      )}

                      {canManage && rfq.status === "Published" && (
                        <button
                          className="rfq-small-button"
                          onClick={() => closeRFQ(rfq.id)}
                        >
                          Close
                        </button>
                      )}

                      {canManage && (
                        <button
                          className="rfq-icon-button rfq-delete-button"
                          title="Delete RFQ"
                          onClick={() => deleteRFQ(rfq.id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}

                      {isVendor && hasSubmitted(rfq.id) && (
                        <span className="rfq-submitted-label">
                          Submitted
                        </span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {visibleRFQs.length === 0 && (
                <tr>
                  <td colSpan="7">
                    <div className="rfq-empty">
                      <Package size={34} />
                      <strong>No RFQs found</strong>
                      <span>
                        {isVendor
                          ? "There are no invited RFQs matching your search."
                          : "Try another search or create a new RFQ."}
                      </span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {showForm && (
        <div className="rfq-modal-backdrop">
          <section className="rfq-modal">
            <div className="rfq-modal-heading">
              <div>
                <span className="rfq-eyebrow">NEW PROCUREMENT REQUEST</span>
                <h2>Create RFQ</h2>
              </div>
              <button
                className="rfq-icon-button"
                onClick={() => setShowForm(false)}
              >
                <X />
              </button>
            </div>

            <form onSubmit={handleCreate} className="rfq-form">
              <label>
                RFQ Title
                <input
                  required
                  value={form.title}
                  onChange={(event) =>
                    setForm({ ...form, title: event.target.value })
                  }
                  placeholder="Example: Laptop Procurement"
                />
              </label>

              <div className="rfq-form-grid">
                <label>
                  Category
                  <input
                    required
                    value={form.category}
                    onChange={(event) =>
                      setForm({ ...form, category: event.target.value })
                    }
                    placeholder="IT Equipment"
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
                  Unit
                  <select
                    value={form.unit}
                    onChange={(event) =>
                      setForm({ ...form, unit: event.target.value })
                    }
                  >
                    <option>Units</option>
                    <option>Sets</option>
                    <option>Boxes</option>
                    <option>Kg</option>
                    <option>Lots</option>
                  </select>
                </label>

                <label>
                  Estimated Budget (₹)
                  <input
                    required
                    type="number"
                    min="1"
                    value={form.budget}
                    onChange={(event) =>
                      setForm({ ...form, budget: event.target.value })
                    }
                    placeholder="50000"
                  />
                </label>

                <label className="rfq-full-field">
                  Submission Deadline
                  <input
                    required
                    type="date"
                    min={new Date().toISOString().slice(0, 10)}
                    value={form.deadline}
                    onChange={(event) =>
                      setForm({ ...form, deadline: event.target.value })
                    }
                  />
                </label>

                <label className="rfq-full-field">
                  Description and Requirements
                  <textarea
                    required
                    rows="4"
                    value={form.description}
                    onChange={(event) =>
                      setForm({ ...form, description: event.target.value })
                    }
                    placeholder="Describe the products or services required..."
                  />
                </label>
              </div>

              <div className="rfq-form-actions">
                <button
                  type="button"
                  className="rfq-secondary-button"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>
                <button type="submit" className="rfq-primary-button">
                  <Plus size={17} />
                  Save as Draft
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedRFQ && (
        <div className="rfq-modal-backdrop">
          <section className="rfq-modal">
            <div className="rfq-modal-heading">
              <div>
                <span className="rfq-eyebrow">{selectedRFQ.id}</span>
                <h2>{selectedRFQ.title}</h2>
              </div>
              <button
                className="rfq-icon-button"
                onClick={() => setSelectedRFQ(null)}
              >
                <X />
              </button>
            </div>

            <div className="rfq-details-grid">
              <div>
                <span>Category</span>
                <strong>{selectedRFQ.category}</strong>
              </div>
              <div>
                <span>Quantity</span>
                <strong>
                  {selectedRFQ.quantity} {selectedRFQ.unit}
                </strong>
              </div>
              <div>
                <span>Estimated budget</span>
                <strong>{formatCurrency(selectedRFQ.budget)}</strong>
              </div>
              <div>
                <span>Deadline</span>
                <strong>{formatDate(selectedRFQ.deadline)}</strong>
              </div>
            </div>

            <div className="rfq-description">
              <h3>Requirements</h3>
              <p>{selectedRFQ.description}</p>
            </div>

            {isVendor &&
              selectedRFQ.status === "Published" &&
              !hasSubmitted(selectedRFQ.id) && (
                <form onSubmit={submitQuotation} className="rfq-form">
                  <h3>Submit Your Quotation</h3>

                  <div className="rfq-form-grid">
                    <label>
                      Quotation Amount (₹)
                      <input
                        required
                        type="number"
                        min="1"
                        value={quotationForm.amount}
                        onChange={(event) =>
                          setQuotationForm({
                            ...quotationForm,
                            amount: event.target.value,
                          })
                        }
                        placeholder="Enter your price"
                      />
                    </label>

                    <label>
                      Delivery Time (Days)
                      <input
                        required
                        type="number"
                        min="1"
                        value={quotationForm.deliveryDays}
                        onChange={(event) =>
                          setQuotationForm({
                            ...quotationForm,
                            deliveryDays: event.target.value,
                          })
                        }
                        placeholder="Example: 15"
                      />
                    </label>

                    <label className="rfq-full-field">
                      Notes
                      <textarea
                        rows="3"
                        value={quotationForm.notes}
                        onChange={(event) =>
                          setQuotationForm({
                            ...quotationForm,
                            notes: event.target.value,
                          })
                        }
                        placeholder="Add delivery or product details..."
                      />
                    </label>
                  </div>

                  <button className="rfq-primary-button" type="submit">
                    <Send size={17} />
                    Submit Quotation
                  </button>
                </form>
              )}

            {isVendor && hasSubmitted(selectedRFQ.id) && (
              <p className="rfq-success-message">
                Your quotation has already been submitted.
              </p>
            )}

            {canManage && (
              <div className="rfq-modal-actions">
                {selectedRFQ.status === "Draft" && (
                  <button
                    className="rfq-primary-button"
                    onClick={() => {
                      publishRFQ(selectedRFQ.id);
                      setSelectedRFQ(null);
                    }}
                  >
                    Publish RFQ
                  </button>
                )}
                {selectedRFQ.status === "Published" && (
                  <button
                    className="rfq-secondary-button"
                    onClick={() => {
                      closeRFQ(selectedRFQ.id);
                      setSelectedRFQ(null);
                    }}
                  >
                    Close RFQ
                  </button>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
