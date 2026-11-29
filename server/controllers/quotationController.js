
import mongoose from "mongoose";

import RFQ from "../models/RFQ.js";
import Vendor from "../models/Vendor.js";
import Quotation from "../models/Quotation.js";
import Approval from "../models/Approval.js";

// =====================================================
// HELPER: GET ACTIVE VENDOR LINKED TO USER
// =====================================================

async function getLinkedVendor(userId) {
  return Vendor.findOne({
    user: userId,
    status: "Active"
  });
}

// =====================================================
// 1. SUBMIT QUOTATION
// =====================================================

export async function submitQuotation(request, response, next) {
  try {
    const { rfqId } = request.params;
    const { unitPrice, totalPrice, deliveryDays, notes } = request.body;

    if (!mongoose.isValidObjectId(rfqId)) {
      return response.status(400).json({
        message: "Invalid RFQ ID."
      });
    }

    const price = Number(unitPrice);
    const total = Number(totalPrice);
    const days = Number(deliveryDays);

    if (
      !Number.isFinite(price) ||
      price <= 0 ||
      !Number.isFinite(total) ||
      total <= 0 ||
      !Number.isInteger(days) ||
      days < 1
    ) {
      return response.status(400).json({
        message: "Enter valid prices and delivery days."
      });
    }

    const vendor = await getLinkedVendor(request.user._id);

    if (!vendor) {
      return response.status(403).json({
        message: "Your account is not linked to an active vendor."
      });
    }

    const rfq = await RFQ.findById(rfqId);

    if (!rfq) {
      return response.status(404).json({
        message: "RFQ not found."
      });
    }

    const assigned = rfq.assignedVendors.some(
      (id) => id.equals(vendor._id)
    );

    if (!assigned) {
      return response.status(403).json({
        message: "Your vendor is not assigned to this RFQ."
      });
    }

    if (
      rfq.status !== "Published" ||
      new Date(rfq.deadline) <= new Date()
    ) {
      return response.status(400).json({
        message: "This RFQ is closed or its deadline has passed."
      });
    }

    const existing = await Quotation.findOne({
      rfq: rfq._id,
      vendor: vendor._id
    });

    if (existing) {
      return response.status(409).json({
        message: "You have already submitted a quotation. Use the edit option."
      });
    }

    const quotation = await Quotation.create({
      rfq: rfq._id,
      vendor: vendor._id,
      unitPrice: price,
      totalPrice: total,
      currency: "INR",
      deliveryDays: days,
      notes: notes || "",
      status: "Submitted"
    });

    return response.status(201).json({
      message: "Quotation submitted successfully.",
      quotation
    });

  } catch (error) {
    next(error);
  }
}

// =====================================================
// 2. UPDATE QUOTATION
// =====================================================

export async function updateQuotation(request, response, next) {
  try {
    const { quotationId } = request.params;

    if (!mongoose.isValidObjectId(quotationId)) {
      return response.status(400).json({
        message: "Invalid quotation ID."
      });
    }

    const vendor = await getLinkedVendor(request.user._id);

    if (!vendor) {
      return response.status(403).json({
        message: "Your account is not linked to an active vendor."
      });
    }

    const quotation = await Quotation.findOne({
      _id: quotationId,
      vendor: vendor._id
    });

    if (!quotation) {
      return response.status(404).json({
        message: "Quotation not found for your vendor account."
      });
    }

    const rfq = await RFQ.findById(quotation.rfq);

    if (
      !rfq ||
      rfq.status !== "Published" ||
      new Date(rfq.deadline) <= new Date()
    ) {
      return response.status(400).json({
        message: "The quotation can no longer be edited."
      });
    }

    if (quotation.status !== "Submitted") {
      return response.status(400).json({
        message: "This quotation cannot be edited."
      });
    }

    const {
      unitPrice,
      totalPrice,
      deliveryDays,
      notes
    } = request.body;

    if (unitPrice !== undefined) {
      const value = Number(unitPrice);

      if (!Number.isFinite(value) || value <= 0) {
        return response.status(400).json({
          message: "Enter a valid unit price."
        });
      }

      quotation.unitPrice = value;
    }

    if (totalPrice !== undefined) {
      const value = Number(totalPrice);

      if (!Number.isFinite(value) || value <= 0) {
        return response.status(400).json({
          message: "Enter a valid total price."
        });
      }

      quotation.totalPrice = value;
    }

    if (deliveryDays !== undefined) {
      const value = Number(deliveryDays);

      if (!Number.isInteger(value) || value < 1) {
        return response.status(400).json({
          message: "Delivery days must be at least 1."
        });
      }

      quotation.deliveryDays = value;
    }

    if (notes !== undefined) {
      quotation.notes = String(notes).trim();
    }

    quotation.updatedBeforeDeadline = true;

    await quotation.save();

    return response.json({
      message: "Quotation updated successfully.",
      quotation
    });

  } catch (error) {
    next(error);
  }
}

// =====================================================
// 3. GET QUOTATIONS
// =====================================================

