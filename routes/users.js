const express = require("express");
const User = require("../models/User");
const { protect, authorize, checkOwnership } = require("../middleware/auth");
const {
    validateUserUpdate,
    validateObjectId,
    validatePagination,
} = require("../middleware/validation");

const router = express.Router();

// @desc    Get all users
// @route   GET /api/users
// @access  Private (Admin)
router.get(
    "/",
    protect,
    authorize("admin"),
    validatePagination,
    async (req, res) => {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const skip = (page - 1) * limit;

            const { role, isActive, search } = req.query;

            const filter = {};
            if (role) filter.role = role;
            if (isActive !== undefined) filter.isActive = isActive === "true";
            if (search) {
                filter.$or = [
                    { firstName: { $regex: search, $options: "i" } },
                    { lastName: { $regex: search, $options: "i" } },
                    { email: { $regex: search, $options: "i" } },
                ];
            }

            const users = await User.find(filter)
                .select("-password -emailVerificationToken -passwordResetToken")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit);

            const total = await User.countDocuments(filter);

            res.json({
                success: true,
                data: {
                    users,
                    pagination: {
                        currentPage: page,
                        totalPages: Math.ceil(total / limit),
                        totalUsers: total,
                        hasNextPage: page < Math.ceil(total / limit),
                        hasPrevPage: page > 1,
                    },
                },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error fetching users",
            });
        }
    }
);

// @desc    Get single user
// @route   GET /api/users/:id
// @access  Private
router.get("/:id", protect, validateObjectId(), async (req, res) => {
    try {
        const user = await User.findById(req.params.id).select(
            "-password -emailVerificationToken -passwordResetToken"
        );

        if (!user) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }

        // Check if user can access this profile
        if (
            req.user.role !== "admin" &&
            req.user._id.toString() !== req.params.id
        ) {
            return res.status(403).json({
                success: false,
                message: "Access denied",
            });
        }

        res.json({
            success: true,
            data: { user },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching user",
        });
    }
});

// @desc    Update user profile
// @route   PUT /api/users/:id
// @access  Private
router.put(
    "/:id",
    protect,
    validateObjectId(),
    validateUserUpdate,
    async (req, res) => {
        try {
            const user = await User.findById(req.params.id);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User not found",
                });
            }

            // Check if user can update this profile
            if (
                req.user.role !== "admin" &&
                req.user._id.toString() !== req.params.id
            ) {
                return res.status(403).json({
                    success: false,
                    message: "Access denied",
                });
            }

            // Only admin can update role and isActive
            const updateData = { ...req.body };
            if (req.user.role !== "admin") {
                delete updateData.role;
                delete updateData.isActive;
            }

            const updatedUser = await User.findByIdAndUpdate(
                req.params.id,
                updateData,
                { new: true, runValidators: true }
            ).select("-password -emailVerificationToken -passwordResetToken");

            res.json({
                success: true,
                message: "User updated successfully",
                data: { user: updatedUser },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error updating user",
            });
        }
    }
);

// @desc    Delete user
// @route   DELETE /api/users/:id
// @access  Private (Admin)
router.delete(
    "/:id",
    protect,
    authorize("admin"),
    validateObjectId(),
    async (req, res) => {
        try {
            const user = await User.findById(req.params.id);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User not found",
                });
            }

            // Prevent admin from deleting themselves
            if (req.user._id.toString() === req.params.id) {
                return res.status(400).json({
                    success: false,
                    message: "You cannot delete your own account",
                });
            }

            await User.findByIdAndDelete(req.params.id);

            res.json({
                success: true,
                message: "User deleted successfully",
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error deleting user",
            });
        }
    }
);

// @desc    Deactivate user
// @route   PUT /api/users/:id/deactivate
// @access  Private (Admin)
router.put(
    "/:id/deactivate",
    protect,
    authorize("admin"),
    validateObjectId(),
    async (req, res) => {
        try {
            const user = await User.findById(req.params.id);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User not found",
                });
            }

            // Prevent admin from deactivating themselves
            if (req.user._id.toString() === req.params.id) {
                return res.status(400).json({
                    success: false,
                    message: "You cannot deactivate your own account",
                });
            }

            user.isActive = false;
            await user.save();

            res.json({
                success: true,
                message: "User deactivated successfully",
                data: { user },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error deactivating user",
            });
        }
    }
);

// @desc    Activate user
// @route   PUT /api/users/:id/activate
// @access  Private (Admin)
router.put(
    "/:id/activate",
    protect,
    authorize("admin"),
    validateObjectId(),
    async (req, res) => {
        try {
            const user = await User.findById(req.params.id);

            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: "User not found",
                });
            }

            user.isActive = true;
            await user.save();

            res.json({
                success: true,
                message: "User activated successfully",
                data: { user },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error activating user",
            });
        }
    }
);

// @desc    Get user statistics
// @route   GET /api/users/stats/overview
// @access  Private (Admin)
router.get("/stats/overview", protect, authorize("admin"), async (req, res) => {
    try {
        const stats = await User.aggregate([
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
                    admins: {
                        $sum: { $cond: [{ $eq: ["$role", "admin"] }, 1, 0] },
                    },
                    staff: {
                        $sum: { $cond: [{ $eq: ["$role", "staff"] }, 1, 0] },
                    },
                },
            },
        ]);

        const monthlyStats = await User.aggregate([
            {
                $group: {
                    _id: {
                        year: { $year: "$createdAt" },
                        month: { $month: "$createdAt" },
                    },
                    count: { $sum: 1 },
                },
            },
            { $sort: { "_id.year": -1, "_id.month": -1 } },
            { $limit: 12 },
        ]);

        res.json({
            success: true,
            data: {
                overview: stats[0] || {},
                monthlyTrends: monthlyStats,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching user statistics",
        });
    }
});

module.exports = router;
