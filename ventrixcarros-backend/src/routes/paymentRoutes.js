const express = require("express");
const payuController = require("../controllers/payuController");
const paymentController = require("../controllers/paymentController"); // your existing controller (history only)
const authMiddleware = require("../middleware/paymentAuth");

const router = express.Router();

// Front end calls these (login token or onboarding payment token)
router.post("/payu/create-order", authMiddleware, payuController.createOrder);
router.get("/payu/status/:txnid", authMiddleware, payuController.getStatus);

// PayU sends the customer's browser here (surl and furl), so it must NOT use login auth.
// PayU posts form data, so this route needs the urlencoded parser.
router.post(
  "/payu/callback",
  express.urlencoded({ extended: false }),
  payuController.handleCallback,
);

// Unchanged
router.get("/history", authMiddleware, paymentController.getBillingHistory);

/* Old Razorpay routes, removed:
router.post("/create-order", authMiddleware, paymentController.createOrder);
router.post("/verify", authMiddleware, paymentController.verifyPayment);
router.post("/webhook", paymentController.handleRazorpayWebhook);
*/

module.exports = router;
