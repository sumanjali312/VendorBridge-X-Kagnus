
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  FileText,
  ShoppingCart,
  Users,
  Receipt,
  TrendingUp,
  RefreshCw,
  Send,
  CheckCircle,
  Clock,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./Reports.css";

const API_URL = "/api";

const reportTypes = [
  "All",
  "Vendors",
  "RFQs",
  "Quotations",
  "Purchase Orders",
  "Invoices",
];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value) || 0);

function dateKey(value) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatDate(value) {
  const key = dateKey(value);

  if (!key) return "—";

  const [year, month, day] = key.split("-");

  return new Date(
    Number(year),
    Number(month) - 1,
    Number(day)
  ).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusClass(status) {
  return `report-status report-status-${String(status || "unknown")
    .toLowerCase()
    .replaceAll(" ", "-")}`;
}

function escapeCSV(value) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

function getName(value) {
  if (!value) return "Unknown";

  if (typeof value === "string") return value;

  return value.name || value.title || "Unknown";
}

function getReference(value, fallback) {
  return (
    value?.poNumber ||
    value?.invoiceNumber ||
    value?.rfqNumber ||
    value?.quotationNumber ||
    value?.title ||
    value?._id ||
    fallback ||
    "—"
  );
}

async function apiRequest(endpoint) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method: "GET",
    credentials: "include",
    headers: {
      Accept: "application/json",
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(
      data.message || `Request failed: ${response.status}`
    );
  }

  return data;
}

function monthLabel(value) {
  return new Date(`${value}-01T00:00:00`).toLocaleDateString(
    "en-IN",
    { month: "short", year: "numeric" }
  );
}

