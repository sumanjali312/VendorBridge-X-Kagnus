import { useMemo, useState } from "react";
import {
  Search,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Eye,
  Check,
  X,
  Building2,
  CalendarDays,
  IndianRupee,
  Send,
  Download,
  Filter,
  ArrowUpDown,
  PackageCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./Quotations.css";

const initialQuotations = [
  {
    id: "QUO-2026-001",
    rfq: "RFQ-2026-001",
    title: "Office Furniture Procurement",
    vendor: "Modern Office Solutions",
    vendorEmail: "sales@modernoffice.example",
    amount: 185000,
    delivery: "15 days",
    submitted: "04 Nov 2026",
    validUntil: "30 Nov 2026",
    status: "Pending",
    notes: "Includes desks, chairs and storage cabinets.",
  },
  {
    id: "QUO-2026-002",
    rfq: "RFQ-2026-001",
    title: "Office Furniture Procurement",
    vendor: "City Furnishings",
    vendorEmail: "contact@cityfurnishings.example",
    amount: 172500,
    delivery: "20 days",
    submitted: "03 Nov 2026",
    validUntil: "25 Nov 2026",
    status: "Pending",
    notes: "Includes installation and one-year warranty.",
  },
  {
    id: "QUO-2026-003",
    rfq: "RFQ-2026-002",
    title: "Computer Equipment",
    vendor: "TechWorld Supplies",
    vendorEmail: "orders@techworld.example",
    amount: 425000,
    delivery: "10 days",
    submitted: "02 Nov 2026",
    validUntil: "20 Nov 2026",
    status: "Approved",
    notes: "Laptop and monitor supply with warranty.",
  },
  {
    id: "QUO-2026-004",
    rfq: "RFQ-2026-003",
    title: "Printer and Accessories",
    vendor: "Print Solutions India",
    vendorEmail: "info@printsolutions.example",
    amount: 78000,
    delivery: "7 days",
    submitted: "01 Nov 2026",
    validUntil: "18 Nov 2026",
    status: "Rejected",
    notes: "Printer supply with maintenance support.",
  },
];

const invitedRfqs = [
  {
    id: "RFQ-2026-001",
    title: "Office Furniture Procurement",
    category: "Furniture",
    description: "Supply of office desks, chairs and storage cabinets.",
    deadline: "15 Nov 2026",
    deliveryLocation: "Bengaluru",
    budget: 200000,
  },
  {
    id: "RFQ-2026-004",
    title: "Office Stationery",
    category: "Office Supplies",
    description: "Supply of notebooks, pens, paper and other stationery.",
    deadline: "18 Nov 2026",
    deliveryLocation: "Bengaluru",
    budget: 50000,
  },
];

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(value) || 0);
}

function StatusBadge({ status }) {
  const className = status.toLowerCase().replaceAll(" ", "-");

  return (
    <span className={`q-status q-status-${className}`}>
      {status}
    </span>
  );
}

