const express = require("express");
const { body } = require("express-validator");
const Order = require("../models/Order");
const Product = require("../models/Product");
const { protect, authorize, checkOwnership } = require("../middleware/auth");
const {
    validateOrder,
    validateObjectId,
    validatePagination,
} = require("../middleware/validation");

const router = express.Router();

// @desc    Get all orders
// @route   GET /api/orders
// @access  Private (Admin/Staff)
router.get(
    "/",
    protect,
    authorize("admin", "staff"),
    validatePagination,
    async (req, res) => {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const skip = (page - 1) * limit;

            const { status, paymentStatus, startDate, endDate } = req.query;

            const filter = {};
            if (status) filter.status = status;
            if (paymentStatus) filter.paymentStatus = paymentStatus;
            if (startDate || endDate) {
                filter.createdAt = {};
                if (startDate) filter.createdAt.$gte = new Date(startDate);
                if (endDate) filter.createdAt.$lte = new Date(endDate);
            }

            const orders = await Order.find(filter)
                .populate("customer", "firstName lastName email phone")
                .populate("items.product", "name images price")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit);

            const total = await Order.countDocuments(filter);

            res.json({
                success: true,
                data: {
                    orders,
                    pagination: {
                        currentPage: page,
                        totalPages: Math.ceil(total / limit),
                        totalOrders: total,
                        hasNextPage: page < Math.ceil(total / limit),
                        hasPrevPage: page > 1,
                    },
                },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error fetching orders",
            });
        }
    }
);

// @desc    Get user's orders
// @route   GET /api/orders/my-orders
// @access  Private
router.get("/my-orders", protect, validatePagination, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const orders = await Order.find({ customer: req.user._id })
            .populate("items.product", "name images price")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Order.countDocuments({ customer: req.user._id });

        res.json({
            success: true,
            data: {
                orders,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(total / limit),
                    totalOrders: total,
                    hasNextPage: page < Math.ceil(total / limit),
                    hasPrevPage: page > 1,
                },
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching your orders",
        });
    }
});

// @desc    Get single order
// @route   GET /api/orders/:id
// @access  Private
router.get("/:id", protect, validateObjectId(), async (req, res) => {
    try {
        const order = await Order.findById(req.params.id)
            .populate("customer", "firstName lastName email phone")
            .populate("items.product", "name images price")
            .populate("assignedTo", "firstName lastName");

        if (!order) {
            return res.status(404).json({
                success: false,
                message: "Order not found",
            });
        }

        // Check if user can access this order
        if (
            req.user.role !== "admin" &&
            req.user.role !== "staff" &&
            order.customer._id.toString() !== req.user._id.toString()
        ) {
            return res.status(403).json({
                success: false,
                message: "Access denied",
            });
        }

        res.json({
            success: true,
            data: { order },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching order",
        });
    }
});

// @desc    Create new order
// @route   POST /api/orders
// @access  Private
router.post("/", protect, validateOrder, async (req, res) => {
    try {
        const { items, shippingAddress, billingAddress, paymentMethod, notes } =
            req.body;

        // Validate products and calculate totals
        let subtotal = 0;
        const validatedItems = [];

        for (const item of items) {
            const product = await Product.findById(item.product);

            if (!product) {
                return res.status(400).json({
                    success: false,
                    message: `Product with ID ${item.product} not found`,
                });
            }

            if (!product.isAvailable) {
                return res.status(400).json({
                    success: false,
                    message: `Product ${product.name} is not available`,
                });
            }

            if (product.stock < item.quantity) {
                return res.status(400).json({
                    success: false,
                    message: `Insufficient stock for ${product.name}. Available: ${product.stock}`,
                });
            }

            const itemTotal = product.price * item.quantity;
            subtotal += itemTotal;

            validatedItems.push({
                product: product._id,
                quantity: item.quantity,
                size: item.size || "Standard",
                price: product.price,
                total: itemTotal,
            });
        }

        // Calculate shipping (you can implement your own logic)
        const shipping = subtotal > 10000 ? 0 : 1000; // Free shipping over 10,000 FCFA
        const tax = subtotal * 0.1; // 10% tax
        const total = subtotal + shipping + tax;

        // Create order
        const order = await Order.create({
            customer: req.user._id,
            items: validatedItems,
            shippingAddress,
            billingAddress: billingAddress || shippingAddress,
            pricing: {
                subtotal,
                shipping,
                tax,
                total,
                currency: "FCFA",
            },
            paymentMethod,
            notes: {
                customer: notes?.customer || "",
                admin: "",
                internal: "",
            },
        });

        // Update product stock
        for (const item of validatedItems) {
            await Product.findByIdAndUpdate(item.product, {
                $inc: { stock: -item.quantity },
            });
        }

        // Populate the order for response
        const populatedOrder = await Order.findById(order._id)
            .populate("items.product", "name images price")
            .populate("customer", "firstName lastName email phone");

        res.status(201).json({
            success: true,
            message: "Order created successfully",
            data: { order: populatedOrder },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error creating order",
        });
    }
});

