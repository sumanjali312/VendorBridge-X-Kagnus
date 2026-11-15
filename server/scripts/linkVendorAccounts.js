
import dotenv from "dotenv";
import mongoose from "mongoose";

import User from "../models/User.js";
import Vendor from "../models/Vendor.js";

dotenv.config();

async function linkExistingVendor() {
  try {
    const email = process.argv[2]?.trim().toLowerCase();

    if (!email) {
      console.log(
        "Usage: node scripts/linkExistingVendor.js vendor-email"
      );
      process.exitCode = 1;
      return;
    }

    await mongoose.connect(process.env.MONGODB_URI);

    console.log("MongoDB connected.");

    // Find the existing Vendor login account.
    const user = await User.findOne({
      email,
      role: "Vendor"
    });

    if (!user) {
      console.log("Vendor login account not found.");
      return;
    }

    // Find the matching Active Vendor record.
    const vendor = await Vendor.findOne({
      email,
      status: "Active"
    });

    if (!vendor) {
      console.log(
        "No Active Vendor record found for this email."
      );
      return;
    }

    // Do not overwrite another account's link.
    if (vendor.user) {
      if (vendor.user.equals(user._id)) {
        console.log("This Vendor account is already linked.");
      } else {
        console.log(
          "This Vendor record is already linked to another account."
        );
      }
      return;
    }

    // Do not link one user to multiple vendor records.
    const existingLink = await Vendor.findOne({
      user: user._id
    });

    if (existingLink) {
      console.log(
        "This user is already linked to another Vendor record."
      );
      return;
    }

    // Link only the exact matching, verified email record.
    const updatedVendor = await Vendor.findOneAndUpdate(
      {
        _id: vendor._id,
        $or: [
          { user: { $exists: false } },
          { user: null }
        ]
      },
      {
        $set: { user: user._id }
      },
      { new: true }
    );

    if (!updatedVendor) {
      console.log("Linking failed. Please check the record.");
      return;
    }

    console.log("Vendor account linked successfully!");
    console.log("Vendor:", updatedVendor.name);
    console.log("Email:", updatedVendor.email);
    console.log("Status:", updatedVendor.status);
    console.log("User ID:", user._id);

  } catch (error) {
    console.error("Linking error:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

linkExistingVendor();
