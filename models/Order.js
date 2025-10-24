const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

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
        indexes: [
            {
                fields: ["customer", "createdAt"],
            },
            {
                fields: ["status", "createdAt"],
            },
            {
                fields: ["paymentStatus"],
            },
            {
                fields: ["createdAt"],
            },
        ],
        hooks: {
            beforeCreate: async (order) => {
                if (!order.orderNumber) {
                    const count = await Order.count();
                    order.orderNumber = `MF${String(count + 1).padStart(
                        6,
                        "0"
                    )}`;
                }
            },
            beforeUpdate: async (order) => {
                if (order.changed("status")) {
                    const timeline = order.timeline || [];
                    timeline.push({
                        status: order.status,
                        timestamp: new Date(),
                        note: `Status changed to ${order.status}`,
                    });
                    order.timeline = timeline;
                }
            },
        },
    }
);

// Virtual getters
Object.defineProperty(Order.prototype, "customerName", {
    get: function () {
        return `${this.shippingAddress.firstName} ${this.shippingAddress.lastName}`;
    },
});

Object.defineProperty(Order.prototype, "statusDisplay", {
    get: function () {
        const statusMap = {
            pending: "Pending",
            confirmed: "Confirmed",
            processing: "Processing",
            shipped: "Shipped",
            delivered: "Delivered",
            cancelled: "Cancelled",
            refunded: "Refunded",
        };
        return statusMap[this.status] || this.status;
    },
});

// Instance methods
Order.prototype.getTotalItems = function () {
    return this.items.reduce((total, item) => total + item.quantity, 0);
};

Order.prototype.updateStatus = async function (newStatus, note, updatedBy) {
    this.status = newStatus;
    const timeline = this.timeline || [];
    timeline.push({
        status: newStatus,
        timestamp: new Date(),
        note: note || `Status updated to ${newStatus}`,
        updatedBy,
    });
    this.timeline = timeline;
    return this.save();
};

// Static methods
Order.getOrderStats = async function (startDate, endDate) {
    const whereClause = {};

    if (startDate || endDate) {
        whereClause.createdAt = {};
        if (startDate)
            whereClause.createdAt[sequelize.Op.gte] = new Date(startDate);
        if (endDate)
            whereClause.createdAt[sequelize.Op.lte] = new Date(endDate);
    }

    const stats = await Order.findAll({
        where: whereClause,
        attributes: [
            [sequelize.fn("COUNT", sequelize.col("id")), "totalOrders"],
            [
                sequelize.fn(
                    "SUM",
                    sequelize.literal("JSON_EXTRACT(pricing, '$.total')")
                ),
                "totalRevenue",
            ],
            [
                sequelize.fn(
                    "AVG",
                    sequelize.literal("JSON_EXTRACT(pricing, '$.total')")
                ),
                "averageOrderValue",
            ],
            [
                sequelize.fn(
                    "SUM",
                    sequelize.literal(
                        "CASE WHEN status = 'pending' THEN 1 ELSE 0 END"
                    )
                ),
                "pendingOrders",
            ],
            [
                sequelize.fn(
                    "SUM",
                    sequelize.literal(
                        "CASE WHEN status = 'delivered' THEN 1 ELSE 0 END"
                    )
                ),
                "completedOrders",
            ],
        ],
        raw: true,
    });

    return stats;
};

module.exports = Order;