export default function Reports() {
  const { user } = useAuth();

  const [reportType, setReportType] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  const [vendors, setVendors] = useState([]);
  const [rfqs, setRfqs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [orders, setOrders] = useState([]);
  const [invoices, setInvoices] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const canViewReports = [
    "Admin",
    "Procurement Officer",
    "Manager/Approver",
  ].includes(user?.role);

  const loadReports = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [
        vendorData,
        rfqData,
        quotationData,
        orderData,
        invoiceData,
      ] = await Promise.all([
        apiRequest("/vendors"),
        apiRequest("/rfqs"),
        apiRequest("/quotations"),
        apiRequest("/purchase-orders"),
        apiRequest("/invoices"),
      ]);

      setVendors(
        Array.isArray(vendorData.vendors)
          ? vendorData.vendors
          : []
      );

      setRfqs(
        Array.isArray(rfqData.rfqs)
          ? rfqData.rfqs
          : []
      );

      setQuotations(
        Array.isArray(quotationData.quotations)
          ? quotationData.quotations
          : []
      );

      setOrders(
        Array.isArray(orderData.purchaseOrders)
          ? orderData.purchaseOrders
          : []
      );

      setInvoices(
        Array.isArray(invoiceData.invoices)
          ? invoiceData.invoices
          : []
      );
    } catch (err) {
      setError(err.message || "Unable to load reports.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (canViewReports) {
      loadReports();
    } else {
      setLoading(false);
    }
  }, [canViewReports, loadReports]);

  const filteredData = useMemo(() => {
    const inRange = (date) => {
      const key = dateKey(date);

      return (
        Boolean(key) &&
        (!startDate || key >= startDate) &&
        (!endDate || key <= endDate)
      );
    };

    return {
      vendors: vendors.filter((item) =>
        inRange(item.createdAt)
      ),

      rfqs: rfqs.filter((item) =>
        inRange(item.createdAt)
      ),

      quotations: quotations.filter((item) =>
        inRange(item.createdAt)
      ),

      orders: orders.filter((item) =>
        inRange(item.orderDate || item.createdAt)
      ),

      invoices: invoices.filter((item) =>
        inRange(item.invoiceDate || item.createdAt)
      ),
    };
  }, [
    vendors,
    rfqs,
    quotations,
    orders,
    invoices,
    startDate,
    endDate,
  ]);

  const summary = useMemo(() => {
    const {
      vendors: vendorRecords,
      rfqs: rfqRecords,
      quotations: quotationRecords,
      orders: orderRecords,
      invoices: invoiceRecords,
    } = filteredData;

    const totalOrderValue = orderRecords.reduce(
      (total, item) =>
        total + Number(item.grandTotal || 0),
      0
    );

    const paidAmount = invoiceRecords.reduce(
      (total, item) =>
        total + Number(item.paidAmount || 0),
      0
    );

    const outstandingAmount = invoiceRecords
      .filter((item) => item.status !== "Cancelled")
      .reduce(
        (total, item) =>
          total + Number(item.balanceAmount || 0),
        0
      );

    const rfqStatuses = rfqRecords.reduce((result, item) => {
      const status = item.status || "Unknown";
      result[status] = (result[status] || 0) + 1;
      return result;
    }, {});

    const selectedQuotations = quotationRecords.filter(
      (item) => item.status === "Selected"
    ).length;

    const submittedQuotations = quotationRecords.filter(
      (item) => item.status === "Submitted"
    ).length;

    return {
      vendorCount: vendorRecords.length,

      activeVendors: vendorRecords.filter(
        (item) => item.status === "Active"
      ).length,

      rfqCount: rfqRecords.length,

      rfqStatuses,

      quotationCount: quotationRecords.length,

      selectedQuotations,

      submittedQuotations,

      orderCount: orderRecords.length,

      totalOrderValue,

      invoiceCount: invoiceRecords.length,

      paidAmount,

      outstandingAmount,
    };
  }, [filteredData]);

  const reportRows = useMemo(() => {
    const rows = [];

    if (reportType === "All" || reportType === "Vendors") {
      filteredData.vendors.forEach((item) => {
        rows.push({
          category: "Vendor",
          reference: getReference(item, "Vendor"),
          details: item.category || "Vendor registration",
          status: item.status || "Unknown",
          amount: 0,
          date: item.createdAt,
        });
      });
    }

    if (reportType === "All" || reportType === "RFQs") {
      filteredData.rfqs.forEach((item) => {
        rows.push({
          category: "RFQ",
          reference: getReference(item, "RFQ"),
          details: item.title || "RFQ",
          status: item.status || "Unknown",
          amount: 0,
          date: item.createdAt,
        });
      });
    }

    if (reportType === "All" || reportType === "Quotations") {
      filteredData.quotations.forEach((item) => {
        rows.push({
          category: "Quotation",
          reference: getReference(item, "Quotation"),
          details: getName(item.vendor),
          status: item.status || "Unknown",
          amount: Number(item.totalPrice || item.totalAmount || 0),
          date: item.createdAt,
        });
      });
    }

    if (
      reportType === "All" ||
      reportType === "Purchase Orders"
    ) {
      filteredData.orders.forEach((item) => {
        rows.push({
          category: "Purchase Order",
          reference: getReference(item, "Purchase Order"),
          details: getName(item.vendor),
          status: item.status || "Unknown",
          amount: Number(item.grandTotal || 0),
          date: item.orderDate || item.createdAt,
        });
      });
    }

    if (reportType === "All" || reportType === "Invoices") {
      filteredData.invoices.forEach((item) => {
        rows.push({
          category: "Invoice",
          reference: getReference(item, "Invoice"),
          details: getName(item.vendor),
          status: item.status || "Unknown",
          amount: Number(item.totalAmount || 0),
          date: item.invoiceDate || item.createdAt,
        });
      });
    }

    return rows.sort((a, b) =>
      dateKey(b.date).localeCompare(dateKey(a.date))
    );
  }, [filteredData, reportType]);

  const spendingBars = [
    {
      label: "Purchase Orders",
      amount: summary.totalOrderValue,
    },
    {
      label: "Paid Invoices",
      amount: summary.paidAmount,
    },
    {
      label: "Outstanding Invoices",
      amount: summary.outstandingAmount,
    },
  ];

  const maxSpending = Math.max(
    ...spendingBars.map((item) => item.amount),
    1
  );

  const monthlyData = useMemo(() => {
    const months = {};

    const addRecord = (date, type, amount = 0) => {
      if (!date) return;

      const key = dateKey(date).slice(0, 7);
      if (!key) return;

      if (!months[key]) {
        months[key] = {
          month: key,
          rfqs: 0,
          quotations: 0,
          orders: 0,
          invoices: 0,
          orderValue: 0,
        };
      }

      months[key][type] += 1;

      if (type === "orders") {
        months[key].orderValue += amount;
      }
    };

    filteredData.rfqs.forEach(item =>
      addRecord(item.createdAt, "rfqs")
    );

    filteredData.quotations.forEach(item =>
      addRecord(item.createdAt, "quotations")
    );

    filteredData.orders.forEach(item =>
      addRecord(
        item.orderDate || item.createdAt,
        "orders",
        Number(item.grandTotal || 0)
      )
    );

    filteredData.invoices.forEach(item =>
      addRecord(
        item.invoiceDate || item.createdAt,
        "invoices"
      )
    );

    return Object.values(months)
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6);
  }, [filteredData]);

  const maxMonthlyOrders = Math.max(
    ...monthlyData.map(item => item.orderValue),
    1
  );

  function exportCSV() {
    const headings = [
      "Category",
      "Reference",
      "Details",
      "Status",
      "Amount (INR)",
      "Date",
    ];

    const rows = reportRows.map((item) => [
      item.category,
      item.reference,
      item.details,
      item.status,
      item.amount,
      dateKey(item.date),
    ]);

    const csvContent = [headings, ...rows]
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "vendorbridge-report.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }

  if (!canViewReports) {
    return (
      <div className="reports-page">
        <div className="reports-access-denied">
          <BarChart3 size={36} />
          <h2>Reports are not available</h2>
          <p>
            Your account does not have permission to view
            procurement reports.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="reports-page">
      <div className="reports-heading">
        <div>
          <p className="reports-eyebrow">
            ANALYTICS WORKSPACE
          </p>

          <h1>Reports & Analytics</h1>

          <p>
            Monitor procurement activity and financial performance.
          </p>
        </div>

        <div className="reports-heading-actions">
          <button
            className="reports-export-button"
            onClick={loadReports}
            disabled={loading}
          >
            <RefreshCw size={18} />
            Refresh
          </button>

          <button
            className="reports-export-button"
            onClick={exportCSV}
            disabled={loading || reportRows.length === 0}
          >
            <Download size={18} />
            Export CSV
          </button>
        </div>
      </div>

      {error && (
        <div className="reports-error">
          {error}
        </div>
      )}

      <section className="reports-filter-panel">
        <div className="reports-filter-field">
          <label htmlFor="reportType">Report Category</label>

          <select
            id="reportType"
            value={reportType}
            onChange={(event) =>
              setReportType(event.target.value)
            }
          >
            {reportTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="reports-filter-field">
          <label htmlFor="startDate">From Date</label>

          <input
            id="startDate"
            type="date"
            value={startDate}
            max={endDate || undefined}
            onChange={(event) =>
              setStartDate(event.target.value)
            }
          />
        </div>

        <div className="reports-filter-field">
          <label htmlFor="endDate">To Date</label>

          <input
            id="endDate"
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(event) =>
              setEndDate(event.target.value)
            }
          />
        </div>
      </section>

      {loading ? (
        <div className="reports-loading">
          <RefreshCw size={22} />
          <p>Loading live procurement reports...</p>
        </div>
      ) : (
        <>
          <div className="reports-section-heading">
            <h2>Procurement Overview</h2>
            <span>Based on selected date range</span>
          </div>

          <section className="reports-stat-grid">
            <div className="reports-stat-card">
              <div className="reports-stat-icon blue">
                <Users size={21} />
              </div>
              <p>Total Vendors</p>
              <h2>{summary.vendorCount}</h2>
              <span>{summary.activeVendors} active vendors</span>
            </div>

            <div className="reports-stat-card">
              <div className="reports-stat-icon purple">
                <FileText size={21} />
              </div>
              <p>Total RFQs</p>
              <h2>{summary.rfqCount}</h2>
              <span>Requests for quotations</span>
            </div>

            <div className="reports-stat-card">
              <div className="reports-stat-icon orange">
                <Send size={21} />
              </div>
              <p>Total Quotations</p>
              <h2>{summary.quotationCount}</h2>
              <span>
                {summary.selectedQuotations} selected ·{" "}
                {summary.submittedQuotations} submitted
              </span>
            </div>

            <div className="reports-stat-card">
              <div className="reports-stat-icon orange">
                <ShoppingCart size={21} />
              </div>
              <p>Purchase Orders</p>
              <h2>{summary.orderCount}</h2>
              <span>
                {money(summary.totalOrderValue)} order value
              </span>
            </div>

            <div className="reports-stat-card">
              <div className="reports-stat-icon green">
                <Receipt size={21} />
              </div>
              <p>Total Invoices</p>
              <h2>{summary.invoiceCount}</h2>
              <span>{money(summary.paidAmount)} paid</span>
            </div>
          </section>

          <section className="reports-analysis-grid">
            <div className="reports-panel">
              <div className="reports-panel-heading">
                <div>
                  <h2>Financial Summary</h2>
                  <p>Invoice and purchase order amounts</p>
                </div>
                <TrendingUp size={21} />
              </div>

              <div className="reports-financial-list">
                <div>
                  <span>Purchase Order Value</span>
                  <strong>
                    {money(summary.totalOrderValue)}
                  </strong>
                </div>

                <div>
                  <span>Paid Invoices</span>
                  <strong className="reports-positive">
                    {money(summary.paidAmount)}
                  </strong>
                </div>

                <div>
                  <span>Outstanding Invoices</span>
                  <strong className="reports-negative">
                    {money(summary.outstandingAmount)}
                  </strong>
                </div>
              </div>
            </div>

            <div className="reports-panel">
              <div className="reports-panel-heading">
                <div>
                  <h2>Amount Comparison</h2>
                  <p>Values in Indian Rupees</p>
                </div>
                <BarChart3 size={21} />
              </div>

              <div className="reports-bars">
                {spendingBars.map((item) => (
                  <div
                    className="reports-bar-item"
                    key={item.label}
                  >
                    <div className="reports-bar-label">
                      <span>{item.label}</span>
                      <strong>{money(item.amount)}</strong>
                    </div>

                    <div className="reports-bar-track">
                      <div
                        className="reports-bar-fill"
                        style={{
                          width: `${
                            (item.amount / maxSpending) * 100
                          }%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="reports-panel">
            <div className="reports-panel-heading">
              <div>
                <h2>RFQ Status Overview</h2>
                <p>Distribution of requests for quotations</p>
              </div>
              <CheckCircle size={21} />
            </div>

            <div className="reports-status-overview">
              {Object.entries(summary.rfqStatuses).length > 0 ? (
                Object.entries(summary.rfqStatuses).map(
                  ([status, count]) => (
                    <div className="reports-status-item" key={status}>
                      <span>{status}</span>
                      <strong>{count}</strong>
                    </div>
                  )
                )
              ) : (
                <p>No RFQ status records found.</p>
              )}
            </div>
          </section>

          <section className="reports-panel">
            <div className="reports-panel-heading">
              <div>
                <h2>Monthly Procurement Trends</h2>
                <p>Purchase order value and activity counts</p>
              </div>
              <TrendingUp size={21} />
            </div>

            {monthlyData.length > 0 ? (
              <div className="reports-monthly-list">
                {monthlyData.map(item => (
                  <div className="reports-monthly-item" key={item.month}>
                    <div className="reports-monthly-header">
                      <strong>{monthLabel(item.month)}</strong>
                      <span>{money(item.orderValue)}</span>
                    </div>

                    <div className="reports-bar-track">
                      <div
                        className="reports-bar-fill"
                        style={{
                          width: `${(item.orderValue / maxMonthlyOrders) * 100}%`,
                        }}
                      />
                    </div>

                    <div className="reports-monthly-counts">
                      <span>RFQs: {item.rfqs}</span>
                      <span>Quotations: {item.quotations}</span>
                      <span>Orders: {item.orders}</span>
                      <span>Invoices: {item.invoices}</span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p>No monthly records found for the selected dates.</p>
            )}
          </section>

          <section className="reports-panel reports-records-panel">
            <div className="reports-panel-heading">
              <div>
                <h2>Report Details</h2>
                <p>
                  {reportRows.length} records found for your
                  selected filters
                </p>
              </div>
            </div>

            <div className="reports-table-wrapper">
              <table className="reports-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Reference</th>
                    <th>Details</th>
                    <th>Status</th>
                    <th>Amount</th>
                    <th>Date</th>
                  </tr>
                </thead>

                <tbody>
                  {reportRows.map((item, index) => (
                    <tr
                      key={`${item.reference}-${index}`}
                    >
                      <td>{item.category}</td>

                      <td>
                        <strong>{item.reference}</strong>
                      </td>

                      <td>{item.details}</td>

                      <td>
                        <span className={statusClass(item.status)}>
                          {item.status}
                        </span>
                      </td>

                      <td>
                        {item.amount
                          ? money(item.amount)
                          : "—"}
                      </td>

                      <td>{formatDate(item.date)}</td>
                    </tr>
                  ))}

                  {reportRows.length === 0 && (
                    <tr>
                      <td colSpan="6" className="reports-empty">
                        No report records found for these filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <p className="reports-demo-note">
            Live report: figures are loaded from your VendorBridge
            database. Payment totals use recorded invoice payments.
          </p>
        </>
      )}
    </div>
  );
}
