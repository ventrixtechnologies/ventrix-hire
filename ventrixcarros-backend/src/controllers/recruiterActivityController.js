const User = require("../models/User");
const { Op } = require("sequelize");

async function getActiveRecruiters(req, res, next) {
  try {
    const cutoff = new Date(Date.now() - 120000);

    const recruiters = await User.findAll({
      where: {
        role: "recruiter",
        last_active_at: {
          [Op.gte]: cutoff,
        },
      },
      attributes: [
        "id",
        "name",
        "email",
        "company_id",
        "last_active_at",
      ],
      order: [["last_active_at", "DESC"]],
    });

    const totalRecruiters = await User.count({
      where: {
        role: "recruiter",
      },
    });

    res.json({
      success: true,
      totalRecruiters,
      activeRecruiters: recruiters.length,
      inactiveRecruiters: totalRecruiters - recruiters.length,
      recruiters,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getActiveRecruiters,
};