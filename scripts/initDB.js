const { sequelize } = require("../config/database");
const { DataTypes } = require("sequelize");
const bcrypt = require("bcryptjs");
require("dotenv").config();

// Define User model directly in the script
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
        emailVerificationToken: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        emailVerificationExpires: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        passwordResetToken: {
            type: DataTypes.STRING(255),
            allowNull: true,
        },
        passwordResetExpires: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        address: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: {},
        },
        preferences: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: {
                newsletter: true,
                notifications: true,
            },
        },
        lastLogin: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        loginAttempts: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        lockUntil: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        tableName: "users",
        hooks: {
            beforeSave: async (user) => {
                if (user.changed("password")) {
                    const salt = await bcrypt.genSalt(12);
                    user.password = await bcrypt.hash(user.password, salt);
                }
            },
        },
    }
);

// Define Product model
const Product = sequelize.define(
    "Product",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        name: {
            type: DataTypes.STRING(100),
            allowNull: false,
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false,
        },
        shortDescription: {
            type: DataTypes.STRING(200),
            allowNull: true,
        },
        category: {
            type: DataTypes.ENUM(
                "Liquid Soap",
                "Perfume",
                "Detergent",
                "Bath Products",
                "Bleach"
            ),
            allowNull: false,
        },
        subcategory: {
            type: DataTypes.STRING(100),
            allowNull: true,
        },
        brand: {
            type: DataTypes.STRING(50),
            defaultValue: "MANKEFOR",
            allowNull: true,
        },
        sku: {
            type: DataTypes.STRING(50),
            allowNull: false,
            unique: true,
        },
        price: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
        },
        currency: {
            type: DataTypes.ENUM("FCFA", "USD", "EUR"),
            defaultValue: "FCFA",
        },
        sizes: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: [],
        },
        images: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: [],
        },
        tags: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: [],
        },
        features: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: [],
        },
        specifications: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: {},
        },
        stock: {
            type: DataTypes.INTEGER,
            defaultValue: 0,
        },
        isAvailable: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
        isFeatured: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        isNewProduct: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        isOnSale: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        salePrice: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: true,
        },
        saleStartDate: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        saleEndDate: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        rating: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: {
                average: 0,
                count: 0,
            },
        },
        reviews: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: [],
        },
        seo: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: {},
        },
        createdBy: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: "users",
                key: "id",
            },
        },
        updatedBy: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: "users",
                key: "id",
            },
        },
    },
    {
        tableName: "products",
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
                email: process.env.ADMIN_EMAIL || "admin@mankeforcosmetic.com",
                phone: "+237 651-586-004",
                password: process.env.ADMIN_PASSWORD || "admin123!@#",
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

const createSampleProducts = async () => {
    try {
        const productCount = await Product.count();

        if (productCount === 0) {
            const adminUser = await User.findOne({ where: { role: "admin" } });

            const sampleProducts = [
                {
                    name: "Precious Liquid Soap",
                    description:
                        "Deep cleans clothes and keeps fabrics fresh and soft. Made with premium ingredients for superior cleaning power.",
                    shortDescription:
                        "Premium liquid soap for superior cleaning",
                    category: "Liquid Soap",
                    sku: "PLS-500",
                    price: 500,
                    currency: "FCFA",
                    sizes: [
                        {
                            size: "500ml",
                            price: 500,
                            stock: 100,
                            isAvailable: true,
                        },
                        {
                            size: "1000ml",
                            price: 1000,
                            stock: 50,
                            isAvailable: true,
                        },
                        {
                            size: "5000ml",
                            price: 5000,
                            stock: 20,
                            isAvailable: true,
                        },
                    ],
                    images: [
                        {
                            url: "/images/500.png",
                            alt: "Precious Liquid Soap 500ml",
                            isPrimary: true,
                        },
                        {
                            url: "/images/1000.png",
                            alt: "Precious Liquid Soap 1000ml",
                        },
                        {
                            url: "/images/5000.png",
                            alt: "Precious Liquid Soap 5000ml",
                        },
                    ],
                    tags: ["liquid", "soap", "cleaning", "premium", "fabric"],
                    features: [
                        {
                            title: "Deep Cleaning",
                            description: "Removes tough stains effectively",
                        },
                        {
                            title: "Fabric Softening",
                            description: "Keeps clothes soft and fresh",
                        },
                        {
                            title: "Premium Quality",
                            description: "Made with high-quality ingredients",
                        },
                    ],
                    specifications: {
                        volume: "500ml, 1000ml, 5000ml",
                        ingredients: [
                            "Surfactants",
                            "Fragrance",
                            "Preservatives",
                        ],
                        usageInstructions:
                            "Add to washing machine or use for hand washing",
                        warnings: [
                            "Keep out of reach of children",
                            "Avoid contact with eyes",
                        ],
                    },
                    stock: 170,
                    isAvailable: true,
                    isFeatured: true,
                    isNewProduct: false,
                    rating: { average: 4.5, count: 25 },
                    createdBy: adminUser.id,
                },
                {
                    name: "Precious Essence",
                    description:
                        "A timeless fragrance crafted for elegance, confidence, and unforgettable presence. Perfect for special occasions.",
                    shortDescription: "Elegant fragrance for special moments",
                    category: "Perfume",
                    sku: "PE-001",
                    price: 15000,
                    currency: "FCFA",
                    sizes: [
                        {
                            size: "50ml",
                            price: 15000,
                            stock: 30,
                            isAvailable: true,
                        },
                        {
                            size: "100ml",
                            price: 25000,
                            stock: 20,
                            isAvailable: true,
                        },
                    ],
                    images: [
                        {
                            url: "/images/perfume 7.jpg",
                            alt: "Precious Essence",
                            isPrimary: true,
                        },
                        {
                            url: "/images/perfume 8.jpg",
                            alt: "Precious Essence Variant",
                        },
                        {
                            url: "/images/perfume 9.jpg",
                            alt: "Precious Essence Collection",
                        },
                    ],
                    tags: [
                        "perfume",
                        "fragrance",
                        "elegance",
                        "luxury",
                        "special",
                    ],
                    features: [
                        {
                            title: "Long Lasting",
                            description: "Fragrance lasts up to 8 hours",
                        },
                        {
                            title: "Elegant Scent",
                            description: "Sophisticated and timeless fragrance",
                        },
                        {
                            title: "Premium Bottle",
                            description: "Beautiful packaging for gifting",
                        },
                    ],
                    specifications: {
                        volume: "50ml, 100ml",
                        ingredients: ["Alcohol", "Fragrance Oils", "Fixatives"],
                        usageInstructions:
                            "Apply to pulse points for best results",
                        warnings: [
                            "For external use only",
                            "Test for skin sensitivity",
                        ],
                    },
                    stock: 50,
                    isAvailable: true,
                    isFeatured: true,
                    isNewProduct: true,
                    rating: { average: 4.8, count: 15 },
                    createdBy: adminUser.id,
                },
                {
                    name: "Precious Power Wash",
                    description:
                        "Engineered on stains, made for families. Powerful solution for tough stains and heavy-duty cleaning.",
                    shortDescription: "Powerful detergent for tough stains",
                    category: "Detergent",
                    sku: "PPW-001",
                    price: 2000,
                    currency: "FCFA",
                    sizes: [
                        {
                            size: "1kg",
                            price: 2000,
                            stock: 40,
                            isAvailable: true,
                        },
                        {
                            size: "2kg",
                            price: 3500,
                            stock: 25,
                            isAvailable: true,
                        },
                        {
                            size: "5kg",
                            price: 8000,
                            stock: 15,
                            isAvailable: true,
                        },
                    ],
                    images: [
                        {
                            url: "/images/power 1.webp",
                            alt: "Precious Power Wash",
                            isPrimary: true,
                        },
                        {
                            url: "/images/power 2.webp",
                            alt: "Precious Power Wash Variant",
                        },
                        {
                            url: "/images/power 5.webp",
                            alt: "Precious Power Wash Collection",
                        },
                    ],
                    tags: [
                        "detergent",
                        "power",
                        "stains",
                        "heavy-duty",
                        "family",
                    ],
                    features: [
                        {
                            title: "Stain Fighting",
                            description: "Removes even the toughest stains",
                        },
                        {
                            title: "Family Safe",
                            description: "Safe for all family members",
                        },
                        {
                            title: "Concentrated Formula",
                            description: "More cleaning power per use",
                        },
                    ],
                    specifications: {
                        volume: "1kg, 2kg, 5kg",
                        ingredients: [
                            "Enzymes",
                            "Surfactants",
                            "Bleaching Agents",
                        ],
                        usageInstructions:
                            "Use according to load size and soil level",
                        warnings: ["Keep dry", "Store in cool place"],
                    },
                    stock: 80,
                    isAvailable: true,
                    isFeatured: false,
                    isNewProduct: false,
                    rating: { average: 4.3, count: 30 },
                    createdBy: adminUser.id,
                },
                {
                    name: "Precious Bath Glow",
                    description:
                        "Nourish your skin with every wash. Gentle, radiant, and refreshing bath experience.",
                    shortDescription: "Gentle bath product for radiant skin",
                    category: "Bath Products",
                    sku: "PBG-001",
                    price: 3000,
                    currency: "FCFA",
                    sizes: [
                        {
                            size: "500ml",
                            price: 3000,
                            stock: 35,
                            isAvailable: true,
                        },
                        {
                            size: "1000ml",
                            price: 5500,
                            stock: 20,
                            isAvailable: true,
                        },
                    ],
                    images: [
                        {
                            url: "/images/bathing 4.jpg",
                            alt: "Precious Bath Glow",
                            isPrimary: true,
                        },
                        {
                            url: "/images/bathing 6.jpg",
                            alt: "Precious Bath Glow Variant",
                        },
                        {
                            url: "/images/bathing 7.jpg",
                            alt: "Precious Bath Glow Collection",
                        },
                    ],
                    tags: ["bath", "glow", "skin", "nourish", "gentle"],
                    features: [
                        {
                            title: "Skin Nourishing",
                            description: "Contains vitamins and moisturizers",
                        },
                        {
                            title: "Gentle Formula",
                            description: "Suitable for sensitive skin",
                        },
                        {
                            title: "Refreshing Scent",
                            description: "Pleasant fragrance that lasts",
                        },
                    ],
                    specifications: {
                        volume: "500ml, 1000ml",
                        ingredients: [
                            "Moisturizers",
                            "Vitamins",
                            "Natural Oils",
                        ],
                        usageInstructions:
                            "Apply to wet skin, lather, and rinse",
                        warnings: [
                            "Avoid contact with eyes",
                            "Discontinue if irritation occurs",
                        ],
                    },
                    stock: 55,
                    isAvailable: true,
                    isFeatured: false,
                    isNewProduct: true,
                    rating: { average: 4.6, count: 20 },
                    createdBy: adminUser.id,
                },
                {
                    name: "Precious Pure Bleach",
                    description:
                        "Gentle on fabrics, tough on dirt. Pure, powerful clean that's safe for your family.",
                    shortDescription:
                        "Pure bleach for safe and effective cleaning",
                    category: "Bleach",
                    sku: "PPB-001",
                    price: 1500,
                    currency: "FCFA",
                    sizes: [
                        {
                            size: "500ml",
                            price: 1500,
                            stock: 45,
                            isAvailable: true,
                        },
                        {
                            size: "1000ml",
                            price: 2800,
                            stock: 30,
                            isAvailable: true,
                        },
                    ],
                    images: [
                        {
                            url: "/images/javel 3.jpg",
                            alt: "Precious Pure Bleach",
                            isPrimary: true,
                        },
                        {
                            url: "/images/javel 5.webp",
                            alt: "Precious Pure Bleach Variant",
                        },
                        {
                            url: "/images/javel 6.jpg",
                            alt: "Precious Pure Bleach Collection",
                        },
                    ],
                    tags: ["bleach", "pure", "safe", "family", "cleaning"],
                    features: [
                        {
                            title: "Fabric Safe",
                            description: "Gentle on most fabrics",
                        },
                        {
                            title: "Powerful Clean",
                            description: "Effective against stains and odors",
                        },
                        {
                            title: "Family Safe",
                            description: "Safe for household use",
                        },
                    ],
                    specifications: {
                        volume: "500ml, 1000ml",
                        ingredients: [
                            "Sodium Hypochlorite",
                            "Stabilizers",
                            "Water",
                        ],
                        usageInstructions:
                            "Dilute according to instructions, use with care",
                        warnings: [
                            "Do not mix with other chemicals",
                            "Use in well-ventilated area",
                        ],
                    },
                    stock: 75,
                    isAvailable: true,
                    isFeatured: false,
                    isNewProduct: false,
                    rating: { average: 4.2, count: 18 },
                    createdBy: adminUser.id,
                },
            ];

            await Product.bulkCreate(sampleProducts);
            console.log("✅ Sample products created");
        } else {
            console.log("ℹ️ Products already exist");
        }
    } catch (error) {
        console.error("❌ Error creating sample products:", error.message);
    }
};

const initializeDatabase = async () => {
    await connectDB();
    await createAdminUser();
    await createSampleProducts();

    console.log("🎉 Database initialization completed");
    process.exit(0);
};

// Run initialization if this file is executed directly
if (require.main === module) {
    initializeDatabase();
}

module.exports = { initializeDatabase };
