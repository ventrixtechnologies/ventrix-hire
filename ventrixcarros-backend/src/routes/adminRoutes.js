const express = require("express");
const adminServiceAuth = require("../middleware/adminServiceAuth");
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
router.get("/companies", adminController.getCompanies);
router.post("/companies", adminController.addCompany);
router.patch("/companies/:id", adminController.updateCompany);
router.get("/users", adminController.getUsers);
router.patch("/users/:id", adminController.updateUser);
router.get("/subscriptions", adminController.getSubscriptions);
router.patch("/subscriptions/:id", adminController.updateSubscription);
router.get("/payments", adminController.getPayments);
router.get("/plans", adminController.getPlans);
router.get("/notifications", adminController.getNotifications);
router.post("/plans", adminController.addPlan);
router.get("/support", adminSupportController.getTickets);
router.get("/support/queries", supportController.getQueries);
router.patch("/support/queries/:id", supportController.updateQuery);
router.post("/support", adminSupportController.createTicket);
router.patch("/support/:id", adminSupportController.updateTicket);
router.get("/settings", adminController.getSettings);
router.put("/settings", adminController.updateSettings);

module.exports = router;