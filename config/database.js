const { Sequelize } = require("sequelize");
const path = require("path");

// Create SQLite database connection
const sequelize = new Sequelize({
    dialect: "sqlite",
    storage: path.join(__dirname, "../database.sqlite"),
    logging: process.env.NODE_ENV === "development" ? console.log : false,
    define: {
        timestamps: true,
        underscored: false,
        freezeTableName: true,
    },
});

const connectDB = async () => {
    try {
        await sequelize.authenticate();
        console.log("📦 SQLite Database Connected");

        // Import models to register them with Sequelize
        require("../models");

        // Sync all models
        await sequelize.sync({ force: true });
        console.log("🔄 Database models synchronized");

        return sequelize;
    } catch (error) {
        console.error("❌ Database connection error:", error.message);
        process.exit(1);
    }
};

// Graceful shutdown
process.on("SIGINT", async () => {
    await sequelize.close();
    console.log("🔌 SQLite connection closed through app termination");
    process.exit(0);
});

module.exports = { sequelize, connectDB };
