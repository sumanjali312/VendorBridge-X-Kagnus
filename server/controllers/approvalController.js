
import mongoose from "mongoose";

import Approval from "../models/Approval.js";
import Quotation from "../models/Quotation.js";
import RFQ from "../models/RFQ.js";

// Validate MongoDB ObjectId
const isValidId = (id) =>
  typeof id === "string" &&
  mongoose.Types.ObjectId.isValid(id);

// Populate approval information
const populateApproval = (query) =>
  query
    .populate("quotation")
    .populate("rfq")
    .populate("vendor")
    .populate("requestedBy", "name email role")
    .populate("decidedBy", "name email role");

// =====================================================
// 1. CREATE APPROVAL
// Procurement Officer / Admin
// POST /api/approvals
// =====================================================

export const createApproval = async (req, res) => {
  try {
    const { quotationId } = req.body;

    if (!req.user?._id) {
      return res.status(401).json({
        message: "Authentication is required.",
      });
    }

    if (!isValidId(quotationId)) {
      return res.status(400).json({
        message: "Valid quotation ID is required.",
      });
    }

    const quotation = await Quotation.findById(quotationId);

    if (!quotation) {
      return res.status(404).json({
        message: "Quotation not found.",
      });
    }

    if (quotation.status !== "Selected") {
      return res.status(400).json({
        message:
          "Only selected quotations can be submitted for approval.",
      });
    }

    if (!quotation.rfq || !quotation.vendor) {
      return res.status(400).json({
        message: "Quotation RFQ or Vendor details are missing.",
      });
    }

    const rfq = await RFQ.findById(quotation.rfq);

    if (!rfq) {
      return res.status(404).json({
        message: "Related RFQ not found.",
      });
    }

    // Prevent duplicate approval
    const existingApproval = await Approval.findOne({
      quotation: quotation._id,
    });

    if (existingApproval) {
      return res.status(409).json({
        message: "Approval request already exists.",
        approval: await populateApproval(
          Approval.findById(existingApproval._id)
        ),
      });
    }

    const approval = await Approval.create({
      quotation: quotation._id,
      rfq: quotation.rfq,
      vendor: quotation.vendor,
      requestedBy: req.user._id,
      status: "Pending",
      timeline: [
        {
          action: "Submitted",
          remarks: "Quotation submitted for approval.",
          performedBy: req.user._id,
          performedAt: new Date(),
        },
      ],
    });

    const populatedApproval = await populateApproval(
      Approval.findById(approval._id)
    );

    return res.status(201).json({
      success: true,
      message: "Approval request created successfully.",
      approval: populatedApproval,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "Approval request already exists for this quotation.",
      });
    }

    console.error("Create approval error:", error);

    return res.status(500).json({
      message: "Failed to create approval request.",
    });
  }
};

// =====================================================
// 2. GET ALL APPROVALS
// GET /api/approvals
// =====================================================

export const getApprovals = async (req, res) => {
  try {
    const filter = {};

    if (req.query.status) {
      const allowedStatuses = [
        "Pending",
        "Approved",
        "Rejected",
      ];

      if (!allowedStatuses.includes(req.query.status)) {
        return res.status(400).json({
          message: "Invalid approval status filter.",
        });
      }

      filter.status = req.query.status;
    }

    const approvals = await populateApproval(
      Approval.find(filter).sort({ createdAt: -1 })
    );

    return res.status(200).json({
      success: true,
      count: approvals.length,
      approvals,
    });
  } catch (error) {
    console.error("Get approvals error:", error);

    return res.status(500).json({
      message: "Failed to fetch approvals.",
    });
  }
};

// =====================================================
// 3. GET SINGLE APPROVAL
// GET /api/approvals/:id
// =====================================================

export const getApprovalById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Invalid approval ID.",
      });
    }

    const approval = await populateApproval(
      Approval.findById(id)
    );

    if (!approval) {
      return res.status(404).json({
        message: "Approval not found.",
      });
    }

    return res.status(200).json({
      success: true,
      approval,
    });
  } catch (error) {
    console.error("Get approval error:", error);

    return res.status(500).json({
      message: "Failed to fetch approval.",
    });
  }
};

// =====================================================
// 4. APPROVE OR REJECT
// PATCH /api/approvals/:id/decision
// Manager / Approver / Admin
// =====================================================

export const decideApproval = async (req, res) => {
  try {
    const { id } = req.params;
    const { decision, remarks = "" } = req.body;

    if (!req.user?._id) {
      return res.status(401).json({
        message: "Authentication is required.",
      });
    }

    if (!isValidId(id)) {
      return res.status(400).json({
        message: "Invalid approval ID.",
      });
    }

    if (!["Approved", "Rejected"].includes(decision)) {
      return res.status(400).json({
        message: "Decision must be Approved or Rejected.",
      });
    }

    if (typeof remarks !== "string") {
      return res.status(400).json({
        message: "Remarks must be text.",
      });
    }

    if (decision === "Rejected" && remarks.trim().length < 2) {
      return res.status(400).json({
        message: "Please provide a reason for rejection.",
      });
    }

    const existingApproval = await Approval.findOne({
      _id: id,
      status: "Pending",
    });

    if (!existingApproval) {
      return res.status(404).json({
        message: "Pending approval not found or already decided.",
      });
    }

    const rfq = await RFQ.findById(existingApproval.rfq);

    if (!rfq) {
      return res.status(404).json({
        message: "Related RFQ not found.",
      });
    }

    const decisionTime = new Date();
    const finalRemarks = remarks.trim();

    // Update only a Pending approval
    const updatedApproval = await Approval.findOneAndUpdate(
      {
        _id: id,
        status: "Pending",
      },
      {
        $set: {
          status: decision,
          remarks: finalRemarks,
          decidedBy: req.user._id,
          decidedAt: decisionTime,
        },
        $push: {
          timeline: {
            action: decision,
            remarks: finalRemarks,
            performedBy: req.user._id,
            performedAt: decisionTime,
          },
        },
      },
      {
        new: true,
        runValidators: true,
      }
    );

    if (!updatedApproval) {
      return res.status(409).json({
        message: "This approval has already been decided.",
      });
    }

    // Award RFQ only after approval
    if (decision === "Approved") {
      const updatedRFQ = await RFQ.findByIdAndUpdate(
        existingApproval.rfq,
        {
          $set: {
            status: "Awarded",
            selectedQuotation: existingApproval.quotation,
          },
        },
        {
          new: true,
          runValidators: true,
        }
      );

      if (!updatedRFQ) {
        console.error(
          "Approval recorded, but RFQ update failed:",
          existingApproval.rfq
        );

        return res.status(500).json({
          message:
            "Approval was recorded, but RFQ update failed. Please check the RFQ.",
        });
      }
    }

    const populatedApproval = await populateApproval(
      Approval.findById(updatedApproval._id)
    );

    return res.status(200).json({
      success: true,
      message: `Quotation ${decision.toLowerCase()} successfully.`,
      approval: populatedApproval,
    });
  } catch (error) {
    console.error("Decide approval error:", error);

    return res.status(500).json({
      message: "Failed to update approval.",
    });
  }
};
