
import mongoose from "mongoose";
import crypto from "crypto";

const rfqItemSchema = new mongoose.Schema(
  {
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    unit: {
      type: String,
      default: "Nos",
      trim: true,
    },
  },
  { _id: true }
);

const attachmentSchema = new mongoose.Schema(
  {
    fileName: String,
    fileUrl: String,
    mimeType: String,
  },
  { _id: false }
);

const rfqSchema = new mongoose.Schema(
  {
    rfqNumber: {
      type: String,
      unique: true,
      index: true,
      default: () =>
        `RFQ-${Date.now()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    items: {
      type: [rfqItemSchema],
      validate: {
        validator: (items) => items.length > 0,
        message: "At least one product or service is required.",
      },
    },

    deadline: {
      type: Date,
      required: true,
    },

    assignedVendors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Vendor",
        required: true,
      },
    ],

    attachments: [attachmentSchema],

    status: {
      type: String,
      enum: [
        "Draft",
        "Published",
        "Closed",
        "Cancelled",
        "Awarded",
      ],
      default: "Published",
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    selectedQuotation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quotation",
      default: null,
    },
  },
  { timestamps: true }
);

rfqSchema.index({ assignedVendors: 1, deadline: 1 });

const RFQ = mongoose.model("RFQ", rfqSchema);

export default RFQ;
