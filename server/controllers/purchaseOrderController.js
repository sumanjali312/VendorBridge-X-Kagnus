
import mongoose from "mongoose";

import PurchaseOrder from "../models/PurchaseOrder.js";
import Approval from "../models/Approval.js";
import Quotation from "../models/Quotation.js";
import RFQ from "../models/RFQ.js";
import Vendor from "../models/Vendor.js";
import { recordEvent } from "../services/eventService.js";

const isValidId = (id) =>
    typeof id === "string" && mongoose.Types.ObjectId.isValid(id);

const populatePO = (query) =>
    query
        .populate("approval")
        .populate("quotation")
        .populate("rfq")
        .populate("vendor")
        .populate("createdBy", "name email role");

// POST /api/purchase-orders
// Admin / Procurement Officer
export const createPurchaseOrder = async (req, res) => {
    try {
        const { approvalId, taxPercent = 0, expectedDeliveryDate, notes = "" } =
            req.body;

        if (!isValidId(approvalId)) {
            return res.status(400).json({
                message: "A valid approval ID is required."
            });
        }

        const taxRate = Number(taxPercent);

        if (!Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100) {
            return res.status(400).json({
                message: "Tax percentage must be between 0 and 100."
            });
        }

        if (typeof notes !== "string") {
            return res.status(400).json({
                message: "Notes must be text."
            });
        }

        let deliveryDate = null;

        if (expectedDeliveryDate) {
            deliveryDate = new Date(expectedDeliveryDate);

            if (Number.isNaN(deliveryDate.getTime())) {
                return res.status(400).json({
                    message: "Invalid expected delivery date."
                });
            }
        }

        const approval = await Approval.findById(approvalId);

        if (!approval) {
            return res.status(404).json({
                message: "Approval not found."
            });
        }

        if (approval.status !== "Approved") {
            return res.status(400).json({
                message: "Only approved quotations can generate a purchase order."
            });
        }

        const rfq = await RFQ.findById(approval.rfq);
        const quotation = await Quotation.findById(approval.quotation);
        const vendor = await Vendor.findById(approval.vendor);

        if (!rfq || !quotation || !vendor) {
            return res.status(404).json({
                message: "Related RFQ, quotation or vendor was not found."
            });
        }

        if (
            quotation.rfq.toString() !== rfq._id.toString() ||
            quotation.vendor.toString() !== vendor._id.toString() ||
            quotation._id.toString() !== approval.quotation.toString()
        ) {
            return res.status(400).json({
                message: "Approval relationships are inconsistent."
            });
        }

        if (
            rfq.status !== "Awarded" ||
            !rfq.selectedQuotation ||
            rfq.selectedQuotation.toString() !== quotation._id.toString()
        ) {
            return res.status(400).json({
                message: "The RFQ must be awarded to this approved quotation."
            });
        }

        if (quotation.status !== "Selected") {
            return res.status(400).json({
                message: "The quotation must have Selected status."
            });
        }

        const existingPO = await PurchaseOrder.findOne({
            approval: approval._id
        });

        if (existingPO) {
            return res.status(409).json({
                message: "A purchase order already exists for this approval.",
                purchaseOrder: existingPO
            });
        }

        const subtotal = Number(quotation.totalPrice);

        if (!Number.isFinite(subtotal) || subtotal <= 0) {
            return res.status(400).json({
                message: "Quotation total price is invalid."
            });
        }

        const taxAmount = Number((subtotal * taxRate / 100).toFixed(2));
        const grandTotal = Number((subtotal + taxAmount).toFixed(2));

        // Current quotation schema stores one overall quotation price.
        const items = [{
            productName: `${rfq.title} - Procurement`,
            description: rfq.description || "",
            quantity: 1,
            unit: "Lot",
            unitPrice: subtotal,
            totalPrice: subtotal
        }];

        const purchaseOrder = await PurchaseOrder.create({
            approval: approval._id,
            quotation: quotation._id,
            rfq: rfq._id,
            vendor: vendor._id,
            createdBy: req.user._id,
            items,
            currency: quotation.currency || "INR",
            subtotal,
            taxPercent: taxRate,
            taxAmount,
            grandTotal,
            status: "Issued",
            expectedDeliveryDate: deliveryDate,
            notes: notes.trim()
        });

        // Save activity and notify relevant users.
        await recordEvent({
            actorId: req.user._id,
            action: "PURCHASE_ORDER_CREATED",
            entityType: "PurchaseOrder",
            entityId: purchaseOrder._id,
            description: `Purchase order ${purchaseOrder.poNumber} was created.`,
            metadata: {
                poNumber: purchaseOrder.poNumber,
                grandTotal: purchaseOrder.grandTotal
            },
            recipients: [approval.requestedBy, vendor.user],
            notificationType: "PURCHASE_ORDER",
            notificationTitle: "Purchase Order Created",
            notificationMessage: `Purchase order ${purchaseOrder.poNumber} has been created.`
        });

        const populated = await populatePO(
            PurchaseOrder.findById(purchaseOrder._id)
        );

        return res.status(201).json({
            success: true,
            message: "Purchase order created successfully.",
            purchaseOrder: populated
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                message: "A duplicate purchase order already exists."
            });
        }

        console.error("Create purchase order error:", error);

        return res.status(500).json({
            message: "Failed to create purchase order."
        });
    }
};