export default function Quotations() {
  const { user } = useAuth();
  const isVendor = user?.role === "Vendor";

  const [quotations, setQuotations] = useState(initialQuotations);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedQuotation, setSelectedQuotation] = useState(null);
  const [selectedRfq, setSelectedRfq] = useState(null);
  const [activeTab, setActiveTab] = useState("All");

  const [form, setForm] = useState({
    amount: "",
    delivery: "",
    validUntil: "",
    notes: "",
  });

  const [message, setMessage] = useState("");

  const filteredQuotations = useMemo(() => {
    return quotations.filter((quotation) => {
      const matchesSearch = [
        quotation.id,
        quotation.rfq,
        quotation.title,
        quotation.vendor,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesStatus =
        statusFilter === "All" || quotation.status === statusFilter;

      const matchesTab =
        activeTab === "All" ||
        (activeTab === "Pending" && quotation.status === "Pending") ||
        (activeTab === "Approved" && quotation.status === "Approved") ||
        (activeTab === "Rejected" && quotation.status === "Rejected");

      return matchesSearch && matchesStatus && matchesTab;
    });
  }, [quotations, search, statusFilter, activeTab]);

  const updateStatus = (id, status) => {
    setQuotations((current) =>
      current.map((quotation) =>
        quotation.id === id ? { ...quotation, status } : quotation
      )
    );

    setSelectedQuotation((current) =>
      current?.id === id ? { ...current, status } : current
    );

    setMessage(`Quotation ${status.toLowerCase()} successfully.`);
  };

  const submitQuotation = (event) => {
    event.preventDefault();

    if (
      !form.amount ||
      Number(form.amount) <= 0 ||
      !form.delivery ||
      !form.validUntil
    ) {
      setMessage("Please complete all required quotation fields.");
      return;
    }

    const newQuotation = {
      id: `QUO-2026-${String(quotations.length + 1).padStart(3, "0")}`,
      rfq: selectedRfq.id,
      title: selectedRfq.title,
      vendor: user?.name || "My Vendor Account",
      vendorEmail: user?.email || "",
      amount: Number(form.amount),
      delivery: form.delivery,
      submitted: new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      }),
      validUntil: form.validUntil,
      status: "Pending",
      notes: form.notes,
    };

    setQuotations((current) => [newQuotation, ...current]);
    setSelectedRfq(null);
    setForm({
      amount: "",
      delivery: "",
      validUntil: "",
      notes: "",
    });
    setMessage("Your quotation has been submitted successfully.");
  };

  const pendingCount = quotations.filter(
    (item) => item.status === "Pending"
  ).length;

  const approvedCount = quotations.filter(
    (item) => item.status === "Approved"
  ).length;

  const rejectedCount = quotations.filter(
    (item) => item.status === "Rejected"
  ).length;

  const totalValue = quotations.reduce(
    (total, item) => total + item.amount,
    0
  );

  return (
    <div className="vb-page q-page">
      <section className="vb-welcome q-welcome">
        <div>
          <div className="vb-eyebrow">PROCUREMENT WORKSPACE</div>
          <h1>{isVendor ? "My Quotations" : "Quotations"}</h1>
          <p>
            {isVendor
              ? "View invited requests and submit your supplier quotations."
              : "Review, compare and manage supplier quotations."}
          </p>
        </div>
      </section>

      {message && (
        <div className="q-message">
          <span>{message}</span>
          <button onClick={() => setMessage("")} aria-label="Dismiss message">
            <X size={17} />
          </button>
        </div>
      )}

      {isVendor ? (
        <VendorQuotationView
          quotations={quotations.filter(
            (item) => item.vendorEmail === user?.email
          )}
          onSelectRfq={setSelectedRfq}
        />
      ) : (
        <>
          <section className="q-stat-grid">
            <StatCard
              icon={FileText}
              label="Total Quotations"
              value={quotations.length}
              tone="blue"
            />
            <StatCard
              icon={Clock}
              label="Pending Review"
              value={pendingCount}
              tone="orange"
            />
            <StatCard
              icon={CheckCircle2}
              label="Approved"
              value={approvedCount}
              tone="green"
            />
            <StatCard
              icon={IndianRupee}
              label="Total Quotation Value"
              value={formatCurrency(totalValue)}
              tone="purple"
            />
          </section>

          <section className="q-panel">
            <div className="q-panel-heading">
              <div>
                <h2>Supplier Quotations</h2>
                <p>Review and manage quotations received from vendors.</p>
              </div>
              <span className="q-count">{quotations.length} records</span>
            </div>

            <div className="q-toolbar">
              <div className="q-search">
                <Search size={18} />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search quotation, RFQ or vendor..."
                />
              </div>

              <div className="q-filter">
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
              </div>
            </div>

            <div className="q-tabs">
              {["All", "Pending", "Approved", "Rejected"].map((tab) => (
                <button
                  key={tab}
                  className={activeTab === tab ? "active" : ""}
                  onClick={() => setActiveTab(tab)}
                >
                  {tab}
                  {tab === "Pending" && (
                    <span>{pendingCount}</span>
                  )}
                </button>
              ))}
            </div>

            <div className="q-table-wrap">
              <table className="q-table">
                <thead>
                  <tr>
                    <th>Quotation ID</th>
                    <th>RFQ / Project</th>
                    <th>Vendor</th>
                    <th>Amount</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredQuotations.map((quotation) => (
                    <tr key={quotation.id}>
                      <td>
                        <strong>{quotation.id}</strong>
                      </td>
                      <td>
                        <strong>{quotation.rfq}</strong>
                        <small>{quotation.title}</small>
                      </td>
                      <td>
                        <div className="q-vendor-cell">
                          <span className="q-vendor-icon">
                            <Building2 size={17} />
                          </span>
                          <span>{quotation.vendor}</span>
                        </div>
                      </td>
                      <td className="q-amount">
                        {formatCurrency(quotation.amount)}
                      </td>
                      <td>{quotation.submitted}</td>
                      <td>
                        <StatusBadge status={quotation.status} />
                      </td>
                      <td>
                        <div className="q-actions">
                          <button
                            className="q-icon-button"
                            title="View quotation"
                            onClick={() => setSelectedQuotation(quotation)}
                          >
                            <Eye size={17} />
                          </button>

                          {quotation.status === "Pending" && (
                            <>
                              <button
                                className="q-icon-button q-approve"
                                title="Approve quotation"
                                onClick={() =>
                                  updateStatus(quotation.id, "Approved")
                                }
                              >
                                <Check size={17} />
                              </button>
                              <button
                                className="q-icon-button q-reject"
                                title="Reject quotation"
                                onClick={() =>
                                  updateStatus(quotation.id, "Rejected")
                                }
                              >
                                <X size={17} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredQuotations.length === 0 && (
                    <tr>
                      <td colSpan="7">
                        <div className="q-empty">
                          <FileText size={32} />
                          <strong>No quotations found</strong>
                          <span>Try changing your search or filters.</span>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <div className="q-table-footer">
              Showing {filteredQuotations.length} of {quotations.length} quotations
              <span>
                <XCircle size={15} /> {rejectedCount} rejected
              </span>
            </div>
          </section>
        </>
      )}

      {selectedQuotation && (
        <div
          className="q-modal-backdrop"
          onClick={() => setSelectedQuotation(null)}
        >
          <section
            className="q-modal"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="q-modal-header">
              <div>
                <span className="vb-eyebrow">QUOTATION DETAILS</span>
                <h2>{selectedQuotation.id}</h2>
              </div>
              <button
                className="q-icon-button"
                onClick={() => setSelectedQuotation(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="q-detail-grid">
              <Detail label="RFQ Number" value={selectedQuotation.rfq} />
              <Detail label="Project" value={selectedQuotation.title} />
              <Detail label="Vendor" value={selectedQuotation.vendor} />
              <Detail label="Vendor Email" value={selectedQuotation.vendorEmail} />
              <Detail
                label="Quotation Amount"
                value={formatCurrency(selectedQuotation.amount)}
              />
              <Detail label="Delivery Time" value={selectedQuotation.delivery} />
              <Detail label="Submitted Date" value={selectedQuotation.submitted} />
              <Detail label="Valid Until" value={selectedQuotation.validUntil} />
            </div>

            <div className="q-notes">
              <strong>Vendor Proposal</strong>
              <p>{selectedQuotation.notes || "No additional notes provided."}</p>
            </div>

            <div className="q-modal-footer">
              <StatusBadge status={selectedQuotation.status} />
              {selectedQuotation.status === "Pending" && (
                <div className="q-modal-actions">
                  <button
                    className="q-secondary-button"
                    onClick={() =>
                      updateStatus(selectedQuotation.id, "Rejected")
                    }
                  >
                    Reject
                  </button>
                  <button
                    className="q-primary-button"
                    onClick={() =>
                      updateStatus(selectedQuotation.id, "Approved")
                    }
                  >
                    <Check size={17} /> Approve
                  </button>
                </div>
              )}
            </div>
          </section>
        </div>
      )}

      {selectedRfq && (
        <div className="q-modal-backdrop" onClick={() => setSelectedRfq(null)}>
          <section className="q-modal" onClick={(event) => event.stopPropagation()}>
            <div className="q-modal-header">
              <div>
                <span className="vb-eyebrow">SUBMIT YOUR PROPOSAL</span>
                <h2>{selectedRfq.title}</h2>
                <p>{selectedRfq.id}</p>
              </div>
              <button
                className="q-icon-button"
                onClick={() => setSelectedRfq(null)}
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="q-rfq-summary">
              <p>{selectedRfq.description}</p>
              <span>
                <CalendarDays size={15} /> Deadline: {selectedRfq.deadline}
              </span>
              <span>
                <Building2 size={15} /> Delivery: {selectedRfq.deliveryLocation}
              </span>
              <span>
                <IndianRupee size={15} /> Indicative budget:{" "}
                {formatCurrency(selectedRfq.budget)}
              </span>
            </div>

            <form className="q-form" onSubmit={submitQuotation}>
              <label>
                Quotation amount (₹) *
                <input
                  type="number"
                  min="1"
                  required
                  value={form.amount}
                  onChange={(event) =>
                    setForm({ ...form, amount: event.target.value })
                  }
                  placeholder="Enter your total quotation amount"
                />
              </label>

              <label>
                Estimated delivery time *
                <input
                  required
                  value={form.delivery}
                  onChange={(event) =>
                    setForm({ ...form, delivery: event.target.value })
                  }
                  placeholder="Example: 15 days"
                />
              </label>

              <label>
                Quotation valid until *
                <input
                  type="date"
                  required
                  value={form.validUntil}
                  onChange={(event) =>
                    setForm({ ...form, validUntil: event.target.value })
                  }
                />
              </label>

              <label>
                Proposal / Additional details
                <textarea
                  rows="4"
                  value={form.notes}
                  onChange={(event) =>
                    setForm({ ...form, notes: event.target.value })
                  }
                  placeholder="Describe your products, warranty, payment terms..."
                />
              </label>

              <div className="q-modal-footer">
                <button
                  type="button"
                  className="q-secondary-button"
                  onClick={() => setSelectedRfq(null)}
                >
                  Cancel
                </button>
                <button type="submit" className="q-primary-button">
                  <Send size={17} /> Submit Quotation
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <article className="q-stat-card">
      <div className={`q-stat-icon ${tone}`}>
        <Icon size={21} />
      </div>
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
    </article>
  );
}

function Detail({ label, value }) {
  return (
    <div className="q-detail">
      <span>{label}</span>
      <strong>{value || "—"}</strong>
    </div>
  );
}

function VendorQuotationView({ quotations, onSelectRfq }) {
  return (
    <>
      <section className="q-panel q-invited-panel">
        <div className="q-panel-heading">
          <div>
            <h2>Invited Requests for Quotation</h2>
            <p>Only RFQs assigned to your vendor account are shown here.</p>
          </div>
          <span className="q-count">{invitedRfqs.length} invitations</span>
        </div>

        <div className="q-rfq-grid">
          {invitedRfqs.map((rfq) => (
            <article className="q-rfq-card" key={rfq.id}>
              <div className="q-rfq-card-top">
                <span className="q-rfq-icon">
                  <PackageCheck size={21} />
                </span>
                <span className="q-open-label">Invitation received</span>
              </div>
              <small>{rfq.id}</small>
              <h3>{rfq.title}</h3>
              <p>{rfq.description}</p>

              <div className="q-rfq-meta">
                <span>
                  <CalendarDays size={15} /> Deadline: {rfq.deadline}
                </span>
                <span>
                  <Building2 size={15} /> {rfq.deliveryLocation}
                </span>
                <span>
                  <IndianRupee size={15} /> Budget: {formatCurrency(rfq.budget)}
                </span>
              </div>

              <button
                className="q-primary-button q-submit-button"
                onClick={() => onSelectRfq(rfq)}
              >
                <Send size={16} /> Submit Quotation
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="q-panel">
        <div className="q-panel-heading">
          <div>
            <h2>My Submitted Quotations</h2>
            <p>Track the quotations you have submitted.</p>
          </div>
        </div>

        <div className="q-table-wrap">
          <table className="q-table">
            <thead>
              <tr>
                <th>Quotation ID</th>
                <th>RFQ</th>
                <th>Amount</th>
                <th>Submitted</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {quotations.map((quotation) => (
                <tr key={quotation.id}>
                  <td><strong>{quotation.id}</strong></td>
                  <td>{quotation.rfq}</td>
                  <td className="q-amount">{formatCurrency(quotation.amount)}</td>
                  <td>{quotation.submitted}</td>
                  <td><StatusBadge status={quotation.status} /></td>
                </tr>
              ))}
              {quotations.length === 0 && (
                <tr>
                  <td colSpan="5">
                    <div className="q-empty">
                      <FileText size={32} />
                      <strong>You haven't submitted any quotations yet</strong>
                      <span>Choose an invitation above to submit your first quotation.</span>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}