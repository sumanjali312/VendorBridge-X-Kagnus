
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus, Search, Building2, RefreshCw, AlertCircle,
  Filter, Users, CheckCircle2, Clock, XCircle, X,
} from "lucide-react";

import "./Vendors.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

const EMPTY_FORM = {
  name: "",
  category: "",
  gstNumber: "",
  contactName: "",
  email: "",
  phone: "",
};

export default function Vendors() {
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingId, setUpdatingId] = useState(null);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState(EMPTY_FORM);

  // Fetch vendors
  const loadVendors = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/vendors`, {
        method: "GET",
        credentials: "include",
        cache: "no-store",
        headers: { Accept: "application/json" },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to load vendors.");
      }

      const list = Array.isArray(data)
        ? data
        : data.vendors || data.data?.vendors || data.data || [];

      setVendors(Array.isArray(list) ? list : []);
    } catch (err) {
      setError(err.message || "Unable to load vendors.");
      setVendors([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  // Open and close form
  const openAddForm = () => {
    setFormData(EMPTY_FORM);
    setError("");
    setSuccess("");
    setShowAddForm(true);
  };

  const closeAddForm = () => {
    if (saving) return;
    setShowAddForm(false);
    setFormData(EMPTY_FORM);
  };

  // Form input changes
  const handleInputChange = (event) => {
    const { name, value } = event.target;
    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Add vendor
  const handleAddVendor = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        name: formData.name.trim(),
        category: formData.category.trim(),
        gstNumber: formData.gstNumber.trim().toUpperCase(),
        contactName: formData.contactName.trim(),
        email: formData.email.trim().toLowerCase(),
        phone: formData.phone.trim(),
      };

      if (!payload.name || !payload.category) {
        throw new Error("Vendor name and category are required.");
      }

      const response = await fetch(`${API_URL}/vendors`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to save vendor.");
      }

      setShowAddForm(false);
      setFormData(EMPTY_FORM);
      setSuccess("Vendor added successfully.");

      await loadVendors();
    } catch (err) {
      setError(err.message || "Unable to save vendor.");
    } finally {
      setSaving(false);
    }
  };

  // Activate / Deactivate vendor
  const handleVendorStatus = async (vendor) => {
    const vendorId = vendor._id || vendor.id;
    if (!vendorId) {
      setError("Vendor ID is missing.");
      return;
    }

    const currentStatus = vendor.status || "Pending";
    const newStatus = currentStatus === "Active" ? "Inactive" : "Active";

    const confirmed = window.confirm(
      `Change ${vendor.name}'s status to ${newStatus}?`
    );

    if (!confirmed) return;

    try {
      setUpdatingId(vendorId);
      setError("");
      setSuccess("");

      const response = await fetch(`${API_URL}/vendors/${vendorId}`, {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({ status: newStatus }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to update vendor status.");
      }

      setSuccess(`${vendor.name} is now ${newStatus}.`);
      await loadVendors();
    } catch (err) {
      setError(err.message || "Unable to update vendor status.");
    } finally {
      setUpdatingId(null);
    }
  };

  // Search and filter
  const filteredVendors = useMemo(() => {
    return vendors.filter((vendor) => {
      const searchText = [
        vendor.name,
        vendor.category,
        vendor.email,
        vendor.contactName,
        vendor.gstNumber,
        vendor.phone,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.trim().toLowerCase());
      const status = vendor.status || "Pending";
      const matchesStatus = statusFilter === "All" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [vendors, search, statusFilter]);

  const activeCount = vendors.filter((v) => v.status === "Active").length;
  const pendingCount = vendors.filter(
    (v) => !v.status || v.status === "Pending"
  ).length;
  const inactiveCount = vendors.filter((v) => v.status === "Inactive").length;

  return (
    <main className="vendors-page">
      <header className="dashboard-heading">
        <div>
          <span className="vb-eyebrow">PROCUREMENT WORKSPACE</span>
          <h1>Vendor Management</h1>
          <p>Manage, search and monitor your registered vendors.</p>
        </div>

        <div className="vendors-heading-actions">
          <button type="button" onClick={loadVendors} disabled={loading}>
            <RefreshCw size={17} className={loading ? "vendors-spin" : ""} />
            Refresh
          </button>

          <button
            type="button"
            className="vendors-add-button"
            onClick={openAddForm}
          >
            <Plus size={17} />
            Add Vendor
          </button>
        </div>
      </header>

      {success && (
        <div className="vendors-success">
          <CheckCircle2 size={18} />
          <span>{success}</span>
          <button type="button" onClick={() => setSuccess("")}>
            <X size={16} />
          </button>
        </div>
      )}

      {error && (
        <div className="vendors-error">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button type="button" onClick={() => setError("")}>Dismiss</button>
        </div>
      )}

      <section className="vendors-stats">
        <article className="vendors-stat-card">
          <span className="vendors-stat-icon blue"><Users size={21} /></span>
          <div><p>Total Vendors</p><h2>{vendors.length}</h2></div>
        </article>

        <article className="vendors-stat-card">
          <span className="vendors-stat-icon green"><CheckCircle2 size={21} /></span>
          <div><p>Active Vendors</p><h2>{activeCount}</h2></div>
        </article>

        <article className="vendors-stat-card">
          <span className="vendors-stat-icon orange"><Clock size={21} /></span>
          <div><p>Pending Vendors</p><h2>{pendingCount}</h2></div>
        </article>

        <article className="vendors-stat-card">
          <span className="vendors-stat-icon red"><XCircle size={21} /></span>
          <div><p>Inactive Vendors</p><h2>{inactiveCount}</h2></div>
        </article>
      </section>

      <section className="vendors-toolbar">
        <div className="vendors-search">
          <Search size={18} />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search vendor name, category, email..."
          />
        </div>

        <div className="vendors-filter">
          <Filter size={17} />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </section>

      <section className="vendors-table-section">
        <div className="vendors-table-heading">
          <div>
            <h2>Registered Vendors</h2>
            <p>View vendor information and manage registration status.</p>
          </div>
          <span>{filteredVendors.length} vendors</span>
        </div>

        {loading ? (
          <div className="vendors-loading">
            <RefreshCw size={25} className="vendors-spin" />
            <p>Loading vendors...</p>
          </div>
        ) : filteredVendors.length === 0 ? (
          <div className="vendors-empty">
            <Building2 size={42} />
            <h2>
              {vendors.length === 0
                ? "No vendors registered yet"
                : "No matching vendors found"}
            </h2>
            <p>
              {vendors.length === 0
                ? "Add your first vendor to get started."
                : "Try another search term or status filter."}
            </p>
            {vendors.length === 0 && (
              <button
                type="button"
                className="vendors-add-button"
                onClick={openAddForm}
              >
                <Plus size={17} /> Add Vendor
              </button>
            )}
          </div>
        ) : (
          <div className="vendors-table-wrap">
            <table className="vendors-table">
              <thead>
                <tr>
                  <th>Vendor Name</th>
                  <th>Category</th>
                  <th>Contact Person</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {filteredVendors.map((vendor) => {
                  const status = vendor.status || "Pending";
                  const vendorId = vendor._id || vendor.id;

                  return (
                    <tr key={vendorId}>
                      <td>
                        <div className="vendors-name-cell">
                          <span className="vendors-avatar">
                            <Building2 size={17} />
                          </span>
                          <strong>{vendor.name || "Unnamed Vendor"}</strong>
                        </div>
                      </td>

                      <td>{vendor.category || "—"}</td>
                      <td>{vendor.contactName || "—"}</td>
                      <td>{vendor.email || "—"}</td>
                      <td>{vendor.phone || "—"}</td>

                      <td>
                        <span className={`vendors-status vendors-status-${status.toLowerCase()}`}>
                          {status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className={`vendor-status-action ${
                            status === "Active"
                              ? "vendor-deactivate-button"
                              : "vendor-activate-button"
                          }`}
                          disabled={updatingId === vendorId}
                          onClick={() => handleVendorStatus(vendor)}
                        >
                          {updatingId === vendorId
                            ? "Updating..."
                            : status === "Active"
                              ? "Deactivate"
                              : "Activate"}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showAddForm && (
        <div
          className="vendor-modal-backdrop"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeAddForm();
          }}
        >
          <section
            className="vendor-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="vendor-modal-title"
          >
            <div className="vendor-modal-header">
              <div>
                <span className="vb-eyebrow">PROCUREMENT WORKSPACE</span>
                <h2 id="vendor-modal-title">Add New Vendor</h2>
                <p>Enter the vendor's registration details.</p>
              </div>

              <button
                type="button"
                className="vendor-modal-close"
                onClick={closeAddForm}
                disabled={saving}
                aria-label="Close form"
              >
                <X size={21} />
              </button>
            </div>

            <form className="vendor-modal-form" onSubmit={handleAddVendor}>
              <div className="vendor-form-grid">
                <div className="vendor-form-field">
                  <label htmlFor="vendor-name">Vendor Name *</label>
                  <input
                    id="vendor-name"
                    name="name"
                    value={formData.name}
                    onChange={handleInputChange}
                    placeholder="Enter vendor name"
                    maxLength={150}
                    required
                  />
                </div>

                <div className="vendor-form-field">
                  <label htmlFor="vendor-category">Category *</label>
                  <input
                    id="vendor-category"
                    name="category"
                    value={formData.category}
                    onChange={handleInputChange}
                    placeholder="IT Services, Materials..."
                    required
                  />
                </div>

                <div className="vendor-form-field">
                  <label htmlFor="vendor-gst">GST Number</label>
                  <input
                    id="vendor-gst"
                    name="gstNumber"
                    value={formData.gstNumber}
                    onChange={handleInputChange}
                    placeholder="Enter GST number"
                  />
                </div>

                <div className="vendor-form-field">
                  <label htmlFor="vendor-contact">Contact Person</label>
                  <input
                    id="vendor-contact"
                    name="contactName"
                    value={formData.contactName}
                    onChange={handleInputChange}
                    placeholder="Enter contact name"
                  />
                </div>

                <div className="vendor-form-field">
                  <label htmlFor="vendor-email">Email</label>
                  <input
                    id="vendor-email"
                    name="email"
                    type="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    placeholder="vendor@example.com"
                  />
                </div>

                <div className="vendor-form-field">
                  <label htmlFor="vendor-phone">Phone</label>
                  <input
                    id="vendor-phone"
                    name="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={handleInputChange}
                    placeholder="Enter phone number"
                  />
                </div>
              </div>

              <div className="vendor-modal-actions">
                <button
                  type="button"
                  className="vendor-cancel-button"
                  onClick={closeAddForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="vendor-save-button"
                  disabled={saving}
                >
                  {saving ? "Saving..." : "Save Vendor"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
