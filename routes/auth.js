const express = require("express");
const jwt = require("jsonwebtoken");
const { body } = require("express-validator");
const User = require("../models/User");
const {
    generateToken,
    generateRefreshToken,
    protect,
} = require("../middleware/auth");
const { handleValidationErrors } = require("../middleware/validation");

const router = express.Router();

// @desc    Register user
// @route   POST /api/auth/register
// @access  Public
router.post(
    "/register",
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
        handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const { firstName, lastName, email, phone, password } = req.body;

            // Check if user already exists
            const existingUser = await User.findOne({ email });
            if (existingUser) {
                return res.status(400).json({
                    success: false,
                    message: "User already exists with this email",
                });
            }

            // Create user
            const user = await User.create({
                firstName,
                lastName,
                email,
                phone,
                password,
            });

            // Generate tokens
            const token = generateToken(user._id);
            const refreshToken = generateRefreshToken(user._id);

            res.status(201).json({
                success: true,
                message: "User registered successfully",
                data: {
                    user: {
                        id: user._id,
                        firstName: user.firstName,
                        lastName: user.lastName,
                        email: user.email,
                        phone: user.phone,
                        role: user.role,
                    },
                    token,
                    refreshToken,
                },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error during registration",
                error:
                    process.env.NODE_ENV === "development"
                        ? error.message
                        : undefined,
            });
        }
    }
);

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
router.post(
    "/login",
    [
        body("email")
            .isEmail()
            .withMessage("Please provide a valid email")
            .normalizeEmail(),
        body("password").notEmpty().withMessage("Password is required"),
        handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const { email, password } = req.body;

            // Find user and include password
            const user = await User.findOne({ email }).select("+password");

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid credentials",
                });
            }

            // Check if account is locked
            if (user.isLocked) {
                return res.status(401).json({
                    success: false,
                    message:
                        "Account is temporarily locked due to too many failed login attempts",
                });
            }

            // Check if account is active
            if (!user.isActive) {
                return res.status(401).json({
                    success: false,
                    message: "Account has been deactivated",
                });
            }

            // Check password
            const isPasswordValid = await user.comparePassword(password);

            if (!isPasswordValid) {
                // Increment login attempts
                await user.incLoginAttempts();

                return res.status(401).json({
                    success: false,
                    message: "Invalid credentials",
                });
            }

            // Reset login attempts on successful login
            if (user.loginAttempts > 0) {
                await user.resetLoginAttempts();
            }

            // Update last login
            user.lastLogin = new Date();
            await user.save();

            // Generate tokens
            const token = generateToken(user._id);
            const refreshToken = generateRefreshToken(user._id);

            res.json({
                success: true,
                message: "Login successful",
                data: {
                    user: {
                        id: user._id,
                        firstName: user.firstName,
                        lastName: user.lastName,
                        email: user.email,
                        phone: user.phone,
                        role: user.role,
                        lastLogin: user.lastLogin,
                    },
                    token,
                    refreshToken,
                },
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error during login",
                error:
                    process.env.NODE_ENV === "development"
                        ? error.message
                        : undefined,
            });
        }
    }
);

// @desc    Refresh token
// @route   POST /api/auth/refresh
// @access  Public
router.post(
    "/refresh",
    [
        body("refreshToken")
            .notEmpty()
            .withMessage("Refresh token is required"),
        handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const { refreshToken } = req.body;

            // Verify refresh token
            const decoded = jwt.verify(
                refreshToken,
                process.env.JWT_REFRESH_SECRET
            );

            // Find user
            const user = await User.findById(decoded.userId);

            if (!user || !user.isActive) {
                return res.status(401).json({
                    success: false,
                    message: "Invalid refresh token",
                });
            }

            // Generate new tokens
            const newToken = generateToken(user._id);
            const newRefreshToken = generateRefreshToken(user._id);

            res.json({
                success: true,
                message: "Token refreshed successfully",
                data: {
                    token: newToken,
                    refreshToken: newRefreshToken,
                },
            });
        } catch (error) {
            res.status(401).json({
                success: false,
                message: "Invalid refresh token",
            });
        }
    }
);

