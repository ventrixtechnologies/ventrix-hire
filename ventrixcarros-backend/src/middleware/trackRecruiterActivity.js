const User = require("../models/User");
const { Op } = require("sequelize");

function trackRecruiterActivity(req, res, next) {
  if (req.user && req.user.role === "recruiter") {
    const now = new Date();
    const cutoff = new Date(Date.now() - 30000);

    User.update(
      { last_active_at: now },
      {
        where: {
          id: req.user.id,
          role: "recruiter",
          [Op.or]: [
            { last_active_at: null },
            { last_active_at: { [Op.lt]: cutoff } },
          ],
        },
        silent: true,
      }
    ).catch((error) => {
      console.error("Recruiter activity tracking failed:", error.message);
    });
  }

  next();
}

module.exports = trackRecruiterActivity;