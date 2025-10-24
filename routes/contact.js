const express = require("express");
const { body } = require("express-validator");
const Contact = require("../models/Contact");
const { protect, authorize } = require("../middleware/auth");
const {
    validateContact,
    validateObjectId,
    validatePagination,
} = require("../middleware/validation");

const router = express.Router();

// @desc    Submit contact form
// @route   POST /api/contact
// @access  Public
router.post("/", validateContact, async (req, res) => {
    try {
        const contactData = {
            ...req.body,
            ipAddress: req.ip,
            userAgent: req.get("User-Agent"),
        };

        const contact = await Contact.create(contactData);

        // TODO: Send email notification to admin
        // TODO: Send auto-reply to customer

        res.status(201).json({
            success: true,
            message:
                "Thank you for contacting us! We will get back to you soon.",
            data: { contact: { id: contact._id } },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error submitting contact form",
        });
    }
});

// @desc    Get all contact messages
// @route   GET /api/contact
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

            const { status, priority, category, isRead } = req.query;

            const filter = {};
            if (status) filter.status = status;
            if (priority) filter.priority = priority;
            if (category) filter.category = category;
            if (isRead !== undefined) filter.isRead = isRead === "true";

            const contacts = await Contact.find(filter)
                .populate("assignedTo", "firstName lastName")
                .populate("readBy", "firstName lastName")
                .populate("response.respondedBy", "firstName lastName")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limit);

            const total = await Contact.countDocuments(filter);

            res.json({
                success: true,
                data: {
                    contacts,
                    pagination: {
                        currentPage: page,
                        totalPages: Math.ceil(total / limit),
                        totalContacts: total,
                        hasNextPage: page < Math.ceil(total / limit),
                        hasPrevPage: page > 1,
                    },
                },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error fetching contact messages",
            });
        }
    }
);

// @desc    Get single contact message
// @route   GET /api/contact/:id
// @access  Private (Admin/Staff)
router.get(
    "/:id",
    protect,
    authorize("admin", "staff"),
    validateObjectId(),
    async (req, res) => {
        try {
            const contact = await Contact.findById(req.params.id)
                .populate("assignedTo", "firstName lastName")
                .populate("readBy", "firstName lastName")
                .populate("response.respondedBy", "firstName lastName")
                .populate("notes.createdBy", "firstName lastName");

            if (!contact) {
                return res.status(404).json({
                    success: false,
                    message: "Contact message not found",
                });
            }

            // Mark as read if not already read
            if (!contact.isRead) {
                await contact.markAsRead(req.user._id);
            }

            res.json({
                success: true,
                data: { contact },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error fetching contact message",
            });
        }
    }
);

// @desc    Update contact status
// @route   PUT /api/contact/:id/status
// @access  Private (Admin/Staff)
router.put(
    "/:id/status",
    protect,
    authorize("admin", "staff"),
    validateObjectId(),
    [
        body("status").isIn(["new", "in_progress", "resolved", "closed"]),
        body("note").optional().isLength({ max: 500 }),
        require("../middleware/validation").handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const contact = await Contact.findById(req.params.id);

            if (!contact) {
                return res.status(404).json({
                    success: false,
                    message: "Contact message not found",
                });
            }

            const { status, note } = req.body;

            contact.status = status;

            if (note) {
                await contact.addNote(note, req.user._id);
            }

            await contact.save();

            res.json({
                success: true,
                message: "Contact status updated successfully",
                data: { contact },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error updating contact status",
            });
        }
    }
);

// @desc    Assign contact to staff member
// @route   PUT /api/contact/:id/assign
// @access  Private (Admin/Staff)
router.put(
    "/:id/assign",
    protect,
    authorize("admin", "staff"),
    validateObjectId(),
    [
        body("assignedTo").isMongoId().withMessage("Invalid user ID"),
        require("../middleware/validation").handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const contact = await Contact.findById(req.params.id);

            if (!contact) {
                return res.status(404).json({
                    success: false,
                    message: "Contact message not found",
                });
            }

            const { assignedTo } = req.body;

            await contact.assignTo(assignedTo);

            res.json({
                success: true,
                message: "Contact assigned successfully",
                data: { contact },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error assigning contact",
            });
        }
    }
);

// @desc    Respond to contact
// @route   POST /api/contact/:id/respond
// @access  Private (Admin/Staff)
router.post(
    "/:id/respond",
    protect,
    authorize("admin", "staff"),
    validateObjectId(),
    [
        body("message")
            .notEmpty()
            .withMessage("Response message is required")
            .isLength({ max: 2000 }),
        require("../middleware/validation").handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const contact = await Contact.findById(req.params.id);

            if (!contact) {
                return res.status(404).json({
                    success: false,
                    message: "Contact message not found",
                });
            }

            const { message } = req.body;

            contact.response = {
                message,
                respondedBy: req.user._id,
                respondedAt: new Date(),
            };

            contact.status = "resolved";
            await contact.save();

            // TODO: Send email response to customer

            res.json({
                success: true,
                message: "Response sent successfully",
                data: { contact },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error sending response",
            });
        }
    }
);

// @desc    Add note to contact
// @route   POST /api/contact/:id/notes
// @access  Private (Admin/Staff)
router.post(
    "/:id/notes",
    protect,
    authorize("admin", "staff"),
    validateObjectId(),
    [
        body("note")
            .notEmpty()
            .withMessage("Note is required")
            .isLength({ max: 500 }),
        require("../middleware/validation").handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const contact = await Contact.findById(req.params.id);

            if (!contact) {
                return res.status(404).json({
                    success: false,
                    message: "Contact message not found",
                });
            }

            const { note } = req.body;

            await contact.addNote(note, req.user._id);

            res.json({
                success: true,
                message: "Note added successfully",
                data: { contact },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error adding note",
            });
        }
    }
);

// @desc    Delete contact message
// @route   DELETE /api/contact/:id
// @access  Private (Admin)
router.delete(
    "/:id",
    protect,
    authorize("admin"),
    validateObjectId(),
    async (req, res) => {
        try {
            const contact = await Contact.findById(req.params.id);

            if (!contact) {
                return res.status(404).json({
                    success: false,
                    message: "Contact message not found",
                });
            }

            await Contact.findByIdAndDelete(req.params.id);

            res.json({
                success: true,
                message: "Contact message deleted successfully",
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error deleting contact message",
            });
        }
    }
);

// @desc    Get contact statistics
// @route   GET /api/contact/stats/overview
// @access  Private (Admin)
router.get("/stats/overview", protect, authorize("admin"), async (req, res) => {
    try {
        const { startDate, endDate } = req.query;

        const stats = await Contact.getContactStats(startDate, endDate);

        res.json({
            success: true,
            data: { stats: stats[0] || {} },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching contact statistics",
        });
    }
});

module.exports = router;
