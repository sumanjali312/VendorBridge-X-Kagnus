import { Router } from "express";

import {
  createRFQ,
  getRFQs,
  getRFQ,
  updateRFQ,
  closeRFQ
} from "../controllers/rfqController.js";

import {
  requireAuth,
  requireRoles
} from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

// Create RFQ
router.post(
  "/",
  requireRoles("Admin", "Procurement Officer"),
  createRFQ
);

// List RFQs
router.get("/", getRFQs);

// View one RFQ
router.get("/:rfqId", getRFQ);

// Update RFQ
router.patch(
  "/:rfqId",
  requireRoles("Admin", "Procurement Officer"),
  updateRFQ
);

// Close RFQ
router.patch(
  "/:rfqId/close",
  requireRoles("Admin", "Procurement Officer"),
  closeRFQ
);

export default router;