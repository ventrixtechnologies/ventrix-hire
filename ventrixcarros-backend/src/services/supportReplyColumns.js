// Adds support_queries.admin_reply and replied_at to databases created before they existed.
const { DataTypes } = require("sequelize");

async function ensureSupportReplyColumns(sequelize) {
  const queryInterface = sequelize.getQueryInterface();
  const columns = await queryInterface.describeTable("support_queries");
  let added = false;
  if (!columns.admin_reply) {
    await queryInterface.addColumn("support_queries", "admin_reply", { type: DataTypes.TEXT, allowNull: true });
    added = true;
  }
  if (!columns.replied_at) {
    await queryInterface.addColumn("support_queries", "replied_at", { type: DataTypes.DATE, allowNull: true });
    added = true;
  }
  return added;
}

module.exports = { ensureSupportReplyColumns };
