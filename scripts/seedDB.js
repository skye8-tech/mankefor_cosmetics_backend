const { sequelize } = require("../config/database");
const { DataTypes } = require("sequelize");
const bcrypt = require("bcryptjs");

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

// Define Order model
const Order = sequelize.define(
    "Order",
    {
        id: {
            type: DataTypes.INTEGER,
            primaryKey: true,
            autoIncrement: true,
        },
        orderNumber: {
            type: DataTypes.STRING(20),
            allowNull: false,
            unique: true,
        },
        customer: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: {
                model: "users",
                key: "id",
            },
        },
        items: {
            type: DataTypes.JSON,
            allowNull: false,
            defaultValue: [],
        },
        shippingAddress: {
            type: DataTypes.JSON,
            allowNull: false,
        },
        billingAddress: {
            type: DataTypes.JSON,
            allowNull: true,
        },
        pricing: {
            type: DataTypes.JSON,
            allowNull: false,
        },
        status: {
            type: DataTypes.ENUM(
                "pending",
                "confirmed",
                "processing",
                "shipped",
                "delivered",
                "cancelled",
                "refunded"
            ),
            defaultValue: "pending",
        },
        paymentStatus: {
            type: DataTypes.ENUM(
                "pending",
                "paid",
                "failed",
                "refunded",
                "partially_refunded"
            ),
            defaultValue: "pending",
        },
        paymentMethod: {
            type: DataTypes.ENUM(
                "cash_on_delivery",
                "bank_transfer",
                "mobile_money",
                "card"
            ),
            allowNull: false,
        },
        paymentDetails: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: {},
        },
        shipping: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: {},
        },
        notes: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: {},
        },
        timeline: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: [],
        },
        isActive: {
            type: DataTypes.BOOLEAN,
            defaultValue: true,
        },
    },
    {
        tableName: "orders",
    }
);

const connectDB = async () => {
    try {
        await sequelize.authenticate();
        console.log("📦 SQLite Database Connected");

        // Sync all models
        await sequelize.sync({ alter: true });
        console.log("🔄 Database models synchronized");

        return sequelize;
    } catch (error) {
        console.error("❌ Database connection error:", error.message);
        process.exit(1);
    }
};

const createSampleUsers = async () => {
    try {
        console.log("👥 Creating sample users...");

        // Check if users already exist
        const existingUsers = await User.count();
        if (existingUsers > 0) {
            console.log("ℹ️ Users already exist, skipping user creation");
            return await User.findAll({ limit: 2 });
        }

        const sampleUsers = [
            {
                firstName: "Alice",
                lastName: "Johnson",
                email: "alice.johnson@example.com",
                phone: "+237123456789",
                password: "password123",
                role: "customer",
                isEmailVerified: true,
                isActive: true,
                address: {
                    street: "123 Main Street",
                    city: "Bamenda",
                    state: "North West",
                    zipCode: "12345",
                    country: "Cameroon",
                },
                preferences: {
                    newsletter: true,
                    notifications: true,
                },
            },
            {
                firstName: "Bob",
                lastName: "Smith",
                email: "bob.smith@example.com",
                phone: "+237987654321",
                password: "password123",
                role: "customer",
                isEmailVerified: true,
                isActive: true,
                address: {
                    street: "456 Oak Avenue",
                    city: "Douala",
                    state: "Littoral",
                    zipCode: "54321",
                    country: "Cameroon",
                },
                preferences: {
                    newsletter: false,
                    notifications: true,
                },
            },
        ];

        const users = await User.bulkCreate(sampleUsers);
        console.log("✅ Sample users created:", users.length);
        return users;
    } catch (error) {
        console.error("❌ Error creating sample users:", error.message);
        return [];
    }
};

