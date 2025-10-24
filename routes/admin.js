const express = require("express");
const { body } = require("express-validator");
const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");
const Contact = require("../models/Contact");
const { protect, authorize } = require("../middleware/auth");

const router = express.Router();

// @desc    Get dashboard overview
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
router.get("/dashboard", protect, authorize("admin"), async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        // Get date range
        const dateFilter = {};
        if (startDate || endDate) {
            dateFilter.createdAt = {};
            if (startDate) dateFilter.createdAt.$gte = new Date(startDate);
            if (endDate) dateFilter.createdAt.$lte = new Date(endDate);
        }

        // Get user statistics
        const userStats = await User.aggregate([
            { $match: dateFilter },
            {
                $group: {
                    _id: null,
                    totalUsers: { $sum: 1 },
                    activeUsers: {
                        $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] },
                    },
                    customers: {
                        $sum: { $cond: [{ $eq: ["$role", "customer"] }, 1, 0] },
                    },
                },
            },
        ]);

        // Get product statistics
        const productStats = await Product.aggregate([
            {
                $group: {
                    _id: null,
                    totalProducts: { $sum: 1 },
                    availableProducts: {
                        $sum: {
                            $cond: [{ $eq: ["$isAvailable", true] }, 1, 0],
                        },
                    },
                    featuredProducts: {
                        $sum: { $cond: [{ $eq: ["$isFeatured", true] }, 1, 0] },
                    },
                    totalStock: { $sum: "$stock" },
                    averagePrice: { $avg: "$price" },
                },
            },
        ]);

        // Get order statistics
        const orderStats = await Order.getOrderStats(startDate, endDate);

        // Get contact statistics
        const contactStats = await Contact.getContactStats(startDate, endDate);

        // Get recent orders
        const recentOrders = await Order.find({})
            .populate("customer", "firstName lastName email")
            .sort({ createdAt: -1 })
            .limit(5);

        // Get recent contacts
        const recentContacts = await Contact.find({})
            .sort({ createdAt: -1 })
            .limit(5);

        // Get low stock products
        const lowStockProducts = await Product.find({
            stock: { $lte: 10 },
            isAvailable: true,
        }).limit(5);

        res.json({
            success: true,
            data: {
                overview: {
                    users: userStats[0] || {},
                    products: productStats[0] || {},
                    orders: orderStats[0] || {},
                    contacts: contactStats[0] || {},
                },
                recentOrders,
                recentContacts,
                lowStockProducts,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching dashboard data",
        });
    }
});

// @desc    Get analytics data
// @route   GET /api/admin/analytics
// @access  Private (Admin)
router.get("/analytics", protect, authorize("admin"), async (req, res) => {
    try {
        const { period = "30d" } = req.query;

        // Calculate date range based on period
        const now = new Date();
        let startDate;

        switch (period) {
            case "7d":
                startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
                break;
            case "30d":
                startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
                break;
            case "90d":
                startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
                break;
            case "1y":
                startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
                break;
            default:
                startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        }

        // Sales analytics
        const salesData = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate },
                    status: { $in: ["delivered", "shipped"] },
                },
            },
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" },
                        day: { $dayOfMonth: "$createdAt" },
                    },
                    totalSales: { $sum: "$pricing.total" },
                    orderCount: { $sum: 1 },
                },
            },
            { $sort: { "_id.year": 1, "_id.month": 1, "_id.day": 1 } },
        ]);

        // Product performance
        const productPerformance = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate },
                    status: { $in: ["delivered", "shipped"] },
                },
            },
            { $unwind: "$items" },
            {
                $group: {
                    _id: "$items.product",
                    totalSold: { $sum: "$items.quantity" },
                    totalRevenue: { $sum: "$items.total" },
                },
            },
            {
                $lookup: {
                    from: "products",
                    localField: "_id",
                    foreignField: "_id",
                    as: "product",
                },
            },
            { $unwind: "$product" },
            {
                $project: {
                    productName: "$product.name",
                    category: "$product.category",
                    totalSold: 1,
                    totalRevenue: 1,
                },
            },
            { $sort: { totalSold: -1 } },
            { $limit: 10 },
        ]);

        // Customer analytics
        const customerAnalytics = await Order.aggregate([
            {
                $match: {
                    createdAt: { $gte: startDate },
                    status: { $in: ["delivered", "shipped"] },
                },
            },
            {
                $group: {
                    _id: "$customer",
                    totalOrders: { $sum: 1 },
                    totalSpent: { $sum: "$pricing.total" },
                    averageOrderValue: { $avg: "$pricing.total" },
                },
            },
            {
                $lookup: {
                    from: "users",
                    localField: "_id",
                    foreignField: "_id",
                    as: "customer",
                },
            },
            { $unwind: "$customer" },
            {
                $project: {
                    customerName: {
                        $concat: [
                            "$customer.firstName",
                            " ",
                            "$customer.lastName",
                        ],
                    },
                    customerEmail: "$customer.email",
                    totalOrders: 1,
                    totalSpent: 1,
                    averageOrderValue: 1,
                },
            },
            { $sort: { totalSpent: -1 } },
            { $limit: 10 },
        ]);

        res.json({
            success: true,
            data: {
                salesData,
                productPerformance,
                customerAnalytics,
                period,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching analytics data",
        });
    }
});

