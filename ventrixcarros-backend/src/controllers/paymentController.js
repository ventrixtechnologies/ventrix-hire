const billingService = require("../services/billingService");

async function getBillingHistory(req, res) {
  try {
    const result = await billingService.getBillingHistory(req.user.id);

    return res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Billing history error:", error.message);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || "Could not load billing history.",
    });
  }
}

module.exports = {
  getBillingHistory,
};
