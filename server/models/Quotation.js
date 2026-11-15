
import mongoose from "mongoose";

const quotationSchema = new mongoose.Schema(
  {
    rfq: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "RFQ",
      required: true,
    },

    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Vendor",
      required: true,
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0.01,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0.01,
    },

    currency: {
      type: String,
      default: "INR",
    },

    deliveryDays: {
      type: Number,
      required: true,
      min: 1,
    },

    notes: {
      type: String,
      default: "",
      trim: true,
    },

    status: {
      type: String,
      enum: ["Submitted", "Selected", "Rejected", "Withdrawn"],
      default: "Submitted",
    },

    submittedAt: {
      type: Date,
      default: Date.now,
    },

    updatedBeforeDeadline: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// One quotation per vendor for each RFQ.
quotationSchema.index(
  { rfq: 1, vendor: 1 },
  { unique: true }
);

const Quotation = mongoose.model("Quotation", quotationSchema);

export default Quotation;
