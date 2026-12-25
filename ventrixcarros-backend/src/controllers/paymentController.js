const billingService = require("../services/billingService");
const paymentService = require("../services/paymentService");

// Which checkout the payment page should show.
// PAYMENT_PROVIDER=razorpay or payu picks one; when it is not set, Razorpay is used
// if its keys are configured, otherwise PayU.
function getActiveProvider() {
  const configured = String(process.env.PAYMENT_PROVIDER || "").trim().toLowerCase();
  if (configured === "razorpay" || configured === "payu") return configured;

  return process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET
    ? "razorpay"
    : "payu";
}

function sendPaymentError(res, error, fallbackStatus, label) {
  // Errors raised by the Razorpay SDK carry statusCode and an error object
  if (error && error.statusCode && error.error) {
    console.error(`${label} Razorpay API error:`, error.statusCode, error.error);
    return res.status(500).json({
      success: false,
      message: "The payment gateway could not process the request. Please try again.",
    });
  }

  if (error && error.name && error.name.startsWith("Sequelize")) {
    console.error(`${label} database error:`, error);
    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again.",
    });
  }

  console.error(`${label}:`, error && error.message);

  return res.status((error && error.status) || fallbackStatus).json({
    success: false,
    message: (error && error.message) || "The payment request could not be completed.",
  });
}

function getConfig(req, res) {
  const provider = getActiveProvider();

  return res.json({
    success: true,
    provider,
    // The key id is public; the secret never leaves the backend
    razorpayKeyId: provider === "razorpay" ? process.env.RAZORPAY_KEY_ID || null : null,
  });
}

async function createRazorpayOrder(req, res) {
  try {
    const planId = Number(req.body && req.body.planId);

    if (!Number.isInteger(planId) || planId <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid plan is required.",
      });
    }

    const order = await paymentService.createSubscriptionOrder(req.user.id, planId);

    return res.json({
      success: true,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency,
      key_id: order.keyId,
      plan_name: order.planName,
    });
  } catch (error) {
    return sendPaymentError(res, error, 400, "Razorpay create-order failed");
  }
}

async function activateLaunchOffer(req, res) {
  try {
    const planId = Number(req.body && req.body.planId);
    if (!Number.isInteger(planId) || planId <= 0) {
      return res.status(400).json({ success: false, message: "A valid plan is required." });
    }
    const result = await paymentService.activateLaunchOffer(req.user.id, planId);
    return res.json({
      success: true,
      message: `Launch offer applied. Your ${result.planName} plan is active for free.`,
      subscription: result,
    });
  } catch (error) {
    if (error.status) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    return sendPaymentError(res, error, 400, "Launch offer activation failed");
  }
}

async function verifyRazorpayPayment(req, res) {
  const body = req.body || {};
  const required = ["razorpay_order_id", "razorpay_payment_id", "razorpay_signature"];
  const missing = required.filter(
    (field) => typeof body[field] !== "string" || !body[field].trim(),
  );

  if (missing.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Payment verification details are incomplete.",
      missing,
    });
  }

  try {
    // Checks the HMAC-SHA256 signature, then confirms the captured amount with Razorpay
    // before the subscription is activated. A mismatch throws and nothing is marked paid.
    const result = await paymentService.verifySubscriptionPayment(req.user.id, {
      razorpay_order_id: body.razorpay_order_id.trim(),
      razorpay_payment_id: body.razorpay_payment_id.trim(),
      razorpay_signature: body.razorpay_signature.trim(),
    });

    return res.json({
      success: true,
      message: "Payment confirmed. Your subscription is active.",
      subscription: result,
    });
  } catch (error) {
    return sendPaymentError(res, error, 400, "Razorpay verification failed");
  }
}

async function handleRazorpayWebhook(req, res) {
  try {
    const result = await paymentService.handleRazorpayWebhook(
      req.rawBody,
      req.headers["x-razorpay-signature"],
    );

    return res.json({ success: true, ...result });
  } catch (error) {
    return sendPaymentError(res, error, 400, "Razorpay webhook failed");
  }
}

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
  getActiveProvider,
  getConfig,
  createRazorpayOrder,
  activateLaunchOffer,
  verifyRazorpayPayment,
  handleRazorpayWebhook,
  getBillingHistory,
};
