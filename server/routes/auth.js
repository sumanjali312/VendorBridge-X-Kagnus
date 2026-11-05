
import { Router } from "express";
import rateLimit from "express-rate-limit";

import {
  bootstrapAdmin,
  currentUser,
  login,
  logout,
  register,
  updateUserRole
} from "../controllers/authController.js";

import {
  requireAuth,
  requireRoles
} from "../middleware/auth.js";

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-8",
  legacyHeaders: false
});

const bootstrapLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 3,
  standardHeaders: "draft-8",
  legacyHeaders: false
});

router.post("/register", authLimiter, register);
router.post("/login", authLimiter, login);
router.post("/logout", logout);

router.get("/me", requireAuth, currentUser);

router.post(
  "/bootstrap-admin",
  bootstrapLimiter,
  bootstrapAdmin
);

router.patch(
  "/users/:userId/role",
  requireAuth,
  requireRoles("Admin"),
  updateUserRole
);

export default router;
