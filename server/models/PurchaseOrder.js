import mongoose from "mongoose";
import crypto from "crypto";

const purchaseOrderItemSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      default: ""
    },

    quantity: {
      type: Number,
      required: true,
      min: 1
    },

    unit: {
      type: String,
      default: "Nos"
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0
    }
  },
  { _id: true }
);

const purchaseOrderSchema = new mongoose.Schema(
  {
    poNumber: {
      type: String,
      unique: true,
      default: () =>
        `PO-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
    },

    approval: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Approval",
      required: true,
      unique: true
    },

    quotation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quotation",
      required: true
    },

    rfq: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RFQ",
      required: true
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

    items: {
      type: [purchaseOrderItemSchema],
      required: true,
      validate: {
        validator: items => items.length > 0,
        message: "Purchase order must contain at least one item."
      }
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

    grandTotal: {
      type: Number,
      required: true,
      min: 0
    },

    status: {
      type: String,
      enum: [
        "Issued",
        "Partially Received",
        "Completed",
        "Cancelled"
      ],
      default: "Issued"
    },

    orderDate: {
      type: Date,
      default: Date.now
    },

    expectedDeliveryDate: {
      type: Date,
      default: null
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

purchaseOrderSchema.index({ vendor: 1, createdAt: -1 });
purchaseOrderSchema.index({ rfq: 1 });

const PurchaseOrder = mongoose.model(
  "PurchaseOrder",
  purchaseOrderSchema
);

export default PurchaseOrder;