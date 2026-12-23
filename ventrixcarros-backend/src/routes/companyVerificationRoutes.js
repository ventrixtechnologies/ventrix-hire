const express = require("express");
const rateLimit = require("express-rate-limit");
const paymentAuth = require("../middleware/paymentAuth");
const service = require("../services/companyVerificationService");

const router = express.Router();

const submitLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  message: { success: false, message: "Too many attempts. Please try again later." },
});

// Both the signup payment token and a normal login token work here.
router.get("/", paymentAuth, async (req, res, next) => {
  try {
    res.json({ success: true, verification: await service.getStatus(req.user.id) });
  } catch (error) {
    next(error);
  }
});

router.post("/", paymentAuth, submitLimiter, async (req, res, next) => {
  try {
    const verification = await service.submit(req.user.id, {
      stateCode: req.body?.stateCode,
      gstin: req.body?.gstin,
      udyamNumber: req.body?.udyamNumber,
      logoData: req.body?.logoData,
    });
    res.json({
      success: true,
      message: verification.verified
        ? "Your company is verified. You can choose your plan now."
        : "Thanks. We're reviewing your Udyam registration and will email you within 24 hours.",
      verification,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
