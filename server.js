const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const compression = require("compression");
const rateLimit = require("express-rate-limit");
// const mongoSanitize = require("express-mongo-sanitize"); // Not needed for SQLite
const xss = require("xss-clean");
require("dotenv").config();

const { connectDB } = require("./config/database");
const { autoSeed } = require("./utils/autoSeed");
const errorHandler = require("./middleware/errorHandler");
const notFound = require("./middleware/notFound");

// Import routes
const authRoutes = require("./routes/auth");
const userRoutes = require("./routes/users");
const productRoutes = require("./routes/products");
const orderRoutes = require("./routes/orders");
const contactRoutes = require("./routes/contact");
const adminRoutes = require("./routes/admin");

const app = express();

// Connect to database and auto-seed
const initializeApp = async () => {
    try {
        await connectDB();
        await autoSeed();
    } catch (error) {
        console.error("❌ App initialization error:", error.message);
        process.exit(1);
    }
};

initializeApp();

// Security middleware
app.use(helmet());
// app.use(mongoSanitize()); // Not needed for SQLite
app.use(xss());

// Rate limiting
const limiter = rateLimit({
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100, // limit each IP to 100 requests per windowMs
    message: {
        error: "Too many requests from this IP, please try again later.",
    },
});
app.use(limiter);

// CORS configuration
const corsOptions = {
    origin: process.env.CORS_ORIGIN || [
        "http://localhost:3000",
        "http://localhost:8080",
    ],
    credentials: true,
    optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Compression middleware
app.use(compression());

// Logging middleware
if (process.env.NODE_ENV === "development") {
    app.use(morgan("dev"));
} else {
    app.use(morgan("combined"));
}

// Static files
app.use("/uploads", express.static("uploads"));

// Root endpoint
app.get("/", (req, res) => {
    res.status(200).json({
        status: "success",
        message: "Welcome to MANKEFOR COSMETIC PRODUCTION API",
        version: "1.0.0",
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
        endpoints: {
            health: "/health",
            api: "/api",
            auth: "/api/auth",
            users: "/api/users",
            products: "/api/products",
            orders: "/api/orders",
            contact: "/api/contact",
            admin: "/api/admin",
        },
    });
});

// Health check endpoint
app.get("/health", (req, res) => {
    res.status(200).json({
        status: "success",
        message: "MANKEFOR COSMETIC API is running",
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV,
    });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/admin", adminRoutes);

// API documentation endpoint
app.get("/api", (req, res) => {
    res.json({
        message: "MANKEFOR COSMETIC PRODUCTION API",
        version: "1.0.0",
        endpoints: {
            auth: "/api/auth",
            users: "/api/users",
            products: "/api/products",
            orders: "/api/orders",
            contact: "/api/contact",
            admin: "/api/admin",
        },
        documentation: "https://github.com/your-repo/api-docs",
    });
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
    console.log(`🚀 MANKEFOR COSMETIC API running on port ${PORT}`);
    console.log(`📊 Environment: ${process.env.NODE_ENV}`);
    console.log(`🌐 Health check: http://localhost:${PORT}/health`);
});

// Handle unhandled promise rejections
process.on("unhandledRejection", (err, promise) => {
    console.log(`❌ Unhandled Rejection: ${err.message}`);
    server.close(() => {
        process.exit(1);
    });
});

// Handle uncaught exceptions
process.on("uncaughtException", (err) => {
    console.log(`❌ Uncaught Exception: ${err.message}`);
    process.exit(1);
});

module.exports = app;