const createSampleProducts = async () => {
    try {
        console.log("🛍️ Creating sample products...");

        // Check if products already exist
        const existingProducts = await Product.count();
        if (existingProducts > 0) {
            console.log("ℹ️ Products already exist, skipping product creation");
            return await Product.findAll();
        }

        const adminUser = await User.findOne({ where: { role: "admin" } });
        if (!adminUser) {
            console.log("⚠️ No admin user found, using first user as creator");
            const firstUser = await User.findOne();
            if (!firstUser) {
                throw new Error("No users found to create products");
            }
        }

        const sampleProducts = [
            {
                name: "Precious Liquid Soap - Premium",
                description:
                    "Ultra-concentrated liquid soap with advanced cleaning formula. Removes tough stains while keeping fabrics soft and fresh. Perfect for all types of fabrics and washing machines.",
                shortDescription:
                    "Premium liquid soap for superior cleaning power",
                category: "Liquid Soap",
                sku: "PLS-PREMIUM-001",
                price: 750,
                currency: "FCFA",
                sizes: [
                    {
                        size: "500ml",
                        price: 750,
                        stock: 150,
                        isAvailable: true,
                    },
                    {
                        size: "1000ml",
                        price: 1400,
                        stock: 80,
                        isAvailable: true,
                    },
                    {
                        size: "5000ml",
                        price: 6500,
                        stock: 25,
                        isAvailable: true,
                    },
                ],
                images: [
                    {
                        url: "/images/premium-liquid-soap-500ml.jpg",
                        alt: "Precious Liquid Soap Premium 500ml",
                        isPrimary: true,
                    },
                    {
                        url: "/images/premium-liquid-soap-1000ml.jpg",
                        alt: "Precious Liquid Soap Premium 1000ml",
                    },
                ],
                tags: [
                    "liquid",
                    "soap",
                    "premium",
                    "concentrated",
                    "fabric-care",
                ],
                features: [
                    {
                        title: "Advanced Cleaning",
                        description: "Removes even the toughest stains",
                    },
                    {
                        title: "Fabric Protection",
                        description: "Keeps clothes soft and prevents fading",
                    },
                    {
                        title: "Concentrated Formula",
                        description: "More cleaning power per drop",
                    },
                ],
                specifications: {
                    volume: "500ml, 1000ml, 5000ml",
                    ingredients: [
                        "Advanced Surfactants",
                        "Fabric Softeners",
                        "Stain Fighters",
                    ],
                    usageInstructions:
                        "Add 1-2 caps to washing machine or use for hand washing",
                    warnings: [
                        "Keep out of reach of children",
                        "Avoid contact with eyes",
                    ],
                },
                stock: 255,
                isAvailable: true,
                isFeatured: true,
                isNewProduct: false,
                rating: { average: 4.7, count: 45 },
                createdBy: adminUser?.id || (await User.findOne()).id,
            },
            {
                name: "Precious Essence - Royal Collection",
                description:
                    "An exquisite fragrance that embodies elegance and sophistication. Crafted with the finest ingredients, this perfume creates an unforgettable presence for any special occasion.",
                shortDescription: "Luxurious fragrance for special moments",
                category: "Perfume",
                sku: "PE-ROYAL-001",
                price: 18000,
                currency: "FCFA",
                sizes: [
                    {
                        size: "50ml",
                        price: 18000,
                        stock: 40,
                        isAvailable: true,
                    },
                    {
                        size: "100ml",
                        price: 32000,
                        stock: 25,
                        isAvailable: true,
                    },
                ],
                images: [
                    {
                        url: "/images/royal-essence-50ml.jpg",
                        alt: "Precious Essence Royal Collection",
                        isPrimary: true,
                    },
                    {
                        url: "/images/royal-essence-100ml.jpg",
                        alt: "Precious Essence Royal Collection 100ml",
                    },
                ],
                tags: ["perfume", "fragrance", "luxury", "elegance", "royal"],
                features: [
                    {
                        title: "Long Lasting",
                        description: "Fragrance lasts up to 12 hours",
                    },
                    {
                        title: "Premium Ingredients",
                        description: "Made with the finest fragrance oils",
                    },
                    {
                        title: "Elegant Packaging",
                        description: "Beautiful bottle perfect for gifting",
                    },
                ],
                specifications: {
                    volume: "50ml, 100ml",
                    ingredients: [
                        "Premium Alcohol",
                        "Fine Fragrance Oils",
                        "Natural Fixatives",
                    ],
                    usageInstructions: "Apply to pulse points for best results",
                    warnings: [
                        "For external use only",
                        "Test for skin sensitivity",
                    ],
                },
                stock: 65,
                isAvailable: true,
                isFeatured: true,
                isNewProduct: true,
                rating: { average: 4.9, count: 28 },
                createdBy: adminUser?.id || (await User.findOne()).id,
            },
            {
                name: "Precious Power Wash - Heavy Duty",
                description:
                    "Maximum strength detergent designed for the toughest cleaning challenges. Perfect for heavily soiled clothes, work uniforms, and family laundry.",
                shortDescription: "Heavy duty detergent for tough stains",
                category: "Detergent",
                sku: "PPW-HEAVY-001",
                price: 2500,
                currency: "FCFA",
                sizes: [
                    {
                        size: "1kg",
                        price: 2500,
                        stock: 60,
                        isAvailable: true,
                    },
                    {
                        size: "2kg",
                        price: 4500,
                        stock: 35,
                        isAvailable: true,
                    },
                    {
                        size: "5kg",
                        price: 10000,
                        stock: 20,
                        isAvailable: true,
                    },
                ],
                images: [
                    {
                        url: "/images/heavy-duty-detergent-1kg.jpg",
                        alt: "Precious Power Wash Heavy Duty",
                        isPrimary: true,
                    },
                    {
                        url: "/images/heavy-duty-detergent-2kg.jpg",
                        alt: "Precious Power Wash Heavy Duty 2kg",
                    },
                ],
                tags: ["detergent", "heavy-duty", "stains", "power", "family"],
                features: [
                    {
                        title: "Maximum Strength",
                        description: "Handles the toughest stains and dirt",
                    },
                    {
                        title: "Family Safe",
                        description:
                            "Safe for all family members including children",
                    },
                    {
                        title: "High Efficiency",
                        description:
                            "Works in both regular and HE washing machines",
                    },
                ],
                specifications: {
                    volume: "1kg, 2kg, 5kg",
                    ingredients: [
                        "Power Enzymes",
                        "Advanced Surfactants",
                        "Bleaching Agents",
                    ],
                    usageInstructions:
                        "Use according to load size and soil level",
                    warnings: ["Keep dry", "Store in cool place"],
                },
                stock: 115,
                isAvailable: true,
                isFeatured: false,
                isNewProduct: false,
                rating: { average: 4.4, count: 52 },
                createdBy: adminUser?.id || (await User.findOne()).id,
            },
            {
                name: "Precious Bath Glow - Sensitive Skin",
                description:
                    "Gentle bath product specially formulated for sensitive skin. Enriched with natural moisturizers and vitamins to nourish and protect your skin.",
                shortDescription: "Gentle bath product for sensitive skin",
                category: "Bath Products",
                sku: "PBG-SENSITIVE-001",
                price: 3500,
                currency: "FCFA",
                sizes: [
                    {
                        size: "500ml",
                        price: 3500,
                        stock: 45,
                        isAvailable: true,
                    },
                    {
                        size: "1000ml",
                        price: 6500,
                        stock: 30,
                        isAvailable: true,
                    },
                ],
                images: [
                    {
                        url: "/images/sensitive-bath-glow-500ml.jpg",
                        alt: "Precious Bath Glow Sensitive Skin",
                        isPrimary: true,
                    },
                    {
                        url: "/images/sensitive-bath-glow-1000ml.jpg",
                        alt: "Precious Bath Glow Sensitive Skin 1000ml",
                    },
                ],
                tags: ["bath", "sensitive", "skin", "gentle", "moisturizing"],
                features: [
                    {
                        title: "Hypoallergenic",
                        description: "Suitable for sensitive and delicate skin",
                    },
                    {
                        title: "Moisturizing",
                        description:
                            "Contains natural moisturizers and vitamins",
                    },
                    {
                        title: "Gentle Formula",
                        description: "Mild cleansing without irritation",
                    },
                ],
                specifications: {
                    volume: "500ml, 1000ml",
                    ingredients: [
                        "Natural Moisturizers",
                        "Vitamins E & B5",
                        "Aloe Vera",
                    ],
                    usageInstructions:
                        "Apply to wet skin, lather gently, and rinse thoroughly",
                    warnings: [
                        "Avoid contact with eyes",
                        "Discontinue if irritation occurs",
                    ],
                },
                stock: 75,
                isAvailable: true,
                isFeatured: false,
                isNewProduct: true,
                rating: { average: 4.6, count: 33 },
                createdBy: adminUser?.id || (await User.findOne()).id,
            },
            {
                name: "Precious Pure Bleach - Concentrated",
                description:
                    "High-concentration bleach for maximum whitening and disinfecting power. Safe for most fabrics when used as directed.",
                shortDescription: "Concentrated bleach for maximum whitening",
                category: "Bleach",
                sku: "PPB-CONCENTRATED-001",
                price: 1800,
                currency: "FCFA",
                sizes: [
                    {
                        size: "500ml",
                        price: 1800,
                        stock: 55,
                        isAvailable: true,
                    },
                    {
                        size: "1000ml",
                        price: 3200,
                        stock: 35,
                        isAvailable: true,
                    },
                ],
                images: [
                    {
                        url: "/images/concentrated-bleach-500ml.jpg",
                        alt: "Precious Pure Bleach Concentrated",
                        isPrimary: true,
                    },
                    {
                        url: "/images/concentrated-bleach-1000ml.jpg",
                        alt: "Precious Pure Bleach Concentrated 1000ml",
                    },
                ],
                tags: [
                    "bleach",
                    "concentrated",
                    "whitening",
                    "disinfecting",
                    "safe",
                ],
                features: [
                    {
                        title: "High Concentration",
                        description: "Maximum whitening and disinfecting power",
                    },
                    {
                        title: "Fabric Safe",
                        description: "Safe for most fabrics when used properly",
                    },
                    {
                        title: "Multi-Purpose",
                        description:
                            "Great for laundry, cleaning, and disinfecting",
                    },
                ],
                specifications: {
                    volume: "500ml, 1000ml",
                    ingredients: [
                        "Sodium Hypochlorite",
                        "Stabilizers",
                        "Purified Water",
                    ],
                    usageInstructions:
                        "Dilute according to instructions, use with care",
                    warnings: [
                        "Do not mix with other chemicals",
                        "Use in well-ventilated area",
                    ],
                },
                stock: 90,
                isAvailable: true,
                isFeatured: false,
                isNewProduct: false,
                rating: { average: 4.3, count: 41 },
                createdBy: adminUser?.id || (await User.findOne()).id,
            },
        ];

        const products = await Product.bulkCreate(sampleProducts);
        console.log("✅ Sample products created:", products.length);
        return products;
    } catch (error) {
        console.error("❌ Error creating sample products:", error.message);
        return [];
    }
};