export async function getQuotations(request, response, next) {
  try {
    const filter = {};

    if (request.user.role === "Vendor") {
      const vendor = await getLinkedVendor(request.user._id);

      if (!vendor) {
        return response.status(403).json({
          message: "Your account is not linked to an active vendor."
        });
      }

      filter.vendor = vendor._id;
    }

    if (request.query.rfqId) {
      if (!mongoose.isValidObjectId(request.query.rfqId)) {
        return response.status(400).json({
          message: "Invalid RFQ ID."
        });
      }

      filter.rfq = request.query.rfqId;
    }

    const quotations = await Quotation.find(filter)
      .populate("vendor", "name email category")
      .populate("rfq", "rfqNumber title deadline status")
      .sort({ totalPrice: 1 });

    return response.status(200).json({
      count: quotations.length,
      quotations
    });

  } catch (error) {
    next(error);
  }
}

// =====================================================
// 4. COMPARE QUOTATIONS
// =====================================================

export async function compareQuotations(request, response, next) {
  try {
    const { rfqId } = request.params;

    if (!mongoose.isValidObjectId(rfqId)) {
      return response.status(400).json({
        message: "Invalid RFQ ID."
      });
    }

    const rfq = await RFQ.findById(rfqId);

    if (!rfq) {
      return response.status(404).json({
        message: "RFQ not found."
      });
    }

    const quotations = await Quotation.find({
      rfq: rfqId,
      status: {
        $in: ["Submitted", "Selected"]
      }
    })
      .populate("vendor", "name email category status")
      .sort({
        totalPrice: 1,
        deliveryDays: 1
      });

    return response.status(200).json({
      rfq,
      count: quotations.length,
      quotations
    });

  } catch (error) {
    next(error);
  }
}

// =====================================================
// 5. SELECT QUOTATION AND CREATE APPROVAL
// =====================================================

export async function selectQuotation(request, response, next) {
  try {
    const { rfqId, quotationId } = request.params;

    if (
      !mongoose.isValidObjectId(rfqId) ||
      !mongoose.isValidObjectId(quotationId)
    ) {
      return response.status(400).json({
        message: "Invalid RFQ or quotation ID."
      });
    }

    const rfq = await RFQ.findById(rfqId);

    if (!rfq) {
      return response.status(404).json({
        message: "RFQ not found."
      });
    }

    const quotation = await Quotation.findOne({
      _id: quotationId,
      rfq: rfqId
    });

    if (!quotation) {
      return response.status(404).json({
        message: "Quotation not found for this RFQ."
      });
    }

    if (!quotation.vendor) {
      return response.status(400).json({
        message: "Quotation vendor information is missing."
      });
    }

    // Check for an existing approval first.
    let approval = await Approval.findOne({
      quotation: quotation._id
    });

    if (approval) {
      const populatedApproval = await Approval.findById(approval._id)
        .populate("quotation")
        .populate("rfq")
        .populate("vendor")
        .populate("requestedBy", "name email role")
        .populate("decidedBy", "name email role");

      return response.status(200).json({
        success: true,
        message: "Approval request already exists.",
        quotation,
        approval: populatedApproval
      });
    }

    // RECOVERY FIX:
    // An Awarded RFQ can create a missing approval ONLY
    // if its selectedQuotation matches this exact quotation.

    if (rfq.status === "Awarded") {
      if (
        !rfq.selectedQuotation ||
        rfq.selectedQuotation.toString() !== quotation._id.toString()
      ) {
        return response.status(400).json({
          message: "This RFQ has already been awarded to another quotation."
        });
      }

    } else if (!["Published", "Closed"].includes(rfq.status)) {
      return response.status(400).json({
        message: "This RFQ cannot be submitted for approval."
      });
    }

    if (
      quotation.status !== "Submitted" &&
      quotation.status !== "Selected"
    ) {
      return response.status(400).json({
        message: "This quotation cannot be selected."
      });
    }

    // Mark quotation as Selected if needed.
    if (quotation.status !== "Selected") {
      quotation.status = "Selected";
      await quotation.save();
    }

    // Create the missing Pending approval.
    try {
      approval = await Approval.create({
        quotation: quotation._id,
        rfq: rfq._id,
        vendor: quotation.vendor,
        requestedBy: request.user._id,
        status: "Pending",
        timeline: [
          {
            action: "Submitted",
            remarks: "Quotation submitted for manager approval.",
            performedBy: request.user._id,
            performedAt: new Date()
          }
        ]
      });

    } catch (error) {
      if (error.code === 11000) {
        approval = await Approval.findOne({
          quotation: quotation._id
        });
      } else {
        throw error;
      }
    }

    if (!approval) {
      return response.status(500).json({
        message: "Quotation selected, but approval creation failed."
      });
    }

    const populatedApproval = await Approval.findById(approval._id)
      .populate("quotation")
      .populate("rfq")
      .populate("vendor")
      .populate("requestedBy", "name email role")
      .populate("decidedBy", "name email role");

    return response.status(201).json({
      success: true,
      message: "Quotation selected and approval request created successfully.",
      quotation,
      approval: populatedApproval
    });

  } catch (error) {
    console.error("Select quotation error:", error);
    next(error);
  }
}
