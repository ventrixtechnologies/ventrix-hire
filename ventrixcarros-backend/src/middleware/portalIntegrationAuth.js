const crypto = require("crypto");

// Server-to-server authentication for the VentrixCarros job portal.
// The portal sends the shared key in the X-Portal-Key header.
function portalIntegrationAuth(req, res, next) {
  const expected = process.env.PORTAL_INTEGRATION_KEY || "";

  if (expected.length < 32) {
    return res.status(503).json({
      success: false,
      message: "The job portal integration is not configured.",
    });
  }

  const provided = String(req.get("x-portal-key") || "");
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);

  if (
    providedBuffer.length !== expectedBuffer.length ||
    !crypto.timingSafeEqual(providedBuffer, expectedBuffer)
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid integration key.",
    });
  }

  next();
}

module.exports = portalIntegrationAuth;
