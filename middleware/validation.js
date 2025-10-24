const { body, param, query, validationResult } = require("express-validator");

// Handle validation errors
const handleValidationErrors = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            message: "Validation failed",
            errors: errors.array().map((error) => ({
                field: error.path,
                message: error.msg,
                value: error.value,
            })),
        });
    }
    next();
};

// User validation rules
const validateUserRegistration = [
    body("firstName")
        .trim()
        .notEmpty()
        .withMessage("First name is required")
        .isLength({ max: 50 })
        .withMessage("First name cannot exceed 50 characters"),

    body("lastName")
        .trim()
        .notEmpty()
        .withMessage("Last name is required")
        .isLength({ max: 50 })
        .withMessage("Last name cannot exceed 50 characters"),

    body("email")
        .isEmail()
        .withMessage("Please provide a valid email")
        .normalizeEmail(),

    body("phone")
        .matches(/^\+?[1-9]\d{1,14}$/)
        .withMessage("Please provide a valid phone number"),

    body("password")
        .isLength({ min: 6 })
        .withMessage("Password must be at least 6 characters long")
        .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
        .withMessage(
            "Password must contain at least one lowercase letter, one uppercase letter, and one number"
        ),

    handleValidationErrors,
];

const validateUserLogin = [
    body("email")
        .isEmail()
        .withMessage("Please provide a valid email")
        .normalizeEmail(),

    body("password").notEmpty().withMessage("Password is required"),

    handleValidationErrors,
];

const validateUserUpdate = [
    body("firstName")
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage("First name cannot exceed 50 characters"),

    body("lastName")
        .optional()
        .trim()
        .isLength({ max: 50 })
        .withMessage("Last name cannot exceed 50 characters"),

    body("phone")
        .optional()
        .matches(/^\+?[1-9]\d{1,14}$/)
        .withMessage("Please provide a valid phone number"),

    handleValidationErrors,
];

// Product validation rules
const validateProduct = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Product name is required")
        .isLength({ max: 100 })
        .withMessage("Product name cannot exceed 100 characters"),

    body("description")
        .trim()
        .notEmpty()
        .withMessage("Product description is required")
        .isLength({ max: 1000 })
        .withMessage("Description cannot exceed 1000 characters"),

    body("category")
        .isIn([
            "Liquid Soap",
            "Perfume",
            "Detergent",
            "Bath Products",
            "Bleach",
        ])
        .withMessage("Invalid product category"),

    body("price")
        .isNumeric()
        .withMessage("Price must be a number")
        .isFloat({ min: 0 })
        .withMessage("Price cannot be negative"),

    body("sku")
        .trim()
        .notEmpty()
        .withMessage("SKU is required")
        .isLength({ max: 50 })
        .withMessage("SKU cannot exceed 50 characters"),

    handleValidationErrors,
];

// Order validation rules
const validateOrder = [
    body("items")
        .isArray({ min: 1 })
        .withMessage("Order must contain at least one item"),

    body("items.*.product").isMongoId().withMessage("Invalid product ID"),

    body("items.*.quantity")
        .isInt({ min: 1 })
        .withMessage("Quantity must be at least 1"),

    body("shippingAddress.firstName")
        .trim()
        .notEmpty()
        .withMessage("Shipping first name is required"),

    body("shippingAddress.lastName")
        .trim()
        .notEmpty()
        .withMessage("Shipping last name is required"),

    body("shippingAddress.phone")
        .matches(/^\+?[1-9]\d{1,14}$/)
        .withMessage("Please provide a valid phone number"),

    body("shippingAddress.email")
        .isEmail()
        .withMessage("Please provide a valid email")
        .normalizeEmail(),

    body("shippingAddress.street")
        .trim()
        .notEmpty()
        .withMessage("Street address is required"),

    body("shippingAddress.city")
        .trim()
        .notEmpty()
        .withMessage("City is required"),

    body("shippingAddress.state")
        .trim()
        .notEmpty()
        .withMessage("State is required"),

    body("paymentMethod")
        .isIn(["cash_on_delivery", "bank_transfer", "mobile_money", "card"])
        .withMessage("Invalid payment method"),

    handleValidationErrors,
];

// Contact validation rules
const validateContact = [
    body("name")
        .trim()
        .notEmpty()
        .withMessage("Name is required")
        .isLength({ max: 100 })
        .withMessage("Name cannot exceed 100 characters"),

    body("email")
        .isEmail()
        .withMessage("Please provide a valid email")
        .normalizeEmail(),

    body("phone")
        .matches(/^\+?[1-9]\d{1,14}$/)
        .withMessage("Please provide a valid phone number"),

    body("subject")
        .trim()
        .notEmpty()
        .withMessage("Subject is required")
        .isLength({ max: 200 })
        .withMessage("Subject cannot exceed 200 characters"),

    body("message")
        .trim()
        .notEmpty()
        .withMessage("Message is required")
        .isLength({ max: 2000 })
        .withMessage("Message cannot exceed 2000 characters"),

    handleValidationErrors,
];

// Parameter validation
const validateObjectId = (paramName = "id") => [
    param(paramName).isMongoId().withMessage(`Invalid ${paramName}`),

    handleValidationErrors,
];

// Query validation
const validatePagination = [
    query("page")
        .optional()
        .isInt({ min: 1 })
        .withMessage("Page must be a positive integer"),

    query("limit")
        .optional()
        .isInt({ min: 1, max: 100 })
        .withMessage("Limit must be between 1 and 100"),

    query("sort")
        .optional()
        .isIn(["createdAt", "-createdAt", "name", "-name", "price", "-price"])
        .withMessage("Invalid sort parameter"),

    handleValidationErrors,
];

const validateSearch = [
    query("q")
        .optional()
        .trim()
        .isLength({ max: 100 })
        .withMessage("Search query cannot exceed 100 characters"),

    query("category")
        .optional()
        .isIn([
            "Liquid Soap",
            "Perfume",
            "Detergent",
            "Bath Products",
            "Bleach",
        ])
        .withMessage("Invalid category"),

    query("minPrice")
        .optional()
        .isFloat({ min: 0 })
        .withMessage("Minimum price must be a positive number"),

    query("maxPrice")
        .optional()
        .isFloat({ min: 0 })
        .withMessage("Maximum price must be a positive number"),

    handleValidationErrors,
];

module.exports = {
    handleValidationErrors,
    validateUserRegistration,
    validateUserLogin,
    validateUserUpdate,
    validateProduct,
    validateOrder,
    validateContact,
    validateObjectId,
    validatePagination,
    validateSearch,
};
