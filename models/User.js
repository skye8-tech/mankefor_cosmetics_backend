const { DataTypes } = require("sequelize");
const bcrypt = require("bcryptjs");
const { sequelize } = require("../config/database");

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
            validate: {
                notEmpty: {
                    msg: "First name is required",
                },
                len: {
                    args: [1, 50],
                    msg: "First name cannot exceed 50 characters",
                },
            },
        },
        lastName: {
            type: DataTypes.STRING(50),
            allowNull: false,
            validate: {
                notEmpty: {
                    msg: "Last name is required",
                },
                len: {
                    args: [1, 50],
                    msg: "Last name cannot exceed 50 characters",
                },
            },
        },
        email: {
            type: DataTypes.STRING(255),
            allowNull: false,
            unique: true,
            validate: {
                isEmail: {
                    msg: "Please enter a valid email",
                },
            },
        },
        phone: {
            type: DataTypes.STRING(20),
            allowNull: false,
            validate: {
                is: {
                    args: /^\+?[1-9]\d{1,14}$/,
                    msg: "Please enter a valid phone number",
                },
            },
        },
        password: {
            type: DataTypes.STRING(255),
            allowNull: false,
            validate: {
                len: {
                    args: [6, 255],
                    msg: "Password must be at least 6 characters",
                },
            },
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
        indexes: [
            {
                unique: true,
                fields: ["email"],
            },
            {
                fields: ["phone"],
            },
            {
                fields: ["role"],
            },
        ],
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

// Instance methods
User.prototype.comparePassword = async function (candidatePassword) {
    if (!this.password) return false;
    return await bcrypt.compare(candidatePassword, this.password);
};

User.prototype.incLoginAttempts = async function () {
    // If we have a previous lock that has expired, restart at 1
    if (this.lockUntil && this.lockUntil < Date.now()) {
        return this.update({
            lockUntil: null,
            loginAttempts: 1,
        });
    }

    const updates = { loginAttempts: this.loginAttempts + 1 };

    // Lock account after 5 failed attempts for 2 hours
    if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
        updates.lockUntil = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2 hours
    }

    return this.update(updates);
};

User.prototype.resetLoginAttempts = async function () {
    return this.update({
        loginAttempts: 0,
        lockUntil: null,
    });
};

// Virtual fields
User.prototype.toJSON = function () {
    const values = { ...this.get() };
    delete values.password;
    delete values.emailVerificationToken;
    delete values.emailVerificationExpires;
    delete values.passwordResetToken;
    delete values.passwordResetExpires;
    delete values.loginAttempts;
    delete values.lockUntil;
    return values;
};

// Virtual getters
Object.defineProperty(User.prototype, "fullName", {
    get: function () {
        return `${this.firstName} ${this.lastName}`;
    },
});

Object.defineProperty(User.prototype, "isLocked", {
    get: function () {
        return !!(this.lockUntil && this.lockUntil > Date.now());
    },
});

module.exports = User;
