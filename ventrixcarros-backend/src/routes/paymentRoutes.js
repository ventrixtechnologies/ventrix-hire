const express = require("express");

const payuController = require("../controllers/payuController");
const paymentController = require("../controllers/paymentController");
const authMiddleware = require("../middleware/paymentAuth");

const router = express.Router();

/* =========================================
   PAYU PAYMENT ROUTES
========================================= */

// 1. Create PayU payment order
// Requires authentication
router.post("/payu/create-order", authMiddleware, payuController.createOrder);

// 2. Check payment status
// Requires authentication
router.get("/payu/status/:txnid", authMiddleware, payuController.getStatus);

// 3. PayU success/failure callback
// Public route because PayU does not send your login token.
// PayU sends application/x-www-form-urlencoded data.
router.post(
  "/payu/callback",
  express.urlencoded({ extended: false }),
  payuController.handleCallback,
);

/* =========================================
   BILLING HISTORY ROUTE
========================================= */

// Requires authentication
router.get("/history", authMiddleware, paymentController.getBillingHistory);

/* =========================================
   EXPORT ROUTER
========================================= */

module.exports = router;
