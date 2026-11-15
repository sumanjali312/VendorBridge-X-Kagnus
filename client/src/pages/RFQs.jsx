
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Search,
  Plus,
  Eye,
  X,
  FileText,
  Send,
  Clock,
  CheckCircle,
  Package,
  Building2,
  RefreshCw,
  AlertCircle,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import {
  getRFQs,
  getActiveVendors,
  createRFQ,
  closeRFQ,
} from "../services/rfqService.js";

import "./RFQs.css";

const emptyForm = {
  title: "",
  description: "",
  deadline: "",
  items: [
    {
      productName: "",
      description: "",
      quantity: "1",
      unit: "Nos",
    },
  ],
  assignedVendors: [],
};

function formatDate(value) {
  if (!value) return "Not set";

  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getRFQNumber(rfq) {
  return rfq.rfqNumber || rfq._id;
}

function getItemSummary(rfq) {
  return (rfq.items || [])
    .map((item) => item.productName)
    .join(", ") || "No items";
}

function getQuantitySummary(rfq) {
  return (rfq.items || [])
    .map((item) => `${item.quantity} ${item.unit || ""}`)
    .join(", ");
}

function formatDeadlineInput(date) {
  const localDate = new Date(date);
  const offset = localDate.getTimezoneOffset();
  return new Date(localDate.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 10);
}

export default function RFQs() {
  const { user } = useAuth();

  const isVendor = user?.role === "Vendor";
  const canManage = ["Admin", "Procurement Officer"].includes(user?.role);

  const [rfqs, setRfqs] = useState([]);
  const [vendors, setVendors] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [closingId, setClosingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [selectedRFQ, setSelectedRFQ] = useState(null);

  const [form, setForm] = useState(emptyForm);

  const today = formatDeadlineInput(new Date());

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const rfqData = await getRFQs();
      setRfqs(Array.isArray(rfqData) ? rfqData : []);

      if (canManage) {
        const vendorData = await getActiveVendors();
        setVendors(Array.isArray(vendorData) ? vendorData : []);
      }
    } catch (err) {
      setError(err.message || "Unable to load RFQ information.");
    } finally {
      setLoading(false);
    }
  }, [canManage]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const visibleRFQs = useMemo(() => {
    return rfqs.filter((rfq) => {
      const searchText = [
        getRFQNumber(rfq),
        rfq.title,
        rfq.description,
        getItemSummary(rfq),
      ]
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || rfq.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [rfqs, search, statusFilter]);

  const publishedCount = rfqs.filter(
    (rfq) => rfq.status === "Published"
  ).length;

  const closedCount = rfqs.filter(
    (rfq) => rfq.status === "Closed"
  ).length;

  const draftCount = rfqs.filter(
    (rfq) => rfq.status === "Draft"
  ).length;

  function updateItem(index, field, value) {
    setForm((previous) => ({
      ...previous,
      items: previous.items.map((item, itemIndex) =>
        itemIndex === index
          ? { ...item, [field]: value }
          : item
      ),
    }));
  }

  function addItem() {
    setForm((previous) => ({
      ...previous,
      items: [
        ...previous.items,
        {
          productName: "",
          description: "",
          quantity: "1",
          unit: "Nos",
        },
      ],
    }));
  }

  function removeItem(index) {
    setForm((previous) => ({
      ...previous,
      items: previous.items.filter(
        (_, itemIndex) => itemIndex !== index
      ),
    }));
  }

  function toggleVendor(vendorId) {
    setForm((previous) => {
      const alreadySelected =
        previous.assignedVendors.includes(vendorId);

      return {
        ...previous,
        assignedVendors: alreadySelected
          ? previous.assignedVendors.filter(
              (id) => id !== vendorId
            )
          : [...previous.assignedVendors, vendorId],
      };
    });
  }

  async function handleCreate(event) {
    event.preventDefault();
    setError("");
    setSuccess("");

    if (!form.assignedVendors.length) {
      setError("Please select at least one active vendor.");
      return;
    }

    if (
      form.items.some(
        (item) =>
          !item.productName.trim() ||
          Number(item.quantity) <= 0 ||
          !Number.isFinite(Number(item.quantity))
      )
    ) {
      setError("Enter a valid product name and quantity for every item.");
      return;
    }

    const deadlineDate = new Date(
      `${form.deadline}T23:59:59`
    );

    if (
      !form.deadline ||
      Number.isNaN(deadlineDate.getTime()) ||
      deadlineDate <= new Date()
    ) {
      setError("Please select a future submission deadline.");
      return;
    }

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      deadline: deadlineDate.toISOString(),
      items: form.items.map((item) => ({
        productName: item.productName.trim(),
        description: item.description.trim(),
        quantity: Number(item.quantity),
        unit: item.unit,
      })),
      assignedVendors: form.assignedVendors,
    };

    setSaving(true);

    try {
      const result = await createRFQ(payload);

      setRfqs((previous) => [
        result.rfq,
        ...previous.filter(
          (item) => item._id !== result.rfq?._id
        ),
      ]);

      setForm(emptyForm);
      setShowForm(false);
      setSuccess("RFQ created and published successfully.");

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to create RFQ.");
    } finally {
      setSaving(false);
    }
  }

  async function handleClose(rfq) {
    const confirmed = window.confirm(
      `Are you sure you want to close ${getRFQNumber(rfq)}?`
    );

    if (!confirmed) return;

    setClosingId(rfq._id);
    setError("");
    setSuccess("");

    try {
      await closeRFQ(rfq._id);

      setSuccess("RFQ closed successfully.");
      setSelectedRFQ(null);

      await loadData();
    } catch (err) {
      setError(err.message || "Unable to close RFQ.");
    } finally {
      setClosingId(null);
    }
  }

  const statusClass = (status) =>
    `rfq-status rfq-status-${(status || "draft").toLowerCase()}`;

  return (
    <div className="rfq-page">
      <div className="rfq-heading">
        <div>
          <span className="rfq-eyebrow">
            PROCUREMENT WORKSPACE
          </span>

          <h1>Request for Quotations</h1>

          <p>
            {isVendor
              ? "View your assigned procurement requests."
              : "Create, assign and track procurement requests."}
          </p>
        </div>

        <div className="rfq-heading-actions">
          <button
            className="rfq-secondary-button"
            type="button"
            onClick={loadData}
            disabled={loading}
          >
            <RefreshCw size={17} />
            Refresh
          </button>

          {canManage && (
            <button
              className="rfq-primary-button"
              type="button"
              onClick={() => {
                setError("");
                setForm(emptyForm);
                setShowForm(true);
              }}
            >
              <Plus size={18} />
              Create RFQ
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rfq-alert rfq-alert-error">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {success && (
        <div className="rfq-alert rfq-alert-success">
          <CheckCircle size={18} />
          {success}
        </div>
      )}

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
            <strong>{publishedCount}</strong>
          </div>
        </div>

        <div className="rfq-stat-card">
          <Clock />
          <div>
            <span>Drafts</span>
            <strong>{draftCount}</strong>
          </div>
        </div>

        <div className="rfq-stat-card">
          <CheckCircle />
          <div>
            <span>Closed</span>
            <strong>{closedCount}</strong>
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
              placeholder="Search RFQ number, title or product..."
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
            <option value="Cancelled">Cancelled</option>
            <option value="Awarded">Awarded</option>
          </select>
        </div>

        <div className="rfq-table-wrap">
          <table className="rfq-table">
            <thead>
              <tr>
                <th>RFQ Details</th>
                <th>Products / Services</th>
                <th>Quantity</th>
                {!isVendor && <th>Assigned Vendors</th>}
                <th>Deadline</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={isVendor ? 6 : 7}>
                    <div className="rfq-empty">
                      <RefreshCw size={28} />
                      <strong>Loading RFQs...</strong>
                    </div>
                  </td>
                </tr>
              ) : visibleRFQs.map((rfq) => (
                <tr key={rfq._id}>
                  <td>
                    <strong>{rfq.title}</strong>
                    <small>{getRFQNumber(rfq)}</small>
                  </td>

                  <td>{getItemSummary(rfq)}</td>

                  <td>{getQuantitySummary(rfq)}</td>

                  {!isVendor && (
                    <td>
                      <Building2 size={14} />
                      {" "}{rfq.assignedVendors?.length || 0}
                    </td>
                  )}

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
                        type="button"
                        title="View details"
                        onClick={() => setSelectedRFQ(rfq)}
                      >
                        <Eye size={17} />
                      </button>

                      {canManage && rfq.status === "Published" && (
                        <button
                          className="rfq-small-button"
                          type="button"
                          disabled={closingId === rfq._id}
                          onClick={() => handleClose(rfq)}
                        >
                          {closingId === rfq._id
                            ? "Closing..."
                            : "Close"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && visibleRFQs.length === 0 && (
                <tr>
                  <td colSpan={isVendor ? 6 : 7}>
                    <div className="rfq-empty">
                      <Package size={34} />
                      <strong>No RFQs found</strong>
                      <span>
                        {isVendor
                          ? "No procurement requests have been assigned to your vendor account."
                          : "Create a new RFQ or change your search filters."}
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
          <section className="rfq-modal rfq-create-modal">
            <div className="rfq-modal-heading">
              <div>
                <span className="rfq-eyebrow">
                  NEW PROCUREMENT REQUEST
                </span>
                <h2>Create RFQ</h2>
              </div>

              <button
                className="rfq-icon-button"
                type="button"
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
                  maxLength={150}
                  value={form.title}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      title: event.target.value,
                    })
                  }
                  placeholder="Example: Laptop Procurement"
                />
              </label>

              <label>
                Description and Requirements
                <textarea
                  required
                  rows="3"
                  value={form.description}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      description: event.target.value,
                    })
                  }
                  placeholder="Describe the procurement requirements..."
                />
              </label>

              <label>
                Submission Deadline
                <input
                  required
                  type="date"
                  min={today}
                  value={form.deadline}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      deadline: event.target.value,
                    })
                  }
                />
              </label>

              <div className="rfq-items-heading">
                <h3>Product / Service Details</h3>

                <button
                  type="button"
                  className="rfq-small-button"
                  onClick={addItem}
                >
                  <Plus size={15} />
                  Add item
                </button>
              </div>

              {form.items.map((item, index) => (
                <div className="rfq-item-card" key={index}>
                  <div className="rfq-item-heading">
                    <strong>Item {index + 1}</strong>

                    {form.items.length > 1 && (
                      <button
                        type="button"
                        className="rfq-icon-button"
                        onClick={() => removeItem(index)}
                        title="Remove item"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>

                  <label>
                    Product / Service Name
                    <input
                      required
                      value={item.productName}
                      onChange={(event) =>
                        updateItem(
                          index,
                          "productName",
                          event.target.value
                        )
                      }
                      placeholder="Example: Business Laptop"
                    />
                  </label>

                  <div className="rfq-form-grid">
                    <label>
                      Quantity
                      <input
                        required
                        type="number"
                        min="1"
                        step="1"
                        value={item.quantity}
                        onChange={(event) =>
                          updateItem(
                            index,
                            "quantity",
                            event.target.value
                          )
                        }
                      />
                    </label>

                    <label>
                      Unit
                      <select
                        value={item.unit}
                        onChange={(event) =>
                          updateItem(index, "unit", event.target.value)
                        }
                      >
                        <option value="Nos">Nos</option>
                        <option value="Units">Units</option>
                        <option value="Sets">Sets</option>
                        <option value="Boxes">Boxes</option>
                        <option value="Kg">Kg</option>
                        <option value="Hours">Hours</option>
                        <option value="Lots">Lots</option>
                      </select>
                    </label>

                    <label className="rfq-full-field">
                      Item Description
                      <textarea
                        rows="2"
                        value={item.description}
                        onChange={(event) =>
                          updateItem(
                            index,
                            "description",
                            event.target.value
                          )
                        }
                        placeholder="Specifications or item details..."
                      />
                    </label>
                  </div>
                </div>
              ))}

              <div className="rfq-vendor-selection">
                <h3>Assign Vendors</h3>

                <p>
                  Select the active vendors who should receive this RFQ.
                </p>

                {vendors.length === 0 ? (
                  <div className="rfq-empty">
                    <Building2 size={26} />
                    <strong>No active vendors available</strong>
                    <span>
                      Activate vendors in Vendor Management before creating
                      this RFQ.
                    </span>
                  </div>
                ) : (
                  <div className="rfq-vendor-list">
                    {vendors.map((vendor) => (
                      <label
                        className="rfq-vendor-option"
                        key={vendor._id}
                      >
                        <input
                          type="checkbox"
                          checked={form.assignedVendors.includes(
                            vendor._id
                          )}
                          onChange={() => toggleVendor(vendor._id)}
                        />

                        <span>
                          <strong>{vendor.name}</strong>
                          <small>
                            {vendor.category} · {vendor.email || "No email"}
                          </small>
                        </span>
                      </label>
                    ))}
                  </div>
                )}

                <small>
                  Selected vendors: {form.assignedVendors.length}
                </small>
              </div>

              <div className="rfq-form-actions">
                <button
                  type="button"
                  className="rfq-secondary-button"
                  disabled={saving}
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rfq-primary-button"
                  disabled={saving || vendors.length === 0}
                >
                  <Send size={17} />
                  {saving ? "Creating..." : "Create and Publish RFQ"}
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
                <span className="rfq-eyebrow">
                  {getRFQNumber(selectedRFQ)}
                </span>
                <h2>{selectedRFQ.title}</h2>
              </div>

              <button
                className="rfq-icon-button"
                type="button"
                onClick={() => setSelectedRFQ(null)}
              >
                <X />
              </button>
            </div>

            <div className="rfq-details-grid">
              <div>
                <span>Status</span>
                <strong>{selectedRFQ.status}</strong>
              </div>

              <div>
                <span>Deadline</span>
                <strong>{formatDate(selectedRFQ.deadline)}</strong>
              </div>

              <div>
                <span>Number of Items</span>
                <strong>{selectedRFQ.items?.length || 0}</strong>
              </div>

              <div>
                <span>Assigned Vendors</span>
                <strong>
                  {selectedRFQ.assignedVendors?.length || 0}
                </strong>
              </div>
            </div>

            <div className="rfq-description">
              <h3>Requirements</h3>
              <p>{selectedRFQ.description}</p>
            </div>

            <div className="rfq-description">
              <h3>Product / Service Items</h3>

              {(selectedRFQ.items || []).map((item, index) => (
                <div className="rfq-detail-item" key={item._id || index}>
                  <strong>
                    {index + 1}. {item.productName}
                  </strong>
                  <p>
                    Quantity: {item.quantity} {item.unit}
                  </p>
                  {item.description && <p>{item.description}</p>}
                </div>
              ))}
            </div>

            {!isVendor && (
              <div className="rfq-description">
                <h3>Assigned Vendors</h3>

                {(selectedRFQ.assignedVendors || []).map((vendor) => (
                  <p key={vendor._id}>
                    <Building2 size={14} /> {vendor.name} – {vendor.email}
                  </p>
                ))}
              </div>
            )}

            {canManage && selectedRFQ.status === "Published" && (
              <div className="rfq-modal-actions">
                <button
                  className="rfq-secondary-button"
                  type="button"
                  onClick={() => handleClose(selectedRFQ)}
                  disabled={closingId === selectedRFQ._id}
                >
                  Close RFQ
                </button>
              </div>
            )}

            {isVendor && (
              <div className="rfq-success-message">
                <Clock size={17} />
                Quotation submission is available in the Quotations module.
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
