
import mongoose from "mongoose";

const approvalTimelineSchema = new mongoose.Schema(
  {
    action: {
      type: String,
      enum: ["Submitted", "Approved", "Rejected"],
      required: true
    },
    remarks: {
      type: String,
      default: "",
      trim: true
    },
    performedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    performedAt: {
      type: Date,
      default: Date.now
    }
  },
  { _id: false }
);

const approvalSchema = new mongoose.Schema(
  {
    quotation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quotation",
      required: true,
      unique: true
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

    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending"
    },

    remarks: {
      type: String,
      default: "",
      trim: true
    },

    decidedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    decidedAt: {
      type: Date,
      default: null
    },

    timeline: {
      type: [approvalTimelineSchema],
      default: []
    }
  },
  { timestamps: true }
);

approvalSchema.index({ status: 1, createdAt: -1 });

const Approval = mongoose.model("Approval", approvalSchema);

export default Approval;
