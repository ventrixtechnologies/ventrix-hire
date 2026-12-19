// Endpoints used by the VentrixCarros job portal backend (server to server).
// Every route requires the shared X-Portal-Key header.
const express = require("express");
const multer = require("multer");
const rateLimit = require("express-rate-limit");
const portalIntegrationAuth = require("../middleware/portalIntegrationAuth");
const resumeService = require("../services/resumeService");
const portalIntegrationService = require("../services/portalIntegrationService");

const router = express.Router();

router.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 600,
    standardHeaders: "draft-8",
    legacyHeaders: false,
  })
);
router.use(portalIntegrationAuth);

const resumeUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (req, file, callback) => {
    if (!resumeService.isAllowedResumeMetadata(file.originalname, file.mimetype)) {
      const error = new Error("Resume must be PDF, DOC, DOCX, or TXT.");
      error.status = 400;
      return callback(error);
    }
    callback(null, true);
  },
});

function uploadResume(req, res, next) {
  resumeUpload.single("resume")(req, res, (error) => {
    if (error) {
      if (error.code === "LIMIT_FILE_SIZE") error.status = 413;
      else if (!error.status) error.status = 400;
      return next(error);
    }
    next();
  });
}

// GET /api/integrations/portal/jobs
router.get("/jobs", async (req, res, next) => {
  try {
    const jobs = await portalIntegrationService.listJobsForPortal();
    res.json({ success: true, jobs });
  } catch (error) {
    next(error);
  }
});

// POST /api/integrations/portal/applications (multipart, optional "resume" file)
router.post("/applications", uploadResume, async (req, res, next) => {
  try {
    const { application, duplicate } =
      await portalIntegrationService.submitPortalApplication(req.body, req.file);

    res.status(duplicate ? 200 : 201).json({
      success: true,
      duplicate,
      application: {
        id: application.id,
        jobId: application.job_id,
        status: application.status,
      },
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/integrations/portal/applications/status?ids=1,2,3
router.get("/applications/status", async (req, res, next) => {
  try {
    const ids = String(req.query.ids || "")
      .split(",")
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value) && value > 0)
      .slice(0, 200);

    const applications = await portalIntegrationService.getApplicationStatuses(ids);
    res.json({ success: true, applications });
  } catch (error) {
    next(error);
  }
});

// POST /api/integrations/portal/applications/:id/withdraw  { email }
router.post("/applications/:id/withdraw", async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ success: false, message: "Invalid application ID." });
    }

    const application = await portalIntegrationService.withdrawPortalApplication(
      id,
      req.body?.email
    );
    res.json({
      success: true,
      application: { id: application.id, status: application.status },
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;
