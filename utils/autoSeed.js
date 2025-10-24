const { sequelize } = require("../config/database");
const { DataTypes } = require("sequelize");
const bcrypt = require("bcryptjs");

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

// Auto-seed function
const autoSeed = async () => {
    try {
        console.log("🌱 Auto-seeding database...");

        // Check if admin user exists
        const adminExists = await User.findOne({ where: { role: "admin" } });

        if (!adminExists) {
            // Create admin user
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

        // Check if products exist
        const productCount = await Product.count();

        if (productCount === 0) {
            // Get admin user for product creation
            const adminUser = await User.findOne({ where: { role: "admin" } });

            // Create sample products
            const sampleProducts = [
                {
                    name: "MANKEFOR Liquid Soap - Lavender",
                    description:
                        "Premium liquid soap with natural lavender extract. Gentle on skin, perfect for daily use. Contains moisturizing ingredients for soft, smooth skin.",
                    shortDescription:
                        "Premium lavender liquid soap with moisturizing properties",
                    category: "Liquid Soap",
                    subcategory: "Hand Soap",
                    brand: "MANKEFOR",
                    sku: "MF-LS-LAV-001",
                    price: 2500.0,
                    currency: "FCFA",
                    sizes: [
                        { size: "250ml", price: 2500, stock: 50 },
                        { size: "500ml", price: 4500, stock: 30 },
                        { size: "1L", price: 8000, stock: 20 },
                    ],
                    images: [
                        {
                            url: "/images/lavender-soap-1.jpg",
                            alt: "Lavender Liquid Soap",
                            isPrimary: true,
                        },
                        {
                            url: "/images/lavender-soap-2.jpg",
                            alt: "Lavender Liquid Soap Side View",
                        },
                    ],
                    tags: ["lavender", "moisturizing", "natural", "hand soap"],
                    features: [
                        {
                            name: "Natural Lavender Extract",
                            description: "Soothing lavender scent",
                        },
                        {
                            name: "Moisturizing",
                            description: "Keeps skin soft and hydrated",
                        },
                        {
                            name: "Gentle Formula",
                            description: "Suitable for all skin types",
                        },
                    ],
                    specifications: {
                        volume: "250ml, 500ml, 1L",
                        ingredients:
                            "Water, Sodium Lauryl Sulfate, Lavender Extract, Glycerin",
                        pH: "5.5-6.5",
                        packaging: "Plastic bottle with pump dispenser",
                    },
                    stock: 100,
                    isAvailable: true,
                    isFeatured: true,
                    isNewProduct: true,
                    isOnSale: false,
                    rating: { average: 4.5, count: 12 },
                    reviews: [
                        {
                            userId: 1,
                            rating: 5,
                            comment:
                                "Amazing scent and very gentle on my hands!",
                            date: new Date(),
                        },
                        {
                            userId: 2,
                            rating: 4,
                            comment: "Great product, love the lavender smell",
                            date: new Date(),
                        },
                    ],
                    seo: {
                        metaTitle:
                            "MANKEFOR Lavender Liquid Soap - Premium Hand Care",
                        metaDescription:
                            "Premium lavender liquid soap with natural extracts. Gentle, moisturizing formula perfect for daily hand care.",
                        keywords:
                            "lavender soap, liquid soap, hand soap, natural, moisturizing",
                    },
                    createdBy: adminUser.id,
                    updatedBy: adminUser.id,
                },
                {
                    name: "MANKEFOR Perfume - Rose Garden",
                    description:
                        "Elegant rose-scented perfume with long-lasting fragrance. Perfect for special occasions and daily wear. Made with premium essential oils.",
                    shortDescription:
                        "Elegant rose-scented perfume with long-lasting fragrance",
                    category: "Perfume",
                    subcategory: "Women's Perfume",
                    brand: "MANKEFOR",
                    sku: "MF-PF-ROS-001",
                    price: 15000.0,
                    currency: "FCFA",
                    sizes: [
                        { size: "30ml", price: 15000, stock: 25 },
                        { size: "50ml", price: 22000, stock: 15 },
                        { size: "100ml", price: 40000, stock: 10 },
                    ],
                    images: [
                        {
                            url: "/images/rose-perfume-1.jpg",
                            alt: "Rose Garden Perfume",
                            isPrimary: true,
                        },
                        {
                            url: "/images/rose-perfume-2.jpg",
                            alt: "Rose Garden Perfume Bottle",
                        },
                    ],
                    tags: [
                        "rose",
                        "perfume",
                        "women",
                        "elegant",
                        "long-lasting",
                    ],
                    features: [
                        {
                            name: "Long-lasting",
                            description: "Fragrance lasts up to 8 hours",
                        },
                        {
                            name: "Premium Essential Oils",
                            description:
                                "Made with high-quality rose essential oils",
                        },
                        {
                            name: "Elegant Packaging",
                            description: "Beautiful bottle design",
                        },
                    ],
                    specifications: {
                        volume: "30ml, 50ml, 100ml",
                        concentration: "Eau de Parfum",
                        alcoholContent: "70-80%",
                        packaging: "Glass bottle with spray dispenser",
                    },
                    stock: 50,
                    isAvailable: true,
                    isFeatured: true,
                    isNewProduct: false,
                    isOnSale: true,
                    salePrice: 12000.0,
                    saleStartDate: new Date(),
                    saleEndDate: new Date(
                        Date.now() + 30 * 24 * 60 * 60 * 1000
                    ), // 30 days from now
                    rating: { average: 4.8, count: 8 },
                    reviews: [
                        {
                            userId: 1,
                            rating: 5,
                            comment:
                                "Absolutely love this perfume! The rose scent is divine.",
                            date: new Date(),
                        },
                        {
                            userId: 2,
                            rating: 5,
                            comment: "Great value for money, lasts all day",
                            date: new Date(),
                        },
                    ],
                    seo: {
                        metaTitle:
                            "MANKEFOR Rose Garden Perfume - Elegant Women's Fragrance",
                        metaDescription:
                            "Elegant rose-scented perfume with long-lasting fragrance. Perfect for special occasions and daily wear.",
                        keywords:
                            "rose perfume, women perfume, elegant fragrance, long-lasting",
                    },
                    createdBy: adminUser.id,
                    updatedBy: adminUser.id,
                },
                {
                    name: "MANKEFOR Detergent - Fresh Clean",
                    description:
                        "Powerful laundry detergent that removes tough stains while keeping clothes fresh and clean. Suitable for all fabric types.",
                    shortDescription:
                        "Powerful laundry detergent for tough stains and fresh clean clothes",
                    category: "Detergent",
                    subcategory: "Laundry Detergent",
                    brand: "MANKEFOR",
                    sku: "MF-DT-FRS-001",
                    price: 3500.0,
                    currency: "FCFA",
                    sizes: [
                        { size: "500g", price: 3500, stock: 40 },
                        { size: "1kg", price: 6500, stock: 25 },
                        { size: "2kg", price: 12000, stock: 15 },
                    ],
                    images: [
                        {
                            url: "/images/detergent-1.jpg",
                            alt: "Fresh Clean Detergent",
                            isPrimary: true,
                        },
                        {
                            url: "/images/detergent-2.jpg",
                            alt: "Fresh Clean Detergent Package",
                        },
                    ],
                    tags: [
                        "detergent",
                        "laundry",
                        "stain removal",
                        "fresh",
                        "clean",
                    ],
                    features: [
                        {
                            name: "Stain Removal",
                            description: "Removes tough stains effectively",
                        },
                        {
                            name: "Fresh Scent",
                            description: "Leaves clothes smelling fresh",
                        },
                        {
                            name: "All Fabric Types",
                            description: "Safe for all types of fabrics",
                        },
                    ],
                    specifications: {
                        weight: "500g, 1kg, 2kg",
                        type: "Powder Detergent",
                        suitableFor: "All fabric types",
                        packaging: "Plastic container with measuring cup",
                    },
                    stock: 80,
                    isAvailable: true,
                    isFeatured: false,
                    isNewProduct: false,
                    isOnSale: false,
                    rating: { average: 4.2, count: 15 },
                    reviews: [
                        {
                            userId: 1,
                            rating: 4,
                            comment: "Good detergent, removes stains well",
                            date: new Date(),
                        },
                        {
                            userId: 2,
                            rating: 5,
                            comment: "Great value and effective cleaning",
                            date: new Date(),
                        },
                    ],
                    seo: {
                        metaTitle:
                            "MANKEFOR Fresh Clean Detergent - Powerful Laundry Care",
                        metaDescription:
                            "Powerful laundry detergent that removes tough stains while keeping clothes fresh and clean.",
                        keywords:
                            "laundry detergent, stain removal, fresh clean, laundry care",
                    },
                    createdBy: adminUser.id,
                    updatedBy: adminUser.id,
                },
                {
                    name: "MANKEFOR Bath Gel - Ocean Breeze",
                    description:
                        "Refreshing bath gel with ocean breeze scent. Creates rich lather and leaves skin feeling clean and refreshed. Perfect for daily shower routine.",
                    shortDescription:
                        "Refreshing ocean breeze bath gel for clean and refreshed skin",
                    category: "Bath Products",
                    subcategory: "Bath Gel",
                    brand: "MANKEFOR",
                    sku: "MF-BG-OCN-001",
                    price: 2800.0,
                    currency: "FCFA",
                    sizes: [
                        { size: "300ml", price: 2800, stock: 35 },
                        { size: "600ml", price: 5000, stock: 20 },
                        { size: "1L", price: 8500, stock: 12 },
                    ],
                    images: [
                        {
                            url: "/images/ocean-bath-gel-1.jpg",
                            alt: "Ocean Breeze Bath Gel",
                            isPrimary: true,
                        },
                        {
                            url: "/images/ocean-bath-gel-2.jpg",
                            alt: "Ocean Breeze Bath Gel Bottle",
                        },
                    ],
                    tags: [
                        "bath gel",
                        "ocean breeze",
                        "refreshing",
                        "shower",
                        "clean",
                    ],
                    features: [
                        {
                            name: "Rich Lather",
                            description: "Creates luxurious foam",
                        },
                        {
                            name: "Ocean Scent",
                            description: "Fresh ocean breeze fragrance",
                        },
                        {
                            name: "Moisturizing",
                            description: "Keeps skin soft and hydrated",
                        },
                    ],
                    specifications: {
                        volume: "300ml, 600ml, 1L",
                        type: "Bath Gel",
                        pH: "5.5-6.5",
                        packaging: "Plastic bottle with flip-top cap",
                    },
                    stock: 67,
                    isAvailable: true,
                    isFeatured: false,
                    isNewProduct: true,
                    isOnSale: false,
                    rating: { average: 4.3, count: 6 },
                    reviews: [
                        {
                            userId: 1,
                            rating: 4,
                            comment: "Love the ocean scent, very refreshing",
                            date: new Date(),
                        },
                        {
                            userId: 2,
                            rating: 5,
                            comment: "Great bath gel, creates nice lather",
                            date: new Date(),
                        },
                    ],
                    seo: {
                        metaTitle:
                            "MANKEFOR Ocean Breeze Bath Gel - Refreshing Shower Experience",
                        metaDescription:
                            "Refreshing bath gel with ocean breeze scent. Creates rich lather and leaves skin feeling clean and refreshed.",
                        keywords:
                            "bath gel, ocean breeze, refreshing, shower gel, clean",
                    },
                    createdBy: adminUser.id,
                    updatedBy: adminUser.id,
                },
                {
                    name: "MANKEFOR Bleach - White Magic",
                    description:
                        "Powerful bleach for whitening and disinfecting. Safe for most fabrics and surfaces. Perfect for laundry and household cleaning.",
                    shortDescription:
                        "Powerful bleach for whitening and disinfecting",
                    category: "Bleach",
                    subcategory: "Laundry Bleach",
                    brand: "MANKEFOR",
                    sku: "MF-BL-WHT-001",
                    price: 2000.0,
                    currency: "FCFA",
                    sizes: [
                        { size: "500ml", price: 2000, stock: 45 },
                        { size: "1L", price: 3500, stock: 30 },
                        { size: "2L", price: 6500, stock: 18 },
                    ],
                    images: [
                        {
                            url: "/images/bleach-1.jpg",
                            alt: "White Magic Bleach",
                            isPrimary: true,
                        },
                        {
                            url: "/images/bleach-2.jpg",
                            alt: "White Magic Bleach Bottle",
                        },
                    ],
                    tags: [
                        "bleach",
                        "whitening",
                        "disinfecting",
                        "laundry",
                        "cleaning",
                    ],
                    features: [
                        {
                            name: "Whitening Power",
                            description: "Effectively whitens fabrics",
                        },
                        {
                            name: "Disinfecting",
                            description: "Kills bacteria and germs",
                        },
                        {
                            name: "Safe Formula",
                            description:
                                "Safe for most fabrics when used properly",
                        },
                    ],
                    specifications: {
                        volume: "500ml, 1L, 2L",
                        concentration: "5.25% Sodium Hypochlorite",
                        pH: "11-12",
                        packaging: "Plastic bottle with secure cap",
                    },
                    stock: 93,
                    isAvailable: true,
                    isFeatured: false,
                    isNewProduct: false,
                    isOnSale: false,
                    rating: { average: 4.0, count: 10 },
                    reviews: [
                        {
                            userId: 1,
                            rating: 4,
                            comment: "Good bleach, whitens clothes effectively",
                            date: new Date(),
                        },
                        {
                            userId: 2,
                            rating: 4,
                            comment: "Works well for disinfecting",
                            date: new Date(),
                        },
                    ],
                    seo: {
                        metaTitle:
                            "MANKEFOR White Magic Bleach - Powerful Whitening & Disinfecting",
                        metaDescription:
                            "Powerful bleach for whitening and disinfecting. Safe for most fabrics and surfaces.",
                        keywords:
                            "bleach, whitening, disinfecting, laundry bleach, cleaning",
                    },
                    createdBy: adminUser.id,
                    updatedBy: adminUser.id,
                },
            ];

            await Product.bulkCreate(sampleProducts);
            console.log("✅ Sample products created:", sampleProducts.length);
        } else {
            console.log("ℹ️ Products already exist:", productCount);
        }

        console.log("🎉 Auto-seeding completed successfully!");
    } catch (error) {
        console.error("❌ Auto-seeding error:", error.message);
    }
};

module.exports = { autoSeed };
