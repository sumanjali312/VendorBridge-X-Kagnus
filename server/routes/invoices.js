
import express from "express";

import {
  createInvoice,
  getInvoices,
  getInvoiceById,
  recordInvoicePayment,
} from "../controllers/invoiceController.js";

import { requireAuth, requireRoles } from "../middleware/auth.js";

const router = express.Router();

router.use(requireAuth);

// Get invoices
router.get(
  "/",
  requireRoles("Admin", "Procurement Officer", "Manager/Approver", "Vendor"),
  getInvoices
);

// Create invoice
router.post(
  "/",
  requireRoles("Admin", "Procurement Officer", "Vendor"),
  createInvoice
);

// Get one invoice
router.get(
  "/:id",
  requireRoles("Admin", "Procurement Officer", "Manager/Approver", "Vendor"),
  getInvoiceById
);

// Record payment
router.patch(
  "/:id/payment",
  requireRoles("Admin", "Procurement Officer"),
  recordInvoicePayment
);

export default router;
