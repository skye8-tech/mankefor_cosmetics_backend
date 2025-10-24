const express = require("express");
const { body } = require("express-validator");
const Product = require("../models/Product");
const { protect, authorize, optionalAuth } = require("../middleware/auth");
const {
    validateProduct,
    validateObjectId,
    validatePagination,
    validateSearch,
} = require("../middleware/validation");

const router = express.Router();

// @desc    Get all products
// @route   GET /api/products
// @access  Public
router.get("/", validatePagination, validateSearch, async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const {
            q: searchQuery,
            category,
            minPrice,
            maxPrice,
            isAvailable = true,
            isFeatured,
            sortBy = "createdAt",
            sortOrder = -1,
        } = req.query;

        const options = {
            category,
            minPrice: minPrice ? parseFloat(minPrice) : undefined,
            maxPrice: maxPrice ? parseFloat(maxPrice) : undefined,
            isAvailable: isAvailable === "true",
            isFeatured: isFeatured ? isFeatured === "true" : undefined,
            sortBy,
            sortOrder: parseInt(sortOrder),
            limit,
            skip,
        };

        const products = await Product.searchProducts(searchQuery, options);
        const total = await Product.countDocuments();

        res.json({
            success: true,
            data: {
                products,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(total / limit),
                    totalProducts: total,
                    hasNextPage: page < Math.ceil(total / limit),
                    hasPrevPage: page > 1,
                },
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching products",
        });
    }
});

// @desc    Get single product
// @route   GET /api/products/:id
// @access  Public
router.get("/:id", validateObjectId(), async (req, res) => {
    try {
        const product = await Product.findById(req.params.id)
            .populate("createdBy", "firstName lastName")
            .populate("updatedBy", "firstName lastName")
            .populate("reviews.user", "firstName lastName");

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        res.json({
            success: true,
            data: { product },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching product",
        });
    }
});

// @desc    Create new product
// @route   POST /api/products
// @access  Private (Admin/Staff)
router.post(
    "/",
    protect,
    authorize("admin", "staff"),
    validateProduct,
    async (req, res) => {
        try {
            const productData = {
                ...req.body,
                createdBy: req.user._id,
            };

            const product = await Product.create(productData);

            res.status(201).json({
                success: true,
                message: "Product created successfully",
                data: { product },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error creating product",
            });
        }
    }
);

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Admin/Staff)
router.put(
    "/:id",
    protect,
    authorize("admin", "staff"),
    validateObjectId(),
    validateProduct,
    async (req, res) => {
        try {
            const product = await Product.findById(req.params.id);

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found",
                });
            }

            const updatedProduct = await Product.findByIdAndUpdate(
                req.params.id,
                {
                    ...req.body,
                    updatedBy: req.user._id,
                },
                { new: true, runValidators: true }
            );

            res.json({
                success: true,
                message: "Product updated successfully",
                data: { product: updatedProduct },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error updating product",
            });
        }
    }
);

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Admin)
router.delete(
    "/:id",
    protect,
    authorize("admin"),
    validateObjectId(),
    async (req, res) => {
        try {
            const product = await Product.findById(req.params.id);

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found",
                });
            }

            await Product.findByIdAndDelete(req.params.id);

            res.json({
                success: true,
                message: "Product deleted successfully",
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error deleting product",
            });
        }
    }
);

// @desc    Get featured products
// @route   GET /api/products/featured
// @access  Public
router.get("/featured", async (req, res) => {
    try {
        const products = await Product.find({
            isFeatured: true,
            isAvailable: true,
        })
            .sort({ createdAt: -1 })
            .limit(10);

        res.json({
            success: true,
            data: { products },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching featured products",
        });
    }
});

// @desc    Get products by category
// @route   GET /api/products/category/:category
// @access  Public
router.get("/category/:category", validatePagination, async (req, res) => {
    try {
        const { category } = req.params;
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 20;
        const skip = (page - 1) * limit;

        const products = await Product.find({
            category,
            isAvailable: true,
        })
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await Product.countDocuments({
            category,
            isAvailable: true,
        });

        res.json({
            success: true,
            data: {
                products,
                pagination: {
                    currentPage: page,
                    totalPages: Math.ceil(total / limit),
                    totalProducts: total,
                    hasNextPage: page < Math.ceil(total / limit),
                    hasPrevPage: page > 1,
                },
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching products by category",
        });
    }
});

// @desc    Add product review
// @route   POST /api/products/:id/reviews
// @access  Private
router.post(
    "/:id/reviews",
    protect,
    validateObjectId(),
    [
        body("rating")
            .isInt({ min: 1, max: 5 })
            .withMessage("Rating must be between 1 and 5"),
        body("comment")
            .optional()
            .isLength({ max: 500 })
            .withMessage("Comment cannot exceed 500 characters"),
        require("../middleware/validation").handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const product = await Product.findById(req.params.id);

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found",
                });
            }

            // Check if user already reviewed this product
            const existingReview = product.reviews.find(
                (review) => review.user.toString() === req.user._id.toString()
            );

            if (existingReview) {
                return res.status(400).json({
                    success: false,
                    message: "You have already reviewed this product",
                });
            }

            const review = {
                user: req.user._id,
                rating: req.body.rating,
                comment: req.body.comment,
                isVerified: true, // In a real app, you might verify purchase
            };

            product.reviews.push(review);

            // Update average rating
            const totalRating = product.reviews.reduce(
                (sum, review) => sum + review.rating,
                0
            );
            product.rating.average = totalRating / product.reviews.length;
            product.rating.count = product.reviews.length;

            await product.save();

            res.status(201).json({
                success: true,
                message: "Review added successfully",
                data: { review },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error adding review",
            });
        }
    }
);

// @desc    Get product reviews
// @route   GET /api/products/:id/reviews
// @access  Public
router.get(
    "/:id/reviews",
    validateObjectId(),
    validatePagination,
    async (req, res) => {
        try {
            const product = await Product.findById(req.params.id)
                .populate("reviews.user", "firstName lastName")
                .select("reviews rating");

            if (!product) {
                return res.status(404).json({
                    success: false,
                    message: "Product not found",
                });
            }

            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 10;
            const skip = (page - 1) * limit;

            const reviews = product.reviews
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .slice(skip, skip + limit);

            res.json({
                success: true,
                data: {
                    reviews,
                    rating: product.rating,
                    pagination: {
                        currentPage: page,
                        totalPages: Math.ceil(product.reviews.length / limit),
                        totalReviews: product.reviews.length,
                        hasNextPage:
                            page < Math.ceil(product.reviews.length / limit),
                        hasPrevPage: page > 1,
                    },
                },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error fetching reviews",
            });
        }
    }
);

// @desc    Get product statistics
// @route   GET /api/products/stats/overview
// @access  Private (Admin)
router.get("/stats/overview", protect, authorize("admin"), async (req, res) => {
    try {
        const stats = await Product.aggregate([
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
                    averagePrice: { $avg: "$price" },
                    totalStock: { $sum: "$stock" },
                },
            },
        ]);

        const categoryStats = await Product.aggregate([
            {
                $group: {
                    _id: "$category",
                    count: { $sum: 1 },
                    averagePrice: { $avg: "$price" },
                },
            },
            { $sort: { count: -1 } },
        ]);

        res.json({
            success: true,
            data: {
                overview: stats[0] || {},
                categories: categoryStats,
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching product statistics",
        });
    }
});

module.exports = router;
