const subscriptionService = require("../services/subscriptionService");

async function getCurrentSubscription(req, res, next) {
  try {
    const subscription = await subscriptionService.getCurrentSubscription(req.user.id);

    res.json({
      success: true,
      subscription,
    });
  } catch (error) {
    next(error);
  }
}

async function cancelCurrentSubscription(req, res, next) {
  try {
    const subscription = await subscriptionService.cancelCurrentSubscription(req.user.id);

    res.json({
      success: true,
      message: "Your subscription has been cancelled.",
      subscription: {
        id: subscription.id,
        status: subscription.status,
        ends_at: subscription.ends_at,
      },
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  }
}

module.exports = { getCurrentSubscription, cancelCurrentSubscription };