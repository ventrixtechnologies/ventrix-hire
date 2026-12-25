// The price a company pays for a plan: an admin's custom price for that company
// when one is set on its latest subscription to the plan, otherwise the plan price.
const Subscription = require("../models/Subscription");

async function priceForCompany(companyId, plan, options = {}) {
  const latest = await Subscription.findOne({
    where: { company_id: companyId, plan_id: plan.id },
    order: [["updated_at", "DESC"]],
    attributes: ["id", "custom_price"],
    transaction: options.transaction,
  });
  const custom = latest?.custom_price;
  if (custom !== null && custom !== undefined && Number.isFinite(Number(custom))) {
    return Number(custom);
  }
  return Number(plan.price);
}

// Adds the custom_price column to databases created before it existed.
async function ensureCustomPriceColumn(sequelize) {
  const queryInterface = sequelize.getQueryInterface();
  const columns = await queryInterface.describeTable("subscriptions");
  if (columns.custom_price) return false;
  const { DataTypes } = require("sequelize");
  await queryInterface.addColumn("subscriptions", "custom_price", {
    type: DataTypes.DECIMAL(10, 2),
    allowNull: true,
    defaultValue: null,
  });
  return true;
}

module.exports = { priceForCompany, ensureCustomPriceColumn };
