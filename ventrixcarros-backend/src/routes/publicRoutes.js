const express = require("express");
const crypto = require("crypto");
const Company = require("../models/Company");

const router = express.Router();

const LOGO_PATTERN = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/;

// GET /api/public/companies/:id/logo
// Serves a company's logo as an image so other sites (the job portal) can show it.
// Logos are public on job cards anyway; nothing else about the company is sent.
router.get("/companies/:id/logo", async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id <= 0) return res.status(404).end();

    const company = await Company.findByPk(id, { attributes: ["id", "logo_data"] });
    const match = company && String(company.logo_data || "").match(LOGO_PATTERN);
    if (!match) return res.status(404).end();

    const bytes = Buffer.from(match[2], "base64");
    const etag = `"${crypto.createHash("sha1").update(bytes).digest("hex").slice(0, 16)}"`;

    res.set({
      "Content-Type": `image/${match[1]}`,
      "Cache-Control": "public, max-age=86400",
      ETag: etag,
      // helmet defaults to same-origin; the job portal is another site.
      "Cross-Origin-Resource-Policy": "cross-origin",
      "X-Content-Type-Options": "nosniff",
    });

    if (req.headers["if-none-match"] === etag) return res.status(304).end();
    return res.send(bytes);
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