// @desc    Update order status
// @route   PUT /api/orders/:id/status
// @access  Private (Admin/Staff)
router.put(
    "/:id/status",
    protect,
    authorize("admin", "staff"),
    validateObjectId(),
    [
        body("status").isIn([
            "pending",
            "confirmed",
            "processing",
            "shipped",
            "delivered",
            "cancelled",
            "refunded",
        ]),
        body("note").optional().isLength({ max: 500 }),
        require("../middleware/validation").handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const order = await Order.findById(req.params.id);

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: "Order not found",
                });
            }

            const { status, note } = req.body;

            // Update order status
            await order.updateStatus(status, note, req.user._id);

            // If order is cancelled or refunded, restore stock
            if (status === "cancelled" || status === "refunded") {
                for (const item of order.items) {
                    await Product.findByIdAndUpdate(item.product, {
                        $inc: { stock: item.quantity },
                    });
                }
            }

            // If order is shipped, update shipping info
            if (status === "shipped") {
                order.shipping.shippedAt = new Date();
                await order.save();
            }

            // If order is delivered, update delivery info
            if (status === "delivered") {
                order.shipping.deliveredAt = new Date();
                order.paymentStatus = "paid";
                await order.save();
            }

            res.json({
                success: true,
                message: "Order status updated successfully",
                data: { order },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error updating order status",
            });
        }
    }
);

// @desc    Cancel order
// @route   PUT /api/orders/:id/cancel
// @access  Private
router.put(
    "/:id/cancel",
    protect,
    validateObjectId(),
    [
        body("reason").optional().isLength({ max: 500 }),
        require("../middleware/validation").handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const order = await Order.findById(req.params.id);

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: "Order not found",
                });
            }

            // Check if user can cancel this order
            if (
                req.user.role !== "admin" &&
                req.user.role !== "staff" &&
                order.customer.toString() !== req.user._id.toString()
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied",
                });
            }

            // Check if order can be cancelled
            if (
                ["shipped", "delivered", "cancelled", "refunded"].includes(
                    order.status
                )
            ) {
                return res.status(400).json({
                    success: false,
                    message: "Order cannot be cancelled in its current status",
                });
            }

            // Cancel order
            await order.updateStatus(
                "cancelled",
                req.body.reason || "Cancelled by customer",
                req.user._id
            );

            // Restore stock
            for (const item of order.items) {
                await Product.findByIdAndUpdate(item.product, {
                    $inc: { stock: item.quantity },
                });
            }

            res.json({
                success: true,
                message: "Order cancelled successfully",
                data: { order },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error cancelling order",
            });
        }
    }
);

// @desc    Update payment status
// @route   PUT /api/orders/:id/payment
// @access  Private (Admin/Staff)
router.put(
    "/:id/payment",
    protect,
    authorize("admin", "staff"),
    validateObjectId(),
    [
        body("paymentStatus").isIn([
            "pending",
            "paid",
            "failed",
            "refunded",
            "partially_refunded",
        ]),
        body("transactionId").optional().isLength({ max: 100 }),
        body("refundAmount").optional().isFloat({ min: 0 }),
        body("refundReason").optional().isLength({ max: 500 }),
        require("../middleware/validation").handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const order = await Order.findById(req.params.id);

            if (!order) {
                return res.status(404).json({
                    success: false,
                    message: "Order not found",
                });
            }

            const { paymentStatus, transactionId, refundAmount, refundReason } =
                req.body;

            order.paymentStatus = paymentStatus;

            if (transactionId) {
                order.paymentDetails.transactionId = transactionId;
            }

            if (paymentStatus === "paid") {
                order.paymentDetails.paidAt = new Date();
            }

            if (
                paymentStatus === "refunded" ||
                paymentStatus === "partially_refunded"
            ) {
                order.paymentDetails.refundedAt = new Date();
                order.paymentDetails.refundAmount =
                    refundAmount || order.pricing.total;
                order.paymentDetails.refundReason = refundReason;
            }

            await order.save();

            res.json({
                success: true,
                message: "Payment status updated successfully",
                data: { order },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error updating payment status",
            });
        }
    }
);

// @desc    Get order statistics
// @route   GET /api/orders/stats/overview
// @access  Private (Admin)
router.get("/stats/overview", protect, authorize("admin"), async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const stats = await Order.getOrderStats(startDate, endDate);
        const statusStats = await Order.aggregate([
            {
                $group: {
                    _id: "$status",
                    count: { $sum: 1 },
                    totalValue: { $sum: "$pricing.total" },
                },
            },
        ]);

        const monthlyStats = await Order.aggregate([
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" },
                    },
                    count: { $sum: 1 },
                    totalValue: { $sum: "$pricing.total" },
                },
            },
            { $sort: { "_id.year": -1, "_id.month": -1 } },
            { $limit: 12 },
        ]);

        res.json({
            success: true,
            data: {
                overview: stats[0] || {},
                statusBreakdown: statusStats,
                monthlyTrends: monthlyStats,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching order statistics",
        });
    }
});

module.exports = router;
