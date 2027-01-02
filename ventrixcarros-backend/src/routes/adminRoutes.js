const express = require("express");
const adminServiceAuth = require("../middleware/adminServiceAuth");
const companyVerificationService = require("../services/companyVerificationService");
const adminController = require("../controllers/adminController");
const adminSupportController = require("../controllers/adminSupportController");
const supportController = require("../controllers/supportController");
const recruiterActivityController = require("../controllers/recruiterActivityController");
const trafficController = require("../controllers/trafficController");
const ActivityLog = require("../models/ActivityLog");
const User = require("../models/User");


function logAdminMutations(req, res, next) {
  const writeMethods = ["POST", "PUT", "PATCH", "DELETE"];

  if (!writeMethods.includes(req.method)) {
    return next();
  }

  res.on("finish", async () => {
    try {
      const admin = req.user.serviceActor
        ? null
        : await User.findByPk(req.user.id, { attributes: ["name"] });

      await ActivityLog.create({
        admin_id: req.user.id || null,
        admin_name: req.user.serviceActor
          ? `Admin panel: ${req.user.serviceActor}`
          : admin?.name || "Admin",
        action: `${req.method} ${req.baseUrl}${req.route?.path || req.path}`,
        target: Object.values(req.params || {}).join(", ") || "Platform",
        ip_address: req.ip || null,
        status: res.statusCode < 400 ? "success" : "failed",
      });
    } catch (error) {
      console.error("Could not save admin activity log:", error.message);
    }
  });

  next();
}
const router = express.Router();


router.use(adminServiceAuth, logAdminMutations);
router.get(
  "/active-recruiters",
  recruiterActivityController.getActiveRecruiters
);
router.get(
  "/traffic-stats",
  trafficController.getLiveTraffic
);

router.get("/dashboard", adminController.getDashboard);
router.get("/logs", adminController.getLogs);
// Company verification (GSTIN / Udyam) before payment
// Remind companies that haven't verified (preview, then send)
router.get("/company-verifications/reminders", async (req, res, next) => {
  try {
    res.json({ success: true, ...(await companyVerificationService.previewReminders()) });
  } catch (error) {
    next(error);
  }
});

router.post("/company-verifications/reminders", async (req, res, next) => {
  try {
    const result = await companyVerificationService.sendReminders();
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
});

router.get("/company-verifications", async (req, res, next) => {
  try {
    const verifications = await companyVerificationService.listForAdmin({ status: req.query.status });
    res.json({ success: true, verifications });
  } catch (error) {
    next(error);
  }
});
router.patch("/company-verifications/:companyId", async (req, res, next) => {
  try {
    const companyId = Number(req.params.companyId);
    if (!Number.isInteger(companyId) || companyId < 1) {
      return res.status(400).json({ success: false, message: "Invalid company." });
    }
    const result = await companyVerificationService.review(
      companyId,
      { status: req.body?.status, note: req.body?.note },
      req.user?.serviceActor || "Admin"
    );
    res.json({ success: true, verification: result });
  } catch (error) {
    next(error);
  }
});
router.get("/companies", adminController.getCompanies);
router.post("/companies", adminController.addCompany);
router.patch("/companies/:id", adminController.updateCompany);
router.get("/users", adminController.getUsers);
router.patch("/users/:id", adminController.updateUser);
router.delete("/users/:id", adminController.deleteUser);
router.get("/subscriptions", adminController.getSubscriptions);
router.patch("/subscriptions/:id", adminController.updateSubscription);
router.get("/payments", adminController.getPayments);
router.get("/plans", adminController.getPlans);
router.get("/notifications", adminController.getNotifications);
router.post("/plans", adminController.addPlan);
router.patch("/plans/:id", adminController.updatePlan);
router.get("/support", adminSupportController.getTickets);
router.get("/support/queries", supportController.getQueries);
router.patch("/support/queries/:id", supportController.updateQuery);
router.post("/support/queries/:id/reply", supportController.replyToQuery);
router.get("/jobs", adminController.getJobs);
router.delete("/jobs/:id", adminController.deleteJob);
router.post("/support", adminSupportController.createTicket);
router.patch("/support/:id", adminSupportController.updateTicket);
router.get("/settings", adminController.getSettings);
router.put("/settings", adminController.updateSettings);

module.exports = router;