// GET /api/purchase-orders
export const getPurchaseOrders = async (req, res) => {
    try {
        const filter = {};

        if (req.user.role === "Vendor") {
            const vendor = await Vendor.findOne({
                user: req.user._id
            });

            if (!vendor) {
                return res.status(200).json({
                    success: true,
                    count: 0,
                    purchaseOrders: []
                });
            }

            filter.vendor = vendor._id;
        }

        if (req.query.status) {
            const allowedStatuses = [
                "Issued",
                "Partially Received",
                "Completed",
                "Cancelled"
            ];

            if (!allowedStatuses.includes(req.query.status)) {
                return res.status(400).json({
                    message: "Invalid purchase order status."
                });
            }

            filter.status = req.query.status;
        }

        const purchaseOrders = await populatePO(
            PurchaseOrder.find(filter).sort({ createdAt: -1 })
        );

        return res.status(200).json({
            success: true,
            count: purchaseOrders.length,
            purchaseOrders
        });
    } catch (error) {
        console.error("Get purchase orders error:", error);

        return res.status(500).json({
            message: "Failed to fetch purchase orders."
        });
    }
};

// GET /api/purchase-orders/:id
export const getPurchaseOrderById = async (req, res) => {
    try {
        const { id } = req.params;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid purchase order ID."
            });
        }

        const purchaseOrder = await populatePO(
            PurchaseOrder.findById(id)
        );

        if (!purchaseOrder) {
            return res.status(404).json({
                message: "Purchase order not found."
            });
        }

        if (req.user.role === "Vendor") {
            const vendor = await Vendor.findOne({
                user: req.user._id
            });

            if (
                !vendor ||
                purchaseOrder.vendor._id.toString() !== vendor._id.toString()
            ) {
                return res.status(403).json({
                    message: "You cannot access this purchase order."
                });
            }
        }

        return res.status(200).json({
            success: true,
            purchaseOrder
        });
    } catch (error) {
        console.error("Get purchase order error:", error);

        return res.status(500).json({
            message: "Failed to fetch purchase order."
        });
    }
};

// PATCH /api/purchase-orders/:id/status
export const updatePurchaseOrderStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status } = req.body;

        if (!isValidId(id)) {
            return res.status(400).json({
                message: "Invalid purchase order ID."
            });
        }

        const allowedStatuses = [
            "Issued",
            "Partially Received",
            "Completed",
            "Cancelled"
        ];

        if (!allowedStatuses.includes(status)) {
            return res.status(400).json({
                message: "Invalid purchase order status."
            });
        }

        const purchaseOrder = await PurchaseOrder.findById(id);

        if (!purchaseOrder) {
            return res.status(404).json({
                message: "Purchase order not found."
            });
        }

        if (purchaseOrder.status === "Cancelled") {
            return res.status(400).json({
                message: "A cancelled purchase order cannot be changed."
            });
        }

        if (purchaseOrder.status === "Completed" && status !== "Completed") {
            return res.status(400).json({
                message: "A completed purchase order cannot be reopened."
            });
        }

        const oldStatus = purchaseOrder.status;
        purchaseOrder.status = status;
        await purchaseOrder.save();

        const vendor = await Vendor.findById(purchaseOrder.vendor);

        await recordEvent({
            actorId: req.user._id,
            action: "PURCHASE_ORDER_STATUS_UPDATED",
            entityType: "PurchaseOrder",
            entityId: purchaseOrder._id,
            description: `Purchase order ${purchaseOrder.poNumber} changed from ${oldStatus} to ${status}.`,
            metadata: {
                oldStatus,
                newStatus: status
            },
            recipients: [
                purchaseOrder.createdBy,
                vendor?.user
            ],
            notificationType: "PURCHASE_ORDER",
            notificationTitle: "Purchase Order Updated",
            notificationMessage: `Purchase order ${purchaseOrder.poNumber} status is now ${status}.`
        });

        return res.status(200).json({
            success: true,
            message: "Purchase order status updated.",
            purchaseOrder
        });
    } catch (error) {
        console.error("Update purchase order status error:", error);

        return res.status(500).json({
            message: "Failed to update purchase order status."
        });
    }
};