// @desc    Get current user
// @route   GET /api/auth/me
// @access  Private
router.get("/me", protect, async (req, res) => {
    try {
        const user = await User.findById(req.user._id);

        res.json({
            success: true,
            data: {
                user: {
                    id: user._id,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    email: user.email,
                    phone: user.phone,
                    role: user.role,
                    address: user.address,
                    preferences: user.preferences,
                    lastLogin: user.lastLogin,
                    createdAt: user.createdAt,
                },
            },
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error fetching user data",
        });
    }
});

// @desc    Logout user
// @route   POST /api/auth/logout
// @access  Private
router.post("/logout", protect, async (req, res) => {
    try {
        // In a real application, you might want to blacklist the token
        // For now, we'll just return a success message
        res.json({
            success: true,
            message: "Logout successful",
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: "Server error during logout",
        });
    }
});

// @desc    Change password
// @route   PUT /api/auth/change-password
// @access  Private
router.put(
    "/change-password",
    protect,
    [
        body("currentPassword")
            .notEmpty()
            .withMessage("Current password is required"),
        body("newPassword")
            .isLength({ min: 6 })
            .withMessage("New password must be at least 6 characters long"),
        handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const { currentPassword, newPassword } = req.body;

            // Get user with password
            const user = await User.findById(req.user._id).select("+password");

            // Check current password
            const isCurrentPasswordValid = await user.comparePassword(
                currentPassword
            );

            if (!isCurrentPasswordValid) {
                return res.status(400).json({
                    success: false,
                    message: "Current password is incorrect",
                });
            }

            // Update password
            user.password = newPassword;
            await user.save();

            res.json({
                success: true,
                message: "Password changed successfully",
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error changing password",
            });
        }
    }
);

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
router.post(
    "/forgot-password",
    [
        body("email")
            .isEmail()
            .withMessage("Please provide a valid email")
            .normalizeEmail(),
        handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const { email } = req.body;

            const user = await User.findOne({ email });

            if (!user) {
                // Don't reveal if email exists or not
                return res.json({
                    success: true,
                    message:
                        "If the email exists, a password reset link has been sent",
                });
            }

            // Generate reset token (in a real app, you'd send this via email)
            const resetToken = jwt.sign(
                { userId: user._id },
                process.env.JWT_SECRET,
                { expiresIn: "1h" }
            );

            // Save reset token to user
            user.passwordResetToken = resetToken;
            user.passwordResetExpires = Date.now() + 60 * 60 * 1000; // 1 hour
            await user.save();

            // TODO: Send email with reset link
            // For now, we'll just return the token (remove this in production)
            res.json({
                success: true,
                message: "Password reset token generated",
                ...(process.env.NODE_ENV === "development" && { resetToken }),
            });
        } catch (error) {
            res.status(500).json({
                success: false,
                message: "Server error processing forgot password request",
            });
        }
    }
);

// @desc    Reset password
// @route   PUT /api/auth/reset-password
// @access  Public
router.put(
    "/reset-password",
    [
        body("token").notEmpty().withMessage("Reset token is required"),
        body("password")
            .isLength({ min: 6 })
            .withMessage("Password must be at least 6 characters long"),
        handleValidationErrors,
    ],
    async (req, res) => {
        try {
            const { token, password } = req.body;

            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Find user with valid reset token
            const user = await User.findOne({
                _id: decoded.userId,
                passwordResetToken: token,
                passwordResetExpires: { $gt: Date.now() },
            });

            if (!user) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid or expired reset token",
                });
            }

            // Update password
            user.password = password;
            user.passwordResetToken = undefined;
            user.passwordResetExpires = undefined;
            await user.save();

            res.json({
                success: true,
                message: "Password reset successfully",
            });
        } catch (error) {
            res.status(400).json({
                success: false,
                message: "Invalid or expired reset token",
            });
        }
    }
);

module.exports = router;
