const User = require("../models/User");
const { isCompanyVerified } = require("../services/companyVerificationService");

// Stops checkout until the company has passed verification.
async function requireVerifiedCompany(req, res, next) {
  try {
    const user = await User.findByPk(req.user?.id, { attributes: ["company_id"] });
    if (user?.company_id && (await isCompanyVerified(user.company_id))) {
      return next();
    }
    return res.status(403).json({
      success: false,
      code: "COMPANY_VERIFICATION_REQUIRED",
      message: "Please verify your company before choosing a plan.",
    });
  } catch (error) {
    next(error);
  }
}

module.exports = requireVerifiedCompany;
