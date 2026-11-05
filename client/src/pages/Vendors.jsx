
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Plus,
  Search,
  Building2,
  RefreshCw,
  AlertCircle,
  Filter,
  Users,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";
import "./vendors.css"
import { useNavigate } from "react-router-dom";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000/api";

export default function Vendors() {
  const navigate = useNavigate();

  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadVendors = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_URL}/vendors`, {
        method: "GET",
        credentials: "include",
        headers: {
          Accept: "application/json",
        },
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to load vendors. Please try again."
        );
      }

      // Supports common API response formats.
      const vendorList = Array.isArray(data)
        ? data
        : Array.isArray(data.vendors)
          ? data.vendors
          : Array.isArray(data.data?.vendors)
            ? data.data.vendors
            : Array.isArray(data.data)
              ? data.data
              : [];

      setVendors(vendorList);
    } catch (err) {
      setError(err.message || "Something went wrong.");
      setVendors([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  const filteredVendors = useMemo(() => {
    return vendors.filter((vendor) => {
      const searchText = [
        vendor.name,
        vendor.category,
        vendor.email,
        vendor.contactName,
        vendor.gstNumber,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = searchText.includes(search.toLowerCase());

      const vendorStatus = vendor.status || "Pending";

      const matchesStatus =
        statusFilter === "All" || vendorStatus === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [vendors, search, statusFilter]);

  const activeCount = vendors.filter(
    (vendor) => vendor.status === "Active"
  ).length;

  const pendingCount = vendors.filter(
    (vendor) => !vendor.status || vendor.status === "Pending"
  ).length;

  const inactiveCount = vendors.filter(
    (vendor) => vendor.status === "Inactive"
  ).length;

  return (
    <main className="vendors-page">
      {/* Page heading */}
      <header className="dashboard-heading">
        <div>
          <span className="vb-eyebrow">PROCUREMENT WORKSPACE</span>
          <h1>Vendor Management</h1>
          <p>Manage, search and monitor your registered vendors.</p>
        </div>

        <div className="vendors-heading-actions">
          <button
            type="button"
            onClick={loadVendors}
            disabled={loading}
          >
            <RefreshCw
              size={17}
              className={loading ? "vendors-spin" : ""}
            />
            Refresh
          </button>

          <button
            type="button"
            className="vendors-add-button"
            onClick={() => navigate("/vendors?new=1")}
          >
            <Plus size={17} />
            Add Vendor
          </button>
        </div>
      </header>

      {/* Summary cards */}
      <section className="vendors-stats">
        <article className="vendors-stat-card">
          <span className="vendors-stat-icon blue">
            <Users size={21} />
          </span>
          <div>
            <p>Total Vendors</p>
            <h2>{vendors.length}</h2>
          </div>
        </article>

        <article className="vendors-stat-card">
          <span className="vendors-stat-icon green">
            <CheckCircle2 size={21} />
          </span>
          <div>
            <p>Active Vendors</p>
            <h2>{activeCount}</h2>
          </div>
        </article>

        <article className="vendors-stat-card">
          <span className="vendors-stat-icon orange">
            <Clock size={21} />
          </span>
          <div>
            <p>Pending Vendors</p>
            <h2>{pendingCount}</h2>
          </div>
        </article>

        <article className="vendors-stat-card">
          <span className="vendors-stat-icon red">
            <XCircle size={21} />
          </span>
          <div>
            <p>Inactive Vendors</p>
            <h2>{inactiveCount}</h2>
          </div>
        </article>
      </section>

      {/* Search and filters */}
      <section className="vendors-toolbar">
        <div className="vendors-search">
          <Search size={18} />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search by vendor name, category, email..."
          />
        </div>

        <div className="vendors-filter">
          <Filter size={17} />
          <select
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="Pending">Pending</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </section>

      {/* Error message */}
      {error && (
        <div className="vendors-error">
          <AlertCircle size={19} />
          <span>{error}</span>
          <button type="button" onClick={loadVendors}>
            Try again
          </button>
        </div>
      )}

      {/* Vendor list */}
      <section className="vendors-table-section">
        <div className="vendors-table-heading">
          <div>
            <h2>Registered Vendors</h2>
            <p>View your vendor information and registration status.</p>
          </div>

          <span>{filteredVendors.length} vendors</span>
        </div>

        {loading ? (
          <div className="vendors-loading">
            <RefreshCw size={25} className="vendors-spin" />
            <p>Loading vendors...</p>
          </div>
        ) : error ? (
          <div className="vendors-empty">
            <AlertCircle size={38} />
            <h2>Unable to load vendors</h2>
            <p>Check your backend server and try again.</p>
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
                onClick={() => navigate("/vendors?new=1")}
              >
                <Plus size={17} />
                Add Vendor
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
                </tr>
              </thead>

              <tbody>
                {filteredVendors.map((vendor) => {
                  const status = vendor.status || "Pending";

                  return (
                    <tr key={vendor._id || vendor.id}>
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
                        <span
                          className={`vendors-status vendors-status-${status
                            .toLowerCase()
                            .replaceAll(" ", "-")}`}
                        >
                          {status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
