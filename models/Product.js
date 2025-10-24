const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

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
            validate: {
                notEmpty: {
                    msg: "Product name is required",
                },
                len: {
                    args: [1, 100],
                    msg: "Product name cannot exceed 100 characters",
                },
            },
        },
        description: {
            type: DataTypes.TEXT,
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Product description is required",
                },
                len: {
                    args: [1, 1000],
                    msg: "Description cannot exceed 1000 characters",
                },
            },
        },
        shortDescription: {
            type: DataTypes.STRING(200),
            allowNull: true,
            validate: {
                len: {
                    args: [0, 200],
                    msg: "Short description cannot exceed 200 characters",
                },
            },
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
            validate: {
                notEmpty: {
                    msg: "Product category is required",
                },
            },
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
            validate: {
                notEmpty: {
                    msg: "SKU is required",
                },
            },
        },
        price: {
            type: DataTypes.DECIMAL(10, 2),
            allowNull: false,
            validate: {
                min: {
                    args: [0],
                    msg: "Price cannot be negative",
                },
            },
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
            validate: {
                min: {
                    args: [0],
                    msg: "Stock cannot be negative",
                },
            },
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
            validate: {
                min: {
                    args: [0],
                    msg: "Sale price cannot be negative",
                },
            },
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
        indexes: [
            {
                fields: ["category", "isAvailable"],
            },
            {
                fields: ["price"],
            },
            {
                fields: ["isFeatured"],
            },
            {
                fields: ["isOnSale"],
            },
            {
                fields: ["createdAt"],
            },
        ],
        hooks: {
            beforeSave: async (product) => {
                if (product.images && product.images.length > 0) {
                    const primaryImages = product.images.filter(
                        (img) => img.isPrimary
                    );
                    if (primaryImages.length === 0) {
                        product.images[0].isPrimary = true;
                    } else if (primaryImages.length > 1) {
                        // Keep only the first primary image
                        product.images.forEach((img, index) => {
                            if (index > 0) img.isPrimary = false;
                        });
                    }
                }
            },
        },
    }
);

// Virtual getters
Object.defineProperty(Product.prototype, "primaryImage", {
    get: function () {
        const primaryImg = this.images?.find((img) => img.isPrimary);
        return primaryImg
            ? primaryImg.url
            : this.images?.[0]
            ? this.images[0].url
            : null;
    },
});

Object.defineProperty(Product.prototype, "discountPercentage", {
    get: function () {
        if (this.isOnSale && this.salePrice && this.price) {
            return Math.round(
                ((this.price - this.salePrice) / this.price) * 100
            );
        }
        return 0;
    },
});

Object.defineProperty(Product.prototype, "currentPrice", {
    get: function () {
        if (this.isOnSale && this.salePrice) {
            return this.salePrice;
        }
        return this.price;
    },
});

// Static methods
Product.searchProducts = async function (query, options = {}) {
    const {
        category,
        minPrice,
        maxPrice,
        isAvailable = true,
        isFeatured,
        sortBy = "createdAt",
        sortOrder = -1,
        limit = 20,
        skip = 0,
    } = options;

    const whereClause = {
        isAvailable: isAvailable !== undefined ? isAvailable : true,
    };

    if (category) whereClause.category = category;
    if (minPrice || maxPrice) {
        whereClause.price = {};
        if (minPrice) whereClause.price[sequelize.Op.gte] = minPrice;
        if (maxPrice) whereClause.price[sequelize.Op.lte] = maxPrice;
    }
    if (isFeatured !== undefined) whereClause.isFeatured = isFeatured;

    if (query) {
        whereClause[sequelize.Op.or] = [
            { name: { [sequelize.Op.like]: `%${query}%` } },
            { description: { [sequelize.Op.like]: `%${query}%` } },
            sequelize.literal(`JSON_EXTRACT(tags, '$') LIKE '%${query}%'`),
        ];
    }

    const products = await Product.findAll({
        where: whereClause,
        order: [[sortBy, sortOrder === 1 ? "ASC" : "DESC"]],
        limit,
        offset: skip,
    });

    return products;
};

module.exports = Product;
