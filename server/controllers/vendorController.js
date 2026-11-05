
import Vendor from "../models/Vendor.js";

export async function getVendors(request, response, next) {
  try {
    const { search, category, status } = request.query;

    const filter = {};

    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { gstNumber: { $regex: search, $options: "i" } }
      ];
    }

    if (category) filter.category = category;
    if (status) filter.status = status;

    const vendors = await Vendor.find(filter)
      .sort({ createdAt: -1 });

    response.json({ vendors });
  } catch (error) {
    next(error);
  }
}

export async function getVendor(request, response, next) {
  try {
    const vendor = await Vendor.findById(
      request.params.vendorId
    );

    if (!vendor) {
      return response.status(404).json({
        message: "Vendor not found."
      });
    }

    response.json({ vendor });
  } catch (error) {
    next(error);
  }
}

export async function createVendor(request, response, next) {
  try {
    const {
      name,
      category,
      gstNumber,
      contactName,
      email,
      phone,
      status
    } = request.body;

    if (!name?.trim() || !category?.trim()) {
      return response.status(400).json({
        message: "Vendor name and category are required."
      });
    }

    const vendor = await Vendor.create({
      name,
      category,
      gstNumber,
      contactName,
      email,
      phone,
      status,
      createdBy: request.user._id
    });

    response.status(201).json({
      message: "Vendor created successfully.",
      vendor
    });
  } catch (error) {
    next(error);
  }
}

export async function updateVendor(request, response, next) {
  try {
    const allowedFields = [
      "name",
      "category",
      "gstNumber",
      "contactName",
      "email",
      "phone",
      "status"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (request.body[field] !== undefined) {
        updates[field] = request.body[field];
      }
    }

    const vendor = await Vendor.findByIdAndUpdate(
      request.params.vendorId,
      updates,
      {
        new: true,
        runValidators: true
      }
    );

    if (!vendor) {
      return response.status(404).json({
        message: "Vendor not found."
      });
    }

    response.json({
      message: "Vendor updated successfully.",
      vendor
    });
  } catch (error) {
    next(error);
  }
}

export async function deleteVendor(request, response, next) {
  try {
    const vendor = await Vendor.findByIdAndDelete(
      request.params.vendorId
    );

    if (!vendor) {
      return response.status(404).json({
        message: "Vendor not found."
      });
    }

    response.json({
      message: "Vendor deleted successfully."
    });
  } catch (error) {
    next(error);
  }
}
