const planService = require("../services/planService");
const { getLaunchOffer } = require("../config/launchOffer");

async function listActivePlans(req, res, next) {
  try {
    const plans = await planService.listActivePlans();

    const launchOffer = getLaunchOffer();

    res.json({
      success: true,
      launchOffer,
      plans: launchOffer.active
        ? plans.map((plan) => ({
            ...(typeof plan.toJSON === "function" ? plan.toJSON() : plan),
            offer_price: launchOffer.price,
            offer_ends_at: launchOffer.endsAt,
          }))
        : plans,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { listActivePlans };