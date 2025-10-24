const { sequelize } = require("../config/database");

// Import all models to ensure they are registered with Sequelize
const User = require("./User");
const Product = require("./Product");
const Order = require("./Order");
const Contact = require("./Contact");

// Define associations
User.hasMany(Product, { foreignKey: "createdBy", as: "createdProducts" });
User.hasMany(Product, { foreignKey: "updatedBy", as: "updatedProducts" });
User.hasMany(Order, { foreignKey: "customer", as: "orders" });
User.hasMany(Contact, { foreignKey: "assignedTo", as: "assignedContacts" });
User.hasMany(Contact, { foreignKey: "readBy", as: "readContacts" });

Product.belongsTo(User, { foreignKey: "createdBy", as: "creator" });
Product.belongsTo(User, { foreignKey: "updatedBy", as: "updater" });

Order.belongsTo(User, { foreignKey: "customer", as: "customerInfo" });

Contact.belongsTo(User, { foreignKey: "assignedTo", as: "assignedUser" });
Contact.belongsTo(User, { foreignKey: "readBy", as: "readUser" });

module.exports = {
    sequelize,
    User,
    Product,
    Order,
    Contact,
};
