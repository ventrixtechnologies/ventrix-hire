const payuService = require("../services/payuPaymentService");
const billingService = require("../services/billingService");

const FRONTEND_URL = (process.env.FRONTEND_URL || "").replace(/\/+$/, "");

// Get authenticated user ID
function getUserId(req) {
  const user = req.user || {};
  return user.id ?? user.userId ?? user.user_id;
}

// Handle errors
function sendError(res, error, fallbackStatus = 500) {
  if (error.status && error.status >= 400 && error.status < 600) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
    });
  }

  if (error.name && error.name.startsWith("Sequelize")) {
    console.error("Payment database error:", error);

    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again.",
    });
  }

  console.error("Payment controller error:", error);

  return res.status(fallbackStatus).json({
    success: false,
    message: "Payment request failed. Please try again.",
  });
}

/* =========================================
   GET BILLING HISTORY
========================================= */

async function getBillingHistory(req, res) {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const result = await billingService.getBillingHistory(userId);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Billing history error:", error);
    return sendError(res, error);
  }
}

/* =========================================
   CREATE PAYU PAYMENT ORDER
========================================= */

async function createOrder(req, res) {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const planId = Number(req.body?.planId);

    if (!Number.isInteger(planId) || planId <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid plan is required.",
      });
    }

    const customer = req.body?.customer || {};

    if (typeof customer !== "object" || Array.isArray(customer)) {
      return res.status(400).json({
        success: false,
        message: "Invalid customer details.",
      });
    }

    const payu = await payuService.createPayuOrder(userId, planId, customer);

    return res.status(200).json({
      success: true,
      payu,
    });
  } catch (error) {
    console.error("PayU create-order failed:", error);
    return sendError(res, error, 400);
  }
}

/* =========================================
   CHECK PAYU PAYMENT STATUS
========================================= */

async function getStatus(req, res) {
  try {
    const userId = getUserId(req);

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "Authentication required.",
      });
    }

    const txnid = String(req.params.txnid || "").trim();

    if (!txnid || txnid.length > 255) {
      return res.status(400).json({
        success: false,
        message: "Invalid transaction ID.",
      });
    }

    const result = await payuService.getPayuPaymentStatus(userId, txnid);

    return res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("PayU status check failed:", error);
    return sendError(res, error, 400);
  }
}

/* =========================================
   PAYU CALLBACK
========================================= */

// Public route: PayU redirects the customer's browser here.
// The service must validate the response hash and transaction details.
async function handleCallback(req, res) {
  const body = req.body || {};

  try {
    await payuService.handlePayuCallback(body);
  } catch (error) {
    console.error("PayU callback failed:", error);
  }

  const txnid = String(body.txnid || "").trim();

  if (!FRONTEND_URL) {
    console.error("FRONTEND_URL is not configured.");

    return res
      .status(500)
      .send(
        "Payment callback received, but frontend redirect is not configured.",
      );
  }

  const redirectUrl = new URL("/payment", FRONTEND_URL);

  redirectUrl.searchParams.set("payu", "return");

  if (txnid) {
    redirectUrl.searchParams.set("txnid", txnid);
  }

  return res.redirect(303, redirectUrl.toString());
}

/* =========================================
   EXPORT CONTROLLER
========================================= */

module.exports = {
  getBillingHistory,
  createOrder,
  getStatus,
  handleCallback,
};
