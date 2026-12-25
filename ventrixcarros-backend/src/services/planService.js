const Plan = require("../models/Plan");

async function listActivePlans() {
  return Plan.findAll({
    where: { is_active: true },
    attributes: [
      "id",
      "name",
      "slug",
      "description",
      "price",
      "currency",
      "billing_cycle",
      "offer_price",
      "offer_ends_at",
      "max_users",
      "max_active_jobs",
      "features",
    ],
    order: [["price", "ASC"]],
  });
}

module.exports = { listActivePlans };