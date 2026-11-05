import { useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  FileText,
  ShoppingCart,
  Users,
  Receipt,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "../context/AuthContext.jsx";
import "./Reports.css";

// Demo data: these records will later come from your backend.
const vendorData = [
  { name: "Modern Office Solutions", status: "Active", date: "2026-10-20" },
  { name: "Tech Solutions India", status: "Active", date: "2026-10-22" },
  { name: "City Stationery", status: "Pending", date: "2026-10-25" },
  { name: "Global Supplies", status: "Inactive", date: "2026-10-28" },
];

const rfqData = [
  { id: "RFQ-2026-001", title: "Office Furniture", status: "Published", date: "2026-11-01" },
  { id: "RFQ-2026-002", title: "Laptop Procurement", status: "Published", date: "2026-11-02" },
  { id: "RFQ-2026-003", title: "Office Stationery", status: "Closed", date: "2026-10-25" },
];

const purchaseOrderData = [
  { id: "PO-2026-001", vendor: "Modern Office Solutions", status: "Approved", amount: 455000, date: "2026-11-01" },
  { id: "PO-2026-002", vendor: "Tech Solutions India", status: "Pending Approval", amount: 480000, date: "2026-11-02" },
  { id: "PO-2026-003", vendor: "City Stationery", status: "Sent", amount: 48000, date: "2026-10-25" },
];

const invoiceData = [
  { id: "INV-2026-001", vendor: "Modern Office Solutions", status: "Pending", amount: 289100, date: "2026-11-01" },
  { id: "INV-2026-002", vendor: "Tech Solutions India", status: "Paid", amount: 566400, date: "2026-11-02" },
  { id: "INV-2026-003", vendor: "City Stationery", status: "Overdue", amount: 56640, date: "2026-10-20" },
];

const reportTypes = [
  "All",
  "Vendors",
  "RFQs",
  "Purchase Orders",
  "Invoices",
];

const money = (value) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value || 0);

function formatDate(value) {
  if (!value) return "—";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function statusClass(status) {
  return `report-status report-status-${status
    .toLowerCase()
    .replaceAll(" ", "-")}`;
}

function escapeCSV(value) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

export default function Reports() {
  const { user } = useAuth();

  const [reportType, setReportType] = useState("All");
  const [startDate, setStartDate] = useState("2026-10-01");
  const [endDate, setEndDate] = useState("2026-12-31");

  const canViewReports = [
    "Admin",
    "Procurement Officer",
    "Manager/Approver",
  ].includes(user?.role);

  const filteredData = useMemo(() => {
    const inRange = (date) =>
      (!startDate || date >= startDate) &&
      (!endDate || date <= endDate);

    return {
      vendors: vendorData.filter((item) => inRange(item.date)),
      rfqs: rfqData.filter((item) => inRange(item.date)),
      orders: purchaseOrderData.filter((item) => inRange(item.date)),
      invoices: invoiceData.filter((item) => inRange(item.date)),
    };
  }, [startDate, endDate]);

  const summary = useMemo(() => {
    const { vendors, rfqs, orders, invoices } = filteredData;

    const totalOrderValue = orders.reduce(
      (total, item) => total + item.amount,
      0
    );

    const paidAmount = invoices
      .filter((item) => item.status === "Paid")
      .reduce((total, item) => total + item.amount, 0);

    const outstandingAmount = invoices
      .filter((item) => ["Pending", "Overdue"].includes(item.status))
      .reduce((total, item) => total + item.amount, 0);

    return {
      vendorCount: vendors.length,
      activeVendors: vendors.filter((item) => item.status === "Active").length,
      rfqCount: rfqs.length,
      orderCount: orders.length,
      totalOrderValue,
      invoiceCount: invoices.length,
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
          reference: item.name,
          details: "Vendor registration",
          status: item.status,
          amount: 0,
          date: item.date,
        });
      });
    }

    if (reportType === "All" || reportType === "RFQs") {
      filteredData.rfqs.forEach((item) => {
        rows.push({
          category: "RFQ",
          reference: item.id,
          details: item.title,
          status: item.status,
          amount: 0,
          date: item.date,
        });
      });
    }

    if (reportType === "All" || reportType === "Purchase Orders") {
      filteredData.orders.forEach((item) => {
        rows.push({
          category: "Purchase Order",
          reference: item.id,
          details: item.vendor,
          status: item.status,
          amount: item.amount,
          date: item.date,
        });
      });
    }

    if (reportType === "All" || reportType === "Invoices") {
      filteredData.invoices.forEach((item) => {
        rows.push({
          category: "Invoice",
          reference: item.id,
          details: item.vendor,
          status: item.status,
          amount: item.amount,
          date: item.date,
        });
      });
    }

    return rows.sort((a, b) => b.date.localeCompare(a.date));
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
      item.date,
    ]);

    const csvContent = [
      headings,
      ...rows,
    ]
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
          <p>Your account does not have permission to view procurement reports.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="reports-page">
      <div className="reports-heading">
        <div>
          <p className="reports-eyebrow">ANALYTICS WORKSPACE</p>
          <h1>Reports & Analytics</h1>
          <p>Monitor procurement activity and financial performance.</p>
        </div>

        <button
          className="reports-export-button"
          onClick={exportCSV}
          disabled={reportRows.length === 0}
        >
          <Download size={18} />
          Export CSV
        </button>
      </div>

      <section className="reports-filter-panel">
        <div className="reports-filter-field">
          <label htmlFor="reportType">Report Category</label>
          <select
            id="reportType"
            value={reportType}
            onChange={(event) => setReportType(event.target.value)}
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
            onChange={(event) => setStartDate(event.target.value)}
          />
        </div>

        <div className="reports-filter-field">
          <label htmlFor="endDate">To Date</label>
          <input
            id="endDate"
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </div>
      </section>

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
            <ShoppingCart size={21} />
          </div>
          <p>Purchase Orders</p>
          <h2>{summary.orderCount}</h2>
          <span>{money(summary.totalOrderValue)} order value</span>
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
              <strong>{money(summary.totalOrderValue)}</strong>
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
              <div className="reports-bar-item" key={item.label}>
                <div className="reports-bar-label">
                  <span>{item.label}</span>
                  <strong>{money(item.amount)}</strong>
                </div>
                <div className="reports-bar-track">
                  <div
                    className="reports-bar-fill"
                    style={{
                      width: `${(item.amount / maxSpending) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="reports-panel reports-records-panel">
        <div className="reports-panel-heading">
          <div>
            <h2>Report Details</h2>
            <p>{reportRows.length} records found for your selected filters</p>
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
                <tr key={`${item.reference}-${index}`}>
                  <td>{item.category}</td>
                  <td><strong>{item.reference}</strong></td>
                  <td>{item.details}</td>
                  <td>
                    <span className={statusClass(item.status)}>
                      {item.status}
                    </span>
                  </td>
                  <td>{item.amount ? money(item.amount) : "—"}</td>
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
        Demo report: figures are currently calculated from sample records.
        They are not yet connected to your live VendorBridge database.
      </p>
    </div>
  );
}