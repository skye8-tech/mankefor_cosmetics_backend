const { DataTypes } = require("sequelize");
const { sequelize } = require("../config/database");

const Contact = sequelize.define(
    "Contact",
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
                    msg: "Name is required",
                },
            },
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                isEmail: {
                    msg: "Please provide a valid email",
                },
            },
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: true,
        },
        subject: {
            type: DataTypes.STRING(200),
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Subject is required",
                },
            },
        },
        message: {
            type: DataTypes.TEXT,
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Message is required",
                },
            },
        },
        category: {
            type: DataTypes.ENUM(
                "general",
                "product_inquiry",
                "complaint",
                "support",
                "partnership"
            ),
            defaultValue: "general",
        },
        priority: {
            type: DataTypes.ENUM("low", "medium", "high", "urgent"),
            defaultValue: "medium",
        },
        status: {
            type: DataTypes.ENUM("new", "in_progress", "resolved", "closed"),
            defaultValue: "new",
        },
        isRead: {
            type: DataTypes.BOOLEAN,
            defaultValue: false,
        },
        assignedTo: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: "users",
                key: "id",
            },
        },
        readBy: {
            type: DataTypes.INTEGER,
            allowNull: true,
            references: {
                model: "users",
                key: "id",
            },
        },
        readAt: {
            type: DataTypes.DATE,
            allowNull: true,
        },
        response: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: {},
        },
        notes: {
            type: DataTypes.JSON,
            allowNull: true,
            defaultValue: [],
        },
        ipAddress: {
            type: DataTypes.STRING(45),
            allowNull: true,
        },
        userAgent: {
            type: DataTypes.TEXT,
            allowNull: true,
        },
    },
    {
        tableName: "contacts",
        indexes: [
            {
                fields: ["status"],
            },
            {
                fields: ["priority"],
            },
            {
                fields: ["category"],
            },
            {
                fields: ["isRead"],
            },
            {
                fields: ["createdAt"],
            },
        ],
    }
);

// Instance methods
Contact.prototype.markAsRead = async function (userId) {
    this.isRead = true;
    this.readBy = userId;
    this.readAt = new Date();
    return this.save();
};

Contact.prototype.assignTo = async function (userId) {
    this.assignedTo = userId;
    return this.save();
};

Contact.prototype.addNote = async function (note, userId) {
    const notes = this.notes || [];
    notes.push({
        note,
        createdBy: userId,
        createdAt: new Date(),
    });
    this.notes = notes;
    return this.save();
};

// Static methods
Contact.getContactStats = async function (startDate, endDate) {
    const whereClause = {};

    if (startDate || endDate) {
        whereClause.createdAt = {};
        if (startDate)
            whereClause.createdAt[sequelize.Op.gte] = new Date(startDate);
        if (endDate)
            whereClause.createdAt[sequelize.Op.lte] = new Date(endDate);
    }

    const stats = await Contact.findAll({
        where: whereClause,
        attributes: [
            [sequelize.fn("COUNT", sequelize.col("id")), "totalContacts"],
            [
                sequelize.fn(
                    "SUM",
                    sequelize.literal(
                        "CASE WHEN status = 'new' THEN 1 ELSE 0 END"
                    )
                ),
                "newContacts",
            ],
            [
                sequelize.fn(
                    "SUM",
                    sequelize.literal(
                        "CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END"
                    )
                ),
                "inProgressContacts",
            ],
            [
                sequelize.fn(
                    "SUM",
                    sequelize.literal(
                        "CASE WHEN status = 'resolved' THEN 1 ELSE 0 END"
                    )
                ),
                "resolvedContacts",
            ],
            [
                sequelize.fn(
                    "SUM",
                    sequelize.literal(
                        "CASE WHEN status = 'closed' THEN 1 ELSE 0 END"
                    )
                ),
                "closedContacts",
            ],
            [
                sequelize.fn(
                    "SUM",
                    sequelize.literal("CASE WHEN isRead = 0 THEN 1 ELSE 0 END")
                ),
                "unreadContacts",
            ],
        ],
        raw: true,
    });

    return stats;
};

module.exports = Contact;