// @desc    Create admin user
// @route   POST /api/admin/create-admin
// @access  Private (Admin)
router.post(
    "/create-admin",
    protect,
    authorize("admin"),
    [
        body("firstName")
            .trim()
            .notEmpty()
            .withMessage("First name is required"),
        body("lastName").trim().notEmpty().withMessage("Last name is required"),
        body("email")
            .isEmail()
            .withMessage("Please provide a valid email")
            .normalizeEmail(),
        body("phone")
            .matches(/^\+?[1-9]\d{1,14}$/)
            .withMessage("Please provide a valid phone number"),
        body("password")
            .isLength({ min: 6 })
            .withMessage("Password must be at least 6 characters long"),
        body("role").isIn(["admin", "staff"]).withMessage("Invalid role"),
        require("../middleware/validation").handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const { firstName, lastName, email, phone, password, role } =
                req.body;

            // Check if user already exists
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "User already exists with this email",
                });
            }

            // Create admin/staff user
            const user = await User.create({
                firstName,
                lastName,
                email,
                phone,
                password,
                role,
                isEmailVerified: true, // Admin created users are considered verified
            });

            res.status(201).json({
                success: true,
                message: `${role} user created successfully`,
                data: {
                    user: {
                        id: user._id,
                        firstName: user.firstName,
                        lastName: user.lastName,
                        email: user.email,
                        phone: user.phone,
                        role: user.role,
                    },
                },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error creating admin user",
            });
        }
    }
);

// @desc    Get system settings
// @route   GET /api/admin/settings
// @access  Private (Admin)
router.get("/settings", protect, authorize("admin"), async (req, res) => {
    try {
        // In a real application, you might store settings in a database
        const settings = {
            siteName: "MANKEFOR COSMETIC PRODUCTION",
            siteDescription: "Premium cleaning products made with care",
            contactEmail: "mankeforcosmeticproduction@gmail.com",
            contactPhone: "+237 651-586-004",
            address: "MILE 2 BAMENDA, CAMEROON",
            currency: "FCFA",
            freeShippingThreshold: 10000,
            taxRate: 0.1,
            maintenanceMode: false,
            allowRegistration: true,
            requireEmailVerification: false,
        };

        res.json({
            success: true,
            data: { settings },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching settings",
        });
    }
});

// @desc    Update system settings
// @route   PUT /api/admin/settings
// @access  Private (Admin)
router.put("/settings", protect, authorize("admin"), async (req, res) => {
    try {
        // In a real application, you would save these to a database
        const settings = req.body;

        // Validate settings
        if (
            settings.taxRate &&
            (settings.taxRate < 0 || settings.taxRate > 1)
        ) {
            return res.status(400).json({
                success: false,
                message: "Tax rate must be between 0 and 1",
            });
        }

        if (
            settings.freeShippingThreshold &&
            settings.freeShippingThreshold < 0
        ) {
            return res.status(400).json({
                success: false,
                message: "Free shipping threshold must be positive",
            });
        }

        res.json({
            success: true,
            message: "Settings updated successfully",
            data: { settings },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error updating settings",
        });
    }
});

// @desc    Get system logs
// @route   GET /api/admin/logs
// @access  Private (Admin)
router.get("/logs", protect, authorize("admin"), async (req, res) => {
    try {
        // In a real application, you would implement proper logging
        const logs = [
            {
                timestamp: new Date().toISOString(),
                level: "info",
                message: "System started",
                user: "system",
            },
            {
                timestamp: new Date(Date.now() - 3600000).toISOString(),
                level: "info",
                message: "Database connection established",
                user: "system",
            },
        ];

        res.json({
            success: true,
            data: { logs },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching logs",
        });
    }
});

module.exports = router;
