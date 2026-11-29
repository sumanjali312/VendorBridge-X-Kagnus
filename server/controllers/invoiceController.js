
import mongoose from "mongoose";
import Invoice from "../models/Invoice.js";
import PurchaseOrder from "../models/PurchaseOrder.js";
import Vendor from "../models/Vendor.js";
import { recordEvent } from "../services/eventService.js";

// Create an invoice from an existing Purchase Order
export const createInvoice = async (req, res) => {
  try {
    const { purchaseOrder: purchaseOrderId, dueDate, notes } = req.body;

    if (!purchaseOrderId || !mongoose.isValidObjectId(purchaseOrderId)) {
      return res.status(400).json({
        message: "A valid Purchase Order ID is required.",
      });
    }

    if (!dueDate || Number.isNaN(new Date(dueDate).getTime())) {
      return res.status(400).json({
        message: "A valid invoice due date is required.",
      });
    }

    const purchaseOrder = await PurchaseOrder.findById(purchaseOrderId);

    if (!purchaseOrder) {
      return res.status(404).json({
        message: "Purchase Order not found.",
      });
    }

    if (purchaseOrder.status === "Cancelled") {
      return res.status(400).json({
        message: "An invoice cannot be created for a cancelled Purchase Order.",
      });
    }

    // Find the vendor connected to this Purchase Order
    const vendor = await Vendor.findById(purchaseOrder.vendor);

    if (!vendor) {
      return res.status(404).json({
        message: "Vendor connected to this Purchase Order was not found.",
      });
    }

    // Vendors can only submit invoices for their own Purchase Orders
    if (
      req.user.role === "Vendor" &&
      String(vendor.user) !== String(req.user._id)
    ) {
      return res.status(403).json({
        message: "You can only submit invoices for your own Purchase Orders.",
      });
    }

    // The Invoice model allows only one invoice per Purchase Order
    const existingInvoice = await Invoice.findOne({
      purchaseOrder: purchaseOrder._id,
    });

    if (existingInvoice) {
      return res.status(409).json({
        message: "An invoice already exists for this Purchase Order.",
        invoiceNumber: existingInvoice.invoiceNumber,
      });
    }

    const subtotal = Number(purchaseOrder.subtotal || 0);
    const taxPercent = Number(purchaseOrder.taxPercent || 0);
    const taxAmount = Number(purchaseOrder.taxAmount || 0);
    const totalAmount = Number(purchaseOrder.grandTotal || 0);

    if (totalAmount <= 0) {
      return res.status(400).json({
        message: "The Purchase Order total must be greater than zero.",
      });
    }

    const invoice = await Invoice.create({
      purchaseOrder: purchaseOrder._id,
      vendor: vendor._id,
      createdBy: req.user._id,
      invoiceDate: req.body.invoiceDate || new Date(),
      dueDate: new Date(dueDate),
      currency: purchaseOrder.currency || "INR",
      subtotal,
      taxPercent,
      taxAmount,
      totalAmount,
      paidAmount: 0,
      balanceAmount: totalAmount,
      status: "Issued",
      notes: notes || "",
    });

    const populatedInvoice = await Invoice.findById(invoice._id)
      .populate("vendor")
      .populate("purchaseOrder");

    // Record the invoice creation in the activity log
    try {
      await recordEvent({
        actorId: req.user._id,
        action: "INVOICE_CREATED",
        entityType: "Invoice",
        entityId: invoice._id,
        description: `Invoice ${invoice.invoiceNumber} was created.`,
        metadata: {
          purchaseOrderId: purchaseOrder._id,
          totalAmount,
        },
        recipients: [purchaseOrder.createdBy, vendor.user],
        notificationType: "INVOICE",
        notificationTitle: "New Invoice Created",
        notificationMessage: `Invoice ${invoice.invoiceNumber} has been created.`,
      });
    } catch (eventError) {
      console.error("Invoice activity/notification error:", eventError.message);
    }

    return res.status(201).json({
      message: "Invoice created successfully.",
      invoice: populatedInvoice,
    });
  } catch (error) {
    console.error("Create invoice error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "An invoice already exists for this Purchase Order.",
      });
    }

    return res.status(500).json({
      message: "Unable to create invoice.",
      error: error.message,
    });
  }
};

