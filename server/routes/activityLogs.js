
import express from "express";
import { getActivityLogs } from "../controllers/activityLogController.js";
import { requireAuth, requireRoles } from "../middleware/auth.js";

const router = express.Router();

router.use(requireAuth);

router.get(
  "/",
  requireRoles(
    "Admin",
    "Procurement Officer",
    "Manager/Approver",
    "Vendor"
  ),
  getActivityLogs
);

export default router;
