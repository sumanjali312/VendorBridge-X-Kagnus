import { Router } from "express";

import {
  submitQuotation,
  updateQuotation,
  getQuotations,
  compareQuotations,
  selectQuotation
} from "../controllers/quotationController.js";

import {
  requireAuth,
  requireRoles
} from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

// Vendor submits quotation
router.post(
  "/rfq/:rfqId",
  requireRoles("Vendor"),
  submitQuotation
);

// Vendor edits own quotation before deadline
router.patch(
  "/:quotationId",
  requireRoles("Vendor"),
  updateQuotation
);

// Staff and vendors view permitted quotations
router.get(
  "/",
  requireRoles(
    "Admin",
    "Procurement Officer",
    "Manager/Approver",
    "Vendor"
  ),
  getQuotations
);

// Staff compares quotations
router.get(
  "/rfq/:rfqId/compare",
  requireRoles(
    "Admin",
    "Procurement Officer",
    "Manager/Approver"
  ),
  compareQuotations
);

// Staff selects winning quotation
router.patch(
  "/rfq/:rfqId/select/:quotationId",
  requireRoles("Admin", "Procurement Officer"),
  selectQuotation
);

export default router;