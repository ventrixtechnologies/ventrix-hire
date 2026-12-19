const payuService = require("../services/payuPaymentService");

const FRONTEND_URL = (process.env.FRONTEND_URL || "").replace(/\/+$/, "");

// Adjust if your auth middleware stores the user id under a different name
function getUserId(req) {
  const user = req.user || {};
  return user.id ?? user.userId ?? user.user_id;
}

function sendError(res, error, fallbackStatus) {
  if (error.status) {
    return res.status(error.status).json({ message: error.message });
  }

  // Unexpected database errors should not leak details
  if (error.name && error.name.startsWith("Sequelize")) {
    console.error("PayU database error:", error);
    return res.status(500).json({ message: "Something went wrong. Please try again." });
  }

  return res.status(fallbackStatus).json({ message: error.message });
}

exports.createOrder = async (req, res) => {
  try {
    const planId = Number(req.body.planId);

    if (!Number.isInteger(planId) || planId <= 0) {
      return res.status(400).json({ message: "A valid plan is required." });
    }

    const payu = await payuService.createPayuOrder(
      getUserId(req),
      planId,
      req.body.customer || {}
    );

    res.json({ payu });
  } catch (error) {
    console.error("PayU create-order failed:", error);
    sendError(res, error, 400);
  }
};

exports.getStatus = async (req, res) => {
  try {
    const result = await payuService.getPayuPaymentStatus(
      getUserId(req),
      req.params.txnid
    );

    res.json(result);
  } catch (error) {
    console.error("PayU status check failed:", error);
    sendError(res, error, 400);
  }
};

// PayU sends the customer's browser here, so there is no login token on this route
exports.handleCallback = async (req, res) => {
  const body = req.body || {};

  try {
    await payuService.handlePayuCallback(body);
  } catch (error) {
    // Still send the customer back; the status check will retry the activation
    console.error("PayU callback failed:", error);
  }

  res.redirect(
    303,
    `${FRONTEND_URL}/payment?payu=return&txnid=${encodeURIComponent(body.txnid || "")}`
  );
};
