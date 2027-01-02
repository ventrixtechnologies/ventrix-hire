// "All candidates": job seekers from the VentrixCareerOS job portal who chose to
// let companies find their profile. Hire asks the portal server to server, with
// the same shared key the portal uses to call Hire (PORTAL_INTEGRATION_KEY).
const express = require("express");
const rateLimit = require("express-rate-limit");
const authenticateToken = require("../middleware/auth");
const allowRoles = require("../middleware/roles");
const requireActiveSubscription = require("../middleware/requireActiveSubscription");

const router = express.Router();

const TIMEOUT_MS = 60000; // a sleeping free Render instance can take ~50 s to wake

function portalConfig() {
  const base = String(
    process.env.JOB_PORTAL_API_URL || "https://ventrixcarros-backend.onrender.com/api/v1"
  ).replace(/\/+$/, "");
  const key = String(process.env.PORTAL_INTEGRATION_KEY || "");
  return { base, key, ready: key.length >= 32 };
}

async function portal(path) {
  const { base, key, ready } = portalConfig();
  if (!ready) {
    const error = new Error("The job portal connection is not set up yet.");
    error.status = 503;
    throw error;
  }
  let response;
  try {
    response = await fetch(`${base}/integrations/hire${path}`, {
      headers: { "X-Portal-Key": key, Accept: "*/*" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    const error = new Error("The job portal did not respond. Please try again in a minute.");
    error.status = 502;
    throw error;
  }
  return response;
}

async function portalJson(path) {
  const response = await portal(path);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || "Could not load candidates from the job portal.");
    error.status = response.status === 404 ? 404 : 502;
    throw error;
  }
  return data;
}

const validId = (id) => /^[a-z0-9]{10,40}$/i.test(String(id || ""));

router.use(
  authenticateToken,
  allowRoles("recruiter", "company_admin", "admin"),
  requireActiveSubscription,
  rateLimit({ windowMs: 60 * 1000, limit: 120, standardHeaders: "draft-8", legacyHeaders: false })
);

// GET /api/talent?search=&skill=&location=&page=&limit=
router.get("/", async (req, res, next) => {
  try {
    const params = new URLSearchParams();
    for (const key of ["search", "skill", "location", "page", "limit"]) {
      const value = String(req.query[key] || "").trim().slice(0, 100);
      if (value) params.set(key, value);
    }
    const data = await portalJson(`/talent?${params}`);
    res.json({
      success: true,
      candidates: data.items || [],
      total: data.total || 0,
      page: data.page || 1,
      limit: data.limit || 24,
    });
  } catch (error) {
    next(error);
  }
});

// GET /api/talent/:id
router.get("/:id", async (req, res, next) => {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid candidate." });
    const data = await portalJson(`/talent/${req.params.id}`);
    res.json({ success: true, candidate: data.candidate });
  } catch (error) {
    next(error);
  }
});

async function pipeFile(req, res, next, kind) {
  try {
    if (!validId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid candidate." });
    const response = await portal(`/talent/${req.params.id}/${kind}`);
    if (!response.ok) {
      return res.status(response.status === 404 ? 404 : 502).json({
        success: false,
        message: kind === "resume" ? "No resume found." : "No photo found.",
      });
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    res.setHeader("Content-Type", response.headers.get("content-type") || "application/octet-stream");
    const disposition = response.headers.get("content-disposition");
    if (disposition) res.setHeader("Content-Disposition", disposition);
    res.setHeader("Cache-Control", kind === "resume" ? "no-store" : "private, max-age=3600");
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.send(buffer);
  } catch (error) {
    next(error);
  }
}

// GET /api/talent/:id/resume and /api/talent/:id/photo
router.get("/:id/resume", (req, res, next) => pipeFile(req, res, next, "resume"));
router.get("/:id/photo", (req, res, next) => pipeFile(req, res, next, "photo"));

module.exports = router;
