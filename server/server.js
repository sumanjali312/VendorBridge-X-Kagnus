
import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";

import connectDB from "./config/db.js";
import authRoutes from "./routes/auth.js";
import vendorRoutes from "./routes/vendors.js";
import rfqRoutes from "./routes/rfqs.js";
import quotationRoutes from "./routes/quotations.js";
import approvalRoutes from "./routes/approvals.js";
import purchaseOrderRoutes from "./routes/purchaseOrders.js";
import invoiceRoutes from "./routes/invoices.js";
import activityLogRoutes from "./routes/activityLogs.js";

dotenv.config();

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || "http://localhost:5173",
  credentials: true
}));

app.use(express.json({ limit: "1mb" }));
app.use(cookieParser());

app.get("/", (request, response) => {
  response.json({
    message: "VendorBridge API is running."
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/vendors", vendorRoutes);
app.use("/api/rfqs", rfqRoutes);
app.use("/api/quotations", quotationRoutes);
app.use("/api/approvals", approvalRoutes);
app.use("/api/purchase-orders", purchaseOrderRoutes);
app.use("/api/invoices", invoiceRoutes);
app.use("/api/activity-logs", activityLogRoutes);

app.use((request, response) => {
  response.status(404).json({
    message: "API endpoint not found."
  });
});

app.use((error, request, response, next) => {
  console.error(error);

  if (error.name === "ValidationError") {
    return response.status(400).json({
      message: error.message
    });
  }

  if (error.name === "CastError") {
    return response.status(400).json({
      message: "Invalid ID format."
    });
  }

  response.status(500).json({
    message: "Internal server error."
  });
});

const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`VendorBridge server running on port ${PORT}`);
  });
});
