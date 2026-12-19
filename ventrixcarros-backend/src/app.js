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

const sequelize = require("./config/database");

const app = express();

app.set("etag", false);

/* =========================================
   SECURITY MIDDLEWARE
========================================= */

app.use(trafficMonitor);
app.use(helmet());
app.use(compression());

/* =========================================
   CORS CONFIGURATION
========================================= */

const allowedOrigins = [
  "http://localhost:5173",
  "http://127.0.0.1:5500",
  "http://localhost:5500",
  "https://ventrixhire.netlify.app",
  process.env.FRONTEND_URL,
].filter(Boolean);

const corsMiddleware = cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(new Error("Not allowed by CORS"));
  },
  credentials: true,
});

// PayU callback does not require browser CORS permission.
// Its authenticity is checked by the PayU response hash.
app.use((req, res, next) => {
  if (req.originalUrl.startsWith("/api/payments/payu/callback")) {
    return next();
  }

  return corsMiddleware(req, res, next);
});

/* =========================================
   CACHE CONTROL
========================================= */

app.use("/api", (req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});

/* =========================================
   REQUEST BODY PARSERS
========================================= */

// PayU sends callback data as
// application/x-www-form-urlencoded.
app.use(
  "/api/payments/payu/callback",
  express.urlencoded({
    extended: false,
    limit: "1mb",
  }),
);

// Parse JSON requests.
// Preserve raw bodies for existing webhooks.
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

/* =========================================
   RATE LIMITING
========================================= */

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

/* =========================================
   HEALTH CHECK
========================================= */

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "VentrixCarros API is running",
  });
});

/* =========================================
   DATABASE CHECK
========================================= */

app.get("/api/db-check", async (req, res) => {
  try {
    const [rows] = await sequelize.query("SELECT DATABASE() AS database_name");

    res.json({
      success: true,
      message: "MySQL connected successfully",
      database: rows[0].database_name,
    });
  } catch (error) {
    console.error("Database check failed:", error);

    res.status(500).json({
      success: false,
      message: "MySQL connection failed",
    });
  }
});

/* =========================================
   API ROUTES
========================================= */

app.use("/api/auth", authRoutes);
app.use("/api/companies", companyRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/candidates", candidateRoutes);
app.use("/api/applications", applicationRoutes);
app.use("/api/interviews", interviewRoutes);
app.use("/api/shortlists", shortlistRoutes);
app.use("/api/plans", planRoutes);
app.use("/api/subscriptions", subscriptionRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/ai", aiRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/telecaller", telecallerRoutes);
app.use("/api/webhooks", webhookRoutes);

/* =========================================
   404 HANDLER
========================================= */

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

/* =========================================
   GLOBAL ERROR HANDLER
========================================= */

app.use((err, req, res, next) => {
  console.error(err);

  if (res.headersSent) {
    return next(err);
  }

  res.status(err.status || 500).json({
    success: false,
    message: err.status ? err.message : "Internal server error",
  });
});

module.exports = app;
