// Adds plans.offer_price and plans.offer_ends_at to databases created before they existed.
// The first time, every plan gets the launch offer (Rs 0 until 1 Jan 2027) that used to be fixed in code.
const { DataTypes } = require("sequelize");
const { defaultOfferEndsAt, offersEnabled } = require("../config/launchOffer");

async function ensurePlanOfferColumns(sequelize) {
  const queryInterface = sequelize.getQueryInterface();
  const columns = await queryInterface.describeTable("plans");
  if (columns.offer_price && columns.offer_ends_at) return false;

  if (!columns.offer_price) {
    await queryInterface.addColumn("plans", "offer_price", {
      type: DataTypes.DECIMAL(10, 2),
      allowNull: true,
      defaultValue: null,
    });
  }
  if (!columns.offer_ends_at) {
    await queryInterface.addColumn("plans", "offer_ends_at", {
      type: DataTypes.DATE,
      allowNull: true,
      defaultValue: null,
    });
  }

  const endsAt = defaultOfferEndsAt();
  if (offersEnabled() && endsAt && endsAt > new Date()) {
    await sequelize.query(
      "UPDATE plans SET offer_price = 0, offer_ends_at = :endsAt WHERE offer_price IS NULL",
      { replacements: { endsAt } }
    );
  }
  return true;
}

module.exports = { ensurePlanOfferColumns };