// Get invoices
export const getInvoices = async (req, res) => {
  try {
    let filter = {};

    // Vendors can only see their own invoices
    if (req.user.role === "Vendor") {
      const vendor = await Vendor.findOne({ user: req.user._id });

      if (!vendor) {
        return res.status(200).json({ invoices: [] });
      }

      filter.vendor = vendor._id;
    }

    const invoices = await Invoice.find(filter)
      .populate("vendor")
      .populate("purchaseOrder")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      invoices,
    });
  } catch (error) {
    console.error("Get invoices error:", error);

    return res.status(500).json({
      message: "Unable to fetch invoices.",
      error: error.message,
    });
  }
};

// Get one invoice
export const getInvoiceById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid invoice ID.",
      });
    }

    const invoice = await Invoice.findById(id)
      .populate("vendor")
      .populate("purchaseOrder");

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found.",
      });
    }

    if (req.user.role === "Vendor") {
      const vendor = await Vendor.findOne({ user: req.user._id });

      if (!vendor || String(invoice.vendor._id) !== String(vendor._id)) {
        return res.status(403).json({
          message: "You are not allowed to view this invoice.",
        });
      }
    }

    return res.status(200).json({
      invoice,
    });
  } catch (error) {
    console.error("Get invoice error:", error);

    return res.status(500).json({
      message: "Unable to fetch invoice.",
      error: error.message,
    });
  }
};

// Record a payment against an invoice
export const recordInvoicePayment = async (req, res) => {
  try {
    const { id } = req.params;
    const paymentAmount = Number(req.body.paymentAmount);

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        message: "Invalid invoice ID.",
      });
    }

    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      return res.status(400).json({
        message: "Enter a valid payment amount greater than zero.",
      });
    }

    const invoice = await Invoice.findById(id);

    if (!invoice) {
      return res.status(404).json({
        message: "Invoice not found.",
      });
    }

    if (["Cancelled", "Paid"].includes(invoice.status)) {
      return res.status(400).json({
        message: `Payment cannot be added to an invoice with status ${invoice.status}.`,
      });
    }

    if (paymentAmount > invoice.balanceAmount) {
      return res.status(400).json({
        message: "Payment amount cannot be greater than the outstanding balance.",
      });
    }

    const oldBalance = invoice.balanceAmount;

    invoice.paidAmount += paymentAmount;
    invoice.balanceAmount = Math.max(
      0,
      invoice.totalAmount - invoice.paidAmount
    );

    invoice.status =
      invoice.balanceAmount === 0
        ? "Paid"
        : "Partially Paid";

    await invoice.save();

    try {
      await recordEvent({
        actorId: req.user._id,
        action: "INVOICE_PAYMENT_RECORDED",
        entityType: "Invoice",
        entityId: invoice._id,
        description: `Payment recorded for invoice ${invoice.invoiceNumber}.`,
        metadata: {
          paymentAmount,
          oldBalance,
          newBalance: invoice.balanceAmount,
          status: invoice.status,
        },
        recipients: [invoice.createdBy],
        notificationType: "INVOICE",
        notificationTitle: "Invoice Payment Updated",
        notificationMessage: `A payment was recorded for invoice ${invoice.invoiceNumber}.`,
      });
    } catch (eventError) {
      console.error("Invoice payment activity error:", eventError.message);
    }

    return res.status(200).json({
      message: "Invoice payment recorded successfully.",
      invoice,
    });
  } catch (error) {
    console.error("Record invoice payment error:", error);

    return res.status(500).json({
      message: "Unable to record invoice payment.",
      error: error.message,
    });
  }
};
