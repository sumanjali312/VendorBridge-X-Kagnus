
import crypto from "crypto";
import mongoose from "mongoose";

import User, { USER_ROLES } from "../models/User.js";
import Vendor from "../models/Vendor.js";
import AdminBootstrapLock from "../models/AdminBootstrapLock.js";

import {
  SESSION_COOKIE,
  clearSessionCookieOptions,
  setSessionCookie
} from "../middleware/auth.js";

// Return safe user information without password.
function safeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    country: user.country,
    role: user.role
  };
}

// Securely compare two secrets.
function safeCompareSecrets(suppliedSecret, expectedSecret) {
  if (
    typeof suppliedSecret !== "string" ||
    typeof expectedSecret !== "string"
  ) {
    return false;
  }

  const suppliedBuffer = Buffer.from(suppliedSecret, "utf8");
  const expectedBuffer = Buffer.from(expectedSecret, "utf8");

  if (suppliedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    suppliedBuffer,
    expectedBuffer
  );
}

// PUBLIC USER REGISTRATION
export async function register(request, response, next) {
  let user;
  let createdVendor = false;
  let linkedVendorId = null;

  try {
    const {
      name,
      email,
      password,
      phone,
      country,
      additionalInfo,
      role
    } = request.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      !password
    ) {
      return response.status(400).json({
        message: "Name, email and password are required."
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 10
    ) {
      return response.status(400).json({
        message: "Password must contain 8 to 10 characters."
      });
    }

    // Admin cannot register through public registration.
    const publicRoles = USER_ROLES.filter(
      item => item !== "Admin"
    );

    const selectedRole = role || "Vendor";

    if (!publicRoles.includes(selectedRole)) {
      return response.status(400).json({
        message: "Invalid registration role."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check duplicate user account.
    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return response.status(409).json({
        message: "An account with this email already exists."
      });
    }

    // Find an existing vendor record.
    let existingVendor = null;

    if (selectedRole === "Vendor") {
      existingVendor = await Vendor.findOne({
        email: normalizedEmail
      });

      // Never link a vendor record already owned by another user.
      if (existingVendor?.user) {
        return response.status(409).json({
          message:
            "This vendor is already linked to an account. Please contact Procurement."
        });
      }
    }

    // Create user account.
    user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone || "",
      country: country || "India",
      additionalInfo: additionalInfo || "",
      role: selectedRole
    });

    if (selectedRole === "Vendor" && existingVendor) {
      // Automatically link the existing vendor record.
      existingVendor.user = user._id;

      await existingVendor.save();

      linkedVendorId = existingVendor._id;
    }

    // Create a new Pending vendor if no existing record exists.
    if (selectedRole === "Vendor" && !existingVendor) {
      await Vendor.create({
        name: name.trim(),
        category: "General",
        contactName: name.trim(),
        email: normalizedEmail,
        phone: phone || "",
        status: "Pending",
        user: user._id,
        createdBy: user._id
      });

      createdVendor = true;
    }

    setSessionCookie(response, user);

    let message = "Registration successful.";

    if (linkedVendorId && existingVendor.status === "Active") {
      message =
        "Registration successful. Your existing Active Vendor account has been linked.";
    } else if (linkedVendorId) {
      message =
        "Registration successful. Your vendor account has been linked and is waiting for Procurement approval.";
    } else if (createdVendor) {
      message =
        "Registration successful. Your new vendor account is waiting for Procurement approval.";
    }

    return response.status(201).json({
      message,
      user: safeUser(user)
    });

  } catch (error) {
    // Roll back a newly created vendor record.
    if (createdVendor && user?._id) {
      await Vendor.deleteOne({
        user: user._id
      }).catch(() => {});
    }

    // Remove the link if registration fails.
    if (linkedVendorId && user?._id) {
      await Vendor.updateOne(
        {
          _id: linkedVendorId,
          user: user._id
        },
        {
          $unset: { user: 1 }
        }
      ).catch(() => {});
    }

    // Remove the user if registration fails.
    if (user?._id) {
      await User.findByIdAndDelete(user._id).catch(() => {});
    }

    if (error.code === 11000) {
      return response.status(409).json({
        message:
          "This email or vendor account is already registered."
      });
    }

    next(error);
  }
}

// USER LOGIN
export async function login(request, response, next) {
  try {
    const { email, password } = request.body;

    if (
      typeof email !== "string" ||
      !email.trim() ||
      typeof password !== "string" ||
      !password
    ) {
      return response.status(400).json({
        message: "Email and password are required."
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase()
    }).select("+password");

    if (!user || user.disabled) {
      return response.status(401).json({
        message: "Invalid email or password."
      });
    }

    const validPassword = await user.verifyPassword(password);

    if (!validPassword) {
      return response.status(401).json({
        message: "Invalid email or password."
      });
    }

    setSessionCookie(response, user);

    return response.json({
      message: "Login successful.",
      user: safeUser(user)
    });

  } catch (error) {
    next(error);
  }
}

// USER LOGOUT
export function logout(request, response) {
  response.clearCookie(
    SESSION_COOKIE,
    clearSessionCookieOptions()
  );

  return response.json({
    message: "Logged out successfully."
  });
}

// GET CURRENT LOGGED-IN USER
export function currentUser(request, response) {
  return response.json({
    user: safeUser(request.user)
  });
}

// FIRST ADMIN BOOTSTRAP
export async function bootstrapAdmin(request, response, next) {
  let lockCreated = false;

  try {
    const suppliedSecret =
      request.headers["x-admin-bootstrap-secret"];

    const expectedSecret =
      process.env.ADMIN_BOOTSTRAP_SECRET;

    if (!safeCompareSecrets(suppliedSecret, expectedSecret)) {
      return response.status(403).json({
        message: "Invalid Admin setup secret."
      });
    }

    const { name, email, password } = request.body;

    if (
      typeof name !== "string" ||
      !name.trim() ||
      typeof email !== "string" ||
      !email.trim() ||
      !password
    ) {
      return response.status(400).json({
        message: "Name, email and password are required."
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 10
    ) {
      return response.status(400).json({
        message: "Password must contain 8 to 10 characters."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check whether the first Admin was already created.
    const existingLock = await AdminBootstrapLock.findById(
      "first-admin"
    );

    if (existingLock) {
      return response.status(409).json({
        message: "First Admin has already been created."
      });
    }

    // Unique lock prevents simultaneous first-admin creation.
    await AdminBootstrapLock.create({
      _id: "first-admin"
    });

    lockCreated = true;

    const admin = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "Admin"
    });

    setSessionCookie(response, admin);

    return response.status(201).json({
      message: "First Admin account created successfully.",
      user: safeUser(admin)
    });

  } catch (error) {
    if (lockCreated) {
      await AdminBootstrapLock.deleteOne({
        _id: "first-admin"
      }).catch(() => {});
    }

    if (error.code === 11000) {
      return response.status(409).json({
        message:
          "Admin already exists or email is already registered."
      });
    }

    next(error);
  }
}

// UPDATE USER ROLE (ADMIN ONLY - PROTECT ROUTE IN ROUTER)
export async function updateUserRole(request, response, next) {
  try {
    const { role } = request.body;

    if (!USER_ROLES.includes(role)) {
      return response.status(400).json({
        message: "Invalid user role."
      });
    }

    if (!mongoose.isValidObjectId(request.params.userId)) {
      return response.status(400).json({
        message: "Invalid user ID."
      });
    }

    const user = await User.findByIdAndUpdate(
      request.params.userId,
      { role },
      {
        new: true,
        runValidators: true
      }
    );

    if (!user) {
      return response.status(404).json({
        message: "User not found."
      });
    }

    return response.json({
      message: "User role updated successfully.",
      user: safeUser(user)
    });

  } catch (error) {
    next(error);
  }
}
