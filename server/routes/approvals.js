
import { Router } from "express";

import {
  createApproval,
  getApprovals,
  getApprovalById,
  decideApproval
} from "../controllers/approvalController.js";

import {
  requireAuth,
  requireRoles
} from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);

// Procurement Officer or Admin submits selected quotation
router.post(
  "/",
  requireRoles("Procurement Officer", "Admin"),
  createApproval
);

// Authorized staff view approval requests
router.get(
  "/",
  requireRoles("Procurement Officer", "Manager/Approver", "Admin"),
  getApprovals
);

// View one approval with timeline
router.get(
  "/:id",
  requireRoles("Procurement Officer", "Manager/Approver", "Admin"),
  getApprovalById
);

// Manager or Admin approves/rejects
router.patch(
  "/:id/decision",
  requireRoles("Manager/Approver", "Admin"),
  decideApproval
);

export default router;