const createSampleOrders = async () => {
    try {
        console.log("📦 Creating sample orders...");

        // Check if orders already exist
        const existingOrders = await Order.count();
        if (existingOrders > 0) {
            console.log("ℹ️ Orders already exist, skipping order creation");
            return await Order.findAll();
        }

        const users = await User.findAll({
            where: { role: "customer" },
            limit: 2,
        });
        const products = await Product.findAll();

        if (users.length === 0 || products.length === 0) {
            console.log(
                "⚠️ No users or products found, skipping order creation"
            );
            return [];
        }

        const sampleOrders = [
            {
                customer: users[0].id,
                items: [
                    {
                        product: products[0].id,
                        quantity: 2,
                        size: "500ml",
                        price: products[0].price,
                        total: products[0].price * 2,
                    },
                    {
                        product: products[1].id,
                        quantity: 1,
                        size: "50ml",
                        price: products[1].price,
                        total: products[1].price * 1,
                    },
                ],
                shippingAddress: {
                    firstName: users[0].firstName,
                    lastName: users[0].lastName,
                    phone: users[0].phone,
                    email: users[0].email,
                    street: users[0].address.street,
                    city: users[0].address.city,
                    state: users[0].address.state,
                    zipCode: users[0].address.zipCode,
                    country: users[0].address.country,
                    instructions: "Please deliver during business hours",
                },
                billingAddress: {
                    firstName: users[0].firstName,
                    lastName: users[0].lastName,
                    phone: users[0].phone,
                    email: users[0].email,
                    street: users[0].address.street,
                    city: users[0].address.city,
                    state: users[0].address.state,
                    zipCode: users[0].address.zipCode,
                    country: users[0].address.country,
                },
                pricing: {
                    subtotal: products[0].price * 2 + products[1].price,
                    shipping: 1000,
                    tax: (products[0].price * 2 + products[1].price) * 0.1,
                    discount: 0,
                    total:
                        products[0].price * 2 +
                        products[1].price +
                        1000 +
                        (products[0].price * 2 + products[1].price) * 0.1,
                    currency: "FCFA",
                },
                status: "delivered",
                paymentStatus: "paid",
                paymentMethod: "cash_on_delivery",
                paymentDetails: {
                    transactionId: "TXN001",
                    paymentGateway: "cash_on_delivery",
                    paidAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
                },
                shipping: {
                    method: "standard",
                    trackingNumber: "TRK001",
                    carrier: "Local Delivery",
                    estimatedDelivery: new Date(
                        Date.now() - 3 * 24 * 60 * 60 * 1000
                    ), // 3 days ago
                    shippedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000), // 4 days ago
                    deliveredAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
                    deliveryNotes: "Delivered successfully",
                },
                notes: {
                    customer: "Please deliver during business hours",
                    admin: "Customer was satisfied with delivery",
                    internal: "Order processed smoothly",
                },
                timeline: [
                    {
                        status: "pending",
                        timestamp: new Date(
                            Date.now() - 7 * 24 * 60 * 60 * 1000
                        ),
                        note: "Order placed",
                    },
                    {
                        status: "confirmed",
                        timestamp: new Date(
                            Date.now() - 6 * 24 * 60 * 60 * 1000
                        ),
                        note: "Order confirmed",
                    },
                    {
                        status: "processing",
                        timestamp: new Date(
                            Date.now() - 5 * 24 * 60 * 60 * 1000
                        ),
                        note: "Order being processed",
                    },
                    {
                        status: "shipped",
                        timestamp: new Date(
                            Date.now() - 4 * 24 * 60 * 60 * 1000
                        ),
                        note: "Order shipped",
                    },
                    {
                        status: "delivered",
                        timestamp: new Date(
                            Date.now() - 2 * 24 * 60 * 60 * 1000
                        ),
                        note: "Order delivered successfully",
                    },
                ],
                isActive: true,
            },
            {
                customer: users[1].id,
                items: [
                    {
                        product: products[2].id,
                        quantity: 1,
                        size: "2kg",
                        price: 4500,
                        total: 4500,
                    },
                    {
                        product: products[3].id,
                        quantity: 2,
                        size: "500ml",
                        price: products[3].price,
                        total: products[3].price * 2,
                    },
                ],
                shippingAddress: {
                    firstName: users[1].firstName,
                    lastName: users[1].lastName,
                    phone: users[1].phone,
                    email: users[1].email,
                    street: users[1].address.street,
                    city: users[1].address.city,
                    state: users[1].address.state,
                    zipCode: users[1].address.zipCode,
                    country: users[1].address.country,
                    instructions: "Leave at front door if no one is home",
                },
                billingAddress: {
                    firstName: users[1].firstName,
                    lastName: users[1].lastName,
                    phone: users[1].phone,
                    email: users[1].email,
                    street: users[1].address.street,
                    city: users[1].address.city,
                    state: users[1].address.state,
                    zipCode: users[1].address.zipCode,
                    country: users[1].address.country,
                },
                pricing: {
                    subtotal: 4500 + products[3].price * 2,
                    shipping: 0, // Free shipping over 10,000 FCFA
                    tax: (4500 + products[3].price * 2) * 0.1,
                    discount: 500,
                    total:
                        4500 +
                        products[3].price * 2 +
                        0 +
                        (4500 + products[3].price * 2) * 0.1 -
                        500,
                    currency: "FCFA",
                },
                status: "shipped",
                paymentStatus: "paid",
                paymentMethod: "mobile_money",
                paymentDetails: {
                    transactionId: "TXN002",
                    paymentGateway: "mobile_money",
                    paidAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
                },
                shipping: {
                    method: "express",
                    trackingNumber: "TRK002",
                    carrier: "Express Delivery",
                    estimatedDelivery: new Date(
                        Date.now() + 1 * 24 * 60 * 60 * 1000
                    ), // Tomorrow
                    shippedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // Yesterday
                },
                notes: {
                    customer: "Please deliver as soon as possible",
                    admin: "Customer requested express delivery",
                    internal: "Express shipping applied",
                },
                timeline: [
                    {
                        status: "pending",
                        timestamp: new Date(
                            Date.now() - 4 * 24 * 60 * 60 * 1000
                        ),
                        note: "Order placed",
                    },
                    {
                        status: "confirmed",
                        timestamp: new Date(
                            Date.now() - 3 * 24 * 60 * 60 * 1000
                        ),
                        note: "Order confirmed",
                    },
                    {
                        status: "processing",
                        timestamp: new Date(
                            Date.now() - 2 * 24 * 60 * 60 * 1000
                        ),
                        note: "Order being processed",
                    },
                    {
                        status: "shipped",
                        timestamp: new Date(
                            Date.now() - 1 * 24 * 60 * 60 * 1000
                        ),
                        note: "Order shipped via express delivery",
                    },
                ],
                isActive: true,
            },
            {
                customer: users[0].id,
                items: [
                    {
                        product: products[4].id,
                        quantity: 3,
                        size: "500ml",
                        price: products[4].price,
                        total: products[4].price * 3,
                    },
                ],
                shippingAddress: {
                    firstName: users[0].firstName,
                    lastName: users[0].lastName,
                    phone: users[0].phone,
                    email: users[0].email,
                    street: users[0].address.street,
                    city: users[0].address.city,
                    state: users[0].address.state,
                    zipCode: users[0].address.zipCode,
                    country: users[0].address.country,
                },
                billingAddress: {
                    firstName: users[0].firstName,
                    lastName: users[0].lastName,
                    phone: users[0].phone,
                    email: users[0].email,
                    street: users[0].address.street,
                    city: users[0].address.city,
                    state: users[0].address.state,
                    zipCode: users[0].address.zipCode,
                    country: users[0].address.country,
                },
                pricing: {
                    subtotal: products[4].price * 3,
                    shipping: 1000,
                    tax: products[4].price * 3 * 0.1,
                    discount: 0,
                    total:
                        products[4].price * 3 +
                        1000 +
                        products[4].price * 3 * 0.1,
                    currency: "FCFA",
                },
                status: "pending",
                paymentStatus: "pending",
                paymentMethod: "bank_transfer",
                notes: {
                    customer: "Will transfer payment within 24 hours",
                },
                timeline: [
                    {
                        status: "pending",
                        timestamp: new Date(
                            Date.now() - 1 * 24 * 60 * 60 * 1000
                        ),
                        note: "Order placed, awaiting payment",
                    },
                ],
                isActive: true,
            },
        ];

        const orders = await Order.bulkCreate(sampleOrders);
        console.log("✅ Sample orders created:", orders.length);

        // Update product stock based on orders
        for (const order of orders) {
            for (const item of order.items) {
                await Product.update(
                    { stock: sequelize.literal(`stock - ${item.quantity}`) },
                    { where: { id: item.product } }
                );
            }
        }

        console.log("✅ Product stock updated based on orders");
        return orders;
    } catch (error) {
        console.error("❌ Error creating sample orders:", error.message);
        return [];
    }
};

const seedDatabase = async () => {
    try {
        await connectDB();

        console.log("🌱 Starting database seeding...");

        // Create users first
        const users = await createSampleUsers();

        // Create products
        const products = await createSampleProducts();

        // Create orders
        const orders = await createSampleOrders();

        console.log("🎉 Database seeding completed successfully!");
        console.log(`📊 Summary:`);
        console.log(`   - Users: ${users.length}`);
        console.log(`   - Products: ${products.length}`);
        console.log(`   - Orders: ${orders.length}`);

        process.exit(0);
    } catch (error) {
        console.error("❌ Error seeding database:", error.message);
        process.exit(1);
    }
};

// Run seeding if this file is executed directly
if (require.main === module) {
    seedDatabase();
}

module.exports = { seedDatabase };
