const jwt = require("jsonwebtoken");

function authenticatePaymentToken(req, res, next) {
  const authorization = req.headers.authorization;

  // Check authorization header
  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      success: false,
      message: "Payment authorization is required.",
    });
  }

  try {
    const token = authorization.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Payment authorization token is missing.",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured.");

      return res.status(500).json({
        success: false,
        message: "Authentication service is not configured.",
      });
    }

    // Verify JWT signature and expiration
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // Validate recruiter role
    if (decoded.role !== "recruiter") {
      return res.status(403).json({
        success: false,
        message: "A recruiter account is required for payment.",
      });
    }

    // Accept normal login tokens and signup payment tokens only.
    if (decoded.purpose && decoded.purpose !== "signup_payment") {
      return res.status(403).json({
        success: false,
        message: "This token cannot be used for payment.",
      });
    }

    // Validate user ID
    const userId = decoded.sub ?? decoded.id ?? decoded.userId;

    if (
      userId === undefined ||
      userId === null ||
      String(userId).trim() === ""
    ) {
      return res.status(401).json({
        success: false,
        message: "Invalid payment authorization token.",
      });
    }

    // Attach authenticated user
    req.user = {
      id: userId,
      role: decoded.role,
      purpose: decoded.purpose || "login",
    };

    next();
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        success: false,
        message: "Your session has expired. Please sign in again.",
      });
    }

    return res.status(401).json({
      success: false,
      message: "Payment authorization is invalid. Please sign in again.",
    });
  }
}

module.exports = authenticatePaymentToken;
