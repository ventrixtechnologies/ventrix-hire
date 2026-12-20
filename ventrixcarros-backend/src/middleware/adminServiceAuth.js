const crypto = require("crypto");
const authenticateToken = require("./auth");
const adminOnly = require("./adminOnly");

// Admin routes accept two kinds of callers:
// 1. A logged-in Hire admin (Bearer token with role "admin").
// 2. The VentrixCarros admin panel's server, which sends the shared
//    ADMIN_SERVICE_KEY in the X-Admin-Service-Key header. The browser never
//    sees this key; only the admin panel's backend holds it.
function keysMatch(expected, provided) {
  const a = Buffer.from(expected);
  const b = Buffer.from(provided);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function cleanActor(value) {
  return String(value || "")
    .replace(/[\r\n\t]/g, " ")
    .trim()
    .slice(0, 80);
}

function adminServiceAuth(req, res, next) {
  const provided = req.get("x-admin-service-key");

  if (provided === undefined) {
    return authenticateToken(req, res, (error) => {
      if (error) return next(error);
      return adminOnly(req, res, next);
    });
  }

  const expected = process.env.ADMIN_SERVICE_KEY || "";

  if (expected.length < 32) {
    return res.status(503).json({
      success: false,
      message: "The admin panel connection is not configured.",
    });
  }

  if (!keysMatch(expected, String(provided))) {
    return res.status(401).json({
      success: false,
      message: "Invalid admin service key.",
    });
  }

  req.user = {
    id: null,
    role: "admin",
    serviceActor: cleanActor(req.get("x-admin-actor")) || "Admin panel",
  };

  return next();
}

module.exports = adminServiceAuth;
