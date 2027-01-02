const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const rateLimit = require("express-rate-limit");
const { trafficMonitor } = require("./middleware/trafficMonitor");

const authRoutes = require("./routes/authRoutes");
const companyRoutes = require("./routes/companyRoutes");
const jobRoutes = require("./routes/jobRoutes");
const candidateRoutes = require("./routes/candidateRoutes");
const applicationRoutes = require("./routes/applicationRoutes");
const interviewRoutes = require("./routes/interviewRoutes");
const shortlistRoutes = require("./routes/shortlistRoutes");
const planRoutes = require("./routes/planRoutes");
const subscriptionRoutes = require("./routes/subscriptionRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");
const messageRoutes = require("./routes/messageRoutes");
const aiRoutes = require("./routes/aiRoutes");
const supportRoutes = require("./routes/supportRoutes");
const adminRoutes = require("./routes/adminRoutes");
const telecallerRoutes = require("./routes/telecallerRoutes");
const webhookRoutes = require("./routes/webhookRoutes");
const portalIntegrationRoutes = require("./routes/portalIntegrationRoutes");

const app = express();

// Render puts one proxy in front of the app. Without this, every visitor looks
// like the same IP and the rate limiters block everyone together.
app.set("trust proxy", 1);

// Security
app.use(trafficMonitor);
app.use(helmet());
app.use(compression());

// CORS configuration
// FRONTEND_URL is the main site. CORS_ORIGINS can list more sites, separated by
// commas. Each site is allowed with and without "www.", because a custom domain
// is often reachable both ways.
function originVariants(value) {
  const url = String(value || "").trim().replace(/\/+$/, "");
  if (!/^https?:\/\/[^/]+$/i.test(url)) return [];
  const [, scheme, host] = url.match(/^(https?:\/\/)(.+)$/i);
  const bare = host.replace(/^www\./i, "");
  const isIp = /^[\d.]+(:\d+)?$/.test(bare) || bare.startsWith("localhost");
  return isIp ? [url] : [`${scheme}${bare}`, `${scheme}www.${bare}`];
}

const allowedOrigins = [
  ...new Set(
    [
      "http://localhost:5173",
      "http://127.0.0.1:5500",
      "http://localhost:5500",
      "https://ventrixhire.netlify.app",
      process.env.FRONTEND_URL,
      ...String(process.env.CORS_ORIGINS || "").split(","),
    ].flatMap(originVariants)
  ),
];

const corsMiddleware = cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
});

// PayU sends the customer's browser straight to this route from its own domain
// (Origin: secure.payu.in / test.payu.in), so it skips the CORS allow-list.
// The route verifies PayU's signature instead.
app.use((req, res, next) => {
  if (req.originalUrl.startsWith("/api/payments/payu/callback")) {
    return next();
  }

  return corsMiddleware(req, res, next);
});

// Handle JSON requests
app.use(
  express.json({
    limit: "1mb",
    verify: function (req, res, buffer) {
      if (
        req.originalUrl.startsWith("/api/payments/webhook") ||
        req.originalUrl.startsWith("/api/webhooks/resend")
      ) {
        req.rawBody = Buffer.from(buffer);
      }
    },
  }),
);

// Job portal integration (server to server). It has its own key check and
// rate limit, so it is mounted before the per-visitor global limit.
app.use("/api/integrations/portal", portalIntegrationRoutes);
// Public company logos (shown on job portal job cards).
app.use("/api/public", require("./routes/publicRoutes"));

// Global API rate limiting
app.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      success: false,
      message: "Too many requests. Please try again shortly.",
    },
  }),
);

// Health check
app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "VentrixHire API is running",
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/candidates", candidateRoutes);
app.use("/api/talent", require("./routes/talentRoutes"));
app.use("/api/applications", applicationRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/shortlists", shortlistRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/company-verification", require("./routes/companyVerificationRoutes"));
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/telecaller", telecallerRoutes);
app.use("/api/webhooks", webhookRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err);

  res.status(err.status || 500).json({
    success: false,
    message: err.status ? err.message : "Internal server error",
  });
});

module.exports = app;
