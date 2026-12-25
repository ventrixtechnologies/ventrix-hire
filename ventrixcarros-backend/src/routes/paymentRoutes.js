const express = require("express");
const payuController = require("../controllers/payuController");
const paymentController = require("../controllers/paymentController"); // your existing controller (history only)
const authMiddleware = require("../middleware/paymentAuth");
const requireVerifiedCompany = require("../middleware/requireVerifiedCompany");

const router = express.Router();

// Front end calls these (login token or onboarding payment token)
router.post("/payu/create-order", authMiddleware, requireVerifiedCompany, payuController.createOrder);
router.get("/payu/status/:txnid", authMiddleware, payuController.getStatus);

// PayU sends the customer's browser here (surl and furl), so it must NOT use login auth.
// PayU posts form data, so this route needs the urlencoded parser.
router.post(
  "/payu/callback",
  express.urlencoded({ extended: false }),
  payuController.handleCallback,
);

// Tells the payment page which checkout to show (no secrets)
router.get("/config", paymentController.getConfig);

// Razorpay Standard Checkout
router.post("/razorpay/create-order", authMiddleware, requireVerifiedCompany, paymentController.createRazorpayOrder);
// Special launch offer: activate a plan at Rs 0 (no checkout)
router.post("/launch-offer/activate", authMiddleware, requireVerifiedCompany, paymentController.activateLaunchOffer);
router.post("/razorpay/verify", authMiddleware, paymentController.verifyRazorpayPayment);

// Razorpay calls this server to server. It is checked with RAZORPAY_WEBHOOK_SECRET,
// and app.js keeps the raw body for any path that starts with /api/payments/webhook.
router.post("/webhook", paymentController.handleRazorpayWebhook);

router.get("/history", authMiddleware, paymentController.getBillingHistory);

module.exports = router;
