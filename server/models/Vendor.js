
import mongoose from "mongoose";

const vendorSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true,
    maxlength: 150
  },

  category: {
    type: String,
    required: true,
    trim: true
  },

  gstNumber: {
    type: String,
    trim: true,
    uppercase: true,
    default: ""
  },

  contactName: {
    type: String,
    trim: true,
    default: ""
  },

  email: {
    type: String,
    trim: true,
    lowercase: true,
    default: ""
  },

  phone: {
    type: String,
    trim: true,
    default: ""
  },

  status: {
    type: String,
    enum: ["Pending", "Active", "Inactive"],
    default: "Pending"
  },

  // Registered User account linked to this vendor
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    default: undefined
  },

  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true
  }

}, { timestamps: true });

// One registered account can belong to only one vendor.
vendorSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: {
      user: { $type: "objectId" }
    }
  }
);

const Vendor = mongoose.model("Vendor", vendorSchema);

export default Vendor;
