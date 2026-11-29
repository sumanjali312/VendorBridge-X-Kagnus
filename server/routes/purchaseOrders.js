
import express from "express";

import {
  createPurchaseOrder,
  getPurchaseOrders,
  getPurchaseOrderById,
  updatePurchaseOrderStatus
} from "../controllers/purchaseOrderController.js";

import {
  requireAuth,
  requireRoles
} from "../middleware/auth.js";

const router = express.Router();

router.use(requireAuth);

// Create PO only after manager approval
router.post(
  "/",
  requireRoles("Admin", "Procurement Officer"),
  createPurchaseOrder
);

// Admin, Procurement Officer, Manager and Vendor
router.get(
  "/",
  requireRoles(
    "Admin",
    "Procurement Officer",
    "Manager/Approver",
    "Vendor"
  ),
  getPurchaseOrders
);

router.get(
  "/:id",
  requireRoles(
    "Admin",
    "Procurement Officer",
    "Manager/Approver",
    "Vendor"
  ),
  getPurchaseOrderById
);

// Only authorized internal staff can update PO status
router.patch(
  "/:id/status",
  requireRoles("Admin", "Procurement Officer"),
  updatePurchaseOrderStatus
);

export default router;
