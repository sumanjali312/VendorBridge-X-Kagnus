
import { Router } from "express";

import {
  getVendors,
  getVendor,
  createVendor,
  updateVendor,
  deleteVendor
} from "../controllers/vendorController.js";

import {
  requireAuth,
  requireRoles
} from "../middleware/auth.js";

const router = Router();

const canManageVendors = requireRoles(
  "Admin",
  "Procurement Officer"
);

router.use(requireAuth);

// Admin, Procurement Officer and Manager can view.
router.get(
  "/",
  requireRoles("Admin", "Procurement Officer", "Manager/Approver"),
  getVendors
);

router.get(
  "/:vendorId",
  requireRoles("Admin", "Procurement Officer", "Manager/Approver"),
  getVendor
);

// Only Admin and Procurement Officer can modify.
router.post("/", canManageVendors, createVendor);
router.patch("/:vendorId", canManageVendors, updateVendor);
router.delete("/:vendorId", canManageVendors, deleteVendor);

export default router;
