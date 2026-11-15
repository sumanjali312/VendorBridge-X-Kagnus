import mongoose from "mongoose";
import RFQ from "../models/RFQ.js";
import Vendor from "../models/Vendor.js";
import Quotation from "../models/Quotation.js";

const procurementRoles = [
  "Admin",
  "Procurement Officer"
];

const viewingRoles = [
  ...procurementRoles,
  "Manager/Approver"
];

async function getLinkedVendor(userId) {
  return Vendor.findOne({ user: userId, status: "Active" });
}

// CREATE RFQ
export async function createRFQ(request, response, next) {
  try {
    const {
      title,
      description,
      items,
      deadline,
      assignedVendors
    } = request.body;

    if (
      !title?.trim() ||
      !description?.trim() ||
      !Array.isArray(items) ||
      items.length === 0 ||
      !Array.isArray(assignedVendors) ||
      assignedVendors.length === 0 ||
      !deadline
    ) {
      return response.status(400).json({
        message: "Please provide all required RFQ details."
      });
    }

    const deadlineDate = new Date(deadline);

    if (
      Number.isNaN(deadlineDate.getTime()) ||
      deadlineDate <= new Date()
    ) {
      return response.status(400).json({
        message: "The RFQ deadline must be in the future."
      });
    }

    for (const item of items) {
      if (
        !item.productName?.trim() ||
        !Number.isFinite(Number(item.quantity)) ||
        Number(item.quantity) <= 0
      ) {
        return response.status(400).json({
          message: "Each item needs a product name and valid quantity."
        });
      }
    }

    const vendorIds = [...new Set(assignedVendors.map(String))];

    if (
      vendorIds.some(id => !mongoose.isValidObjectId(id))
    ) {
      return response.status(400).json({
        message: "One or more vendor IDs are invalid."
      });
    }

    const vendors = await Vendor.find({
      _id: { $in: vendorIds },
      status: "Active"
    });

    if (vendors.length !== vendorIds.length) {
      return response.status(400).json({
        message: "All assigned vendors must exist and be Active."
      });
    }

    const rfq = await RFQ.create({
      title: title.trim(),
      description: description.trim(),
      items,
      deadline: deadlineDate,
      assignedVendors: vendorIds,
      createdBy: request.user._id,
      status: "Published"
    });

    const populatedRFQ = await RFQ.findById(rfq._id)
      .populate("assignedVendors", "name email category status")
      .populate("createdBy", "name email");

    return response.status(201).json({
      message: "RFQ created successfully.",
      rfq: populatedRFQ
    });
  } catch (error) {
    next(error);
  }
}

// GET ALL RFQs
export async function getRFQs(request, response, next) {
  try {
    let filter = {};

    if (request.user.role === "Vendor") {
      const vendor = await getLinkedVendor(request.user._id);

      if (!vendor) {
        return response.status(403).json({
          message: "Your account is not linked to an active vendor."
        });
      }

      filter = {
        assignedVendors: vendor._id
      };
    } else if (!viewingRoles.includes(request.user.role)) {
      return response.status(403).json({
        message: "You are not authorized."
      });
    }

    const rfqs = await RFQ.find(filter)
      .populate("assignedVendors", "name email category")
      .populate("createdBy", "name email")
      .sort({ createdAt: -1 });

    return response.json({
      count: rfqs.length,
      rfqs
    });
  } catch (error) {
    next(error);
  }
}

// GET ONE RFQ
export async function getRFQ(request, response, next) {
  try {
    const { rfqId } = request.params;

    if (!mongoose.isValidObjectId(rfqId)) {
      return response.status(400).json({
        message: "Invalid RFQ ID."
      });
    }

    const rfq = await RFQ.findById(rfqId)
      .populate("assignedVendors", "name email category")
      .populate("createdBy", "name email");

    if (!rfq) {
      return response.status(404).json({
        message: "RFQ not found."
      });
    }

    if (request.user.role === "Vendor") {
      const vendor = await getLinkedVendor(request.user._id);

      if (
        !vendor ||
        !rfq.assignedVendors.some(
          assigned => assigned._id.equals(vendor._id)
        )
      ) {
        return response.status(403).json({
          message: "This RFQ is not assigned to your vendor account."
        });
      }
    } else if (!viewingRoles.includes(request.user.role)) {
      return response.status(403).json({
        message: "You are not authorized."
      });
    }

    return response.json({ rfq });
  } catch (error) {
    next(error);
  }
}

// UPDATE RFQ
export async function updateRFQ(request, response, next) {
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

    if (["Closed", "Cancelled", "Awarded"].includes(rfq.status)) {
      return response.status(400).json({
        message: "This RFQ can no longer be edited."
      });
    }

    const hasQuotations = await Quotation.exists({
      rfq: rfq._id
    });

    if (hasQuotations) {
      return response.status(400).json({
        message: "This RFQ cannot be edited after quotations are submitted."
      });
    }

    const {
      title,
      description,
      items,
      deadline,
      assignedVendors
    } = request.body;

    if (title !== undefined) {
      if (!title.trim()) {
        return response.status(400).json({
          message: "RFQ title cannot be empty."
        });
      }
      rfq.title = title.trim();
    }

    if (description !== undefined) {
      if (!description.trim()) {
        return response.status(400).json({
          message: "RFQ description cannot be empty."
        });
      }
      rfq.description = description.trim();
    }

    if (items !== undefined) {
      if (!Array.isArray(items) || items.length === 0) {
        return response.status(400).json({
          message: "At least one RFQ item is required."
        });
      }
      rfq.items = items;
    }

    if (deadline !== undefined) {
      const date = new Date(deadline);

      if (Number.isNaN(date.getTime()) || date <= new Date()) {
        return response.status(400).json({
          message: "The deadline must be in the future."
        });
      }

      rfq.deadline = date;
    }

    if (assignedVendors !== undefined) {
      if (!Array.isArray(assignedVendors) || !assignedVendors.length) {
        return response.status(400).json({
          message: "Assign at least one vendor."
        });
      }

      const ids = [...new Set(assignedVendors.map(String))];

      if (ids.some(id => !mongoose.isValidObjectId(id))) {
        return response.status(400).json({
          message: "Invalid vendor ID."
        });
      }

      const vendors = await Vendor.find({
        _id: { $in: ids },
        status: "Active"
      });

      if (vendors.length !== ids.length) {
        return response.status(400).json({
          message: "All assigned vendors must be Active."
        });
      }

      rfq.assignedVendors = ids;
    }

    await rfq.save();

    const updatedRFQ = await RFQ.findById(rfq._id)
      .populate("assignedVendors", "name email category")
      .populate("createdBy", "name email");

    return response.json({
      message: "RFQ updated successfully.",
      rfq: updatedRFQ
    });
  } catch (error) {
    next(error);
  }
}

// CLOSE RFQ
export async function closeRFQ(request, response, next) {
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

    if (rfq.status === "Awarded") {
      return response.status(400).json({
        message: "An awarded RFQ cannot be closed."
      });
    }

    rfq.status = "Closed";
    await rfq.save();

    return response.json({
      message: "RFQ closed successfully.",
      rfq
    });
  } catch (error) {
    next(error);
  }
}