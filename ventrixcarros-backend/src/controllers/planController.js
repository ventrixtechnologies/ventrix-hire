const planService = require("../services/planService");
const { getPlanOffer } = require("../config/launchOffer");

async function listActivePlans(req, res, next) {
  try {
    const plans = await planService.listActivePlans();
    const now = new Date();

    const items = plans.map((plan) => {
      const data = typeof plan.toJSON === "function" ? plan.toJSON() : { ...plan };
      const offer = getPlanOffer(data, now);
      // Only show an offer while it is running.
      data.offer_price = offer.active ? offer.price : null;
      data.offer_ends_at = offer.active ? offer.endsAt : null;
      return data;
    });

    const running = items.filter((plan) => plan.offer_ends_at);
    res.json({
      success: true,
      launchOffer: {
        active: running.length > 0,
        price: running.length ? Math.min(...running.map((plan) => Number(plan.offer_price))) : null,
        endsAt: running.length ? running[0].offer_ends_at : null,
      },
      plans: items,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { listActivePlans };
