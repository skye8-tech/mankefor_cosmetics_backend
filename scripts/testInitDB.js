const { Sequelize } = require("sequelize");
const path = require("path");

// Create SQLite database connection
const sequelize = new Sequelize({
    dialect: "sqlite",
    storage: path.join(__dirname, "../database.sqlite"),
    logging: console.log,
    define: {
        timestamps: true,
        underscored: true,
        freezeTableName: true,
    },
});

const { DataTypes } = require("sequelize");

// Define User model
const User = sequelize.define(
    "User",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        firstName: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        lastName: {
            type: DataTypes.STRING(50),
            allowNull: false,
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true,
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: false,
        },
        password: {
            type: DataTypes.STRING(255),
            allowNull: false,
        },
        role: {
            type: DataTypes.ENUM("customer", "admin", "staff"),
            defaultValue: "customer",
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        isEmailVerified: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
    },
    {
        tableName: "users",
    }
);

const connectDB = async () => {
    try {
        await sequelize.authenticate();
        console.log("📦 SQLite Database Connected");

        // Sync all models
        await sequelize.sync({ force: true });
        console.log("🔄 Database models synchronized");

        return sequelize;
    } catch (error) {
        console.error("❌ Database connection error:", error.message);
        process.exit(1);
    }
};

const createAdminUser = async () => {
    try {
        const adminExists = await User.findOne({ where: { role: "admin" } });

        if (!adminExists) {
            const adminUser = await User.create({
                firstName: "Admin",
                lastName: "User",
                email: "admin@mankeforcosmetic.com",
                phone: "+237 651-586-004",
                password: "admin123!@#",
                role: "admin",
                isEmailVerified: true,
                isActive: true,
            });

            console.log("✅ Admin user created:", adminUser.email);
        } else {
            console.log("ℹ️ Admin user already exists");
        }
    } catch (error) {
        console.error("❌ Error creating admin user:", error.message);
    }
};

const initializeDatabase = async () => {
    await connectDB();
    await createAdminUser();

    console.log("🎉 Database initialization completed");
    process.exit(0);
};

// Run initialization if this file is executed directly
if (require.main === module) {
    initializeDatabase();
}

module.exports = { initializeDatabase };
