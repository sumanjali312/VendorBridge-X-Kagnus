import mongoose from "mongoose";
import crypto from "crypto";

const invoiceSchema = new mongoose.Schema(
  {
    invoiceNumber: {
      type: String,
      unique: true,
      default: () =>
        `INV-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
    },

    purchaseOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "PurchaseOrder",
      required: true,
      unique: true
    },

    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    invoiceDate: {
      type: Date,
      default: Date.now
    },

    dueDate: {
      type: Date,
      required: true
    },

    currency: {
      type: String,
      default: "INR"
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0
    },

    taxPercent: {
      type: Number,
      default: 0,
      min: 0,
      max: 100
    },

    taxAmount: {
      type: Number,
      default: 0,
      min: 0
    },

    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },

    paidAmount: {
      type: Number,
      default: 0,
      min: 0
    },

    balanceAmount: {
      type: Number,
      required: true,
      min: 0
    },

    status: {
      type: String,
      enum: [
        "Draft",
        "Issued",
        "Partially Paid",
        "Paid",
        "Overdue",
        "Cancelled"
      ],
      default: "Issued"
    },

    notes: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

invoiceSchema.index({ vendor: 1, createdAt: -1 });
invoiceSchema.index({ status: 1, dueDate: 1 });

const Invoice = mongoose.model("Invoice", invoiceSchema);

export default Invoice;