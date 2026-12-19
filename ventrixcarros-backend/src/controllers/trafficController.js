const {
  getTrafficStats,
} = require("../middleware/trafficMonitor");

function getLiveTraffic(req, res, next) {
  try {
    const stats = getTrafficStats();

    res.set("Cache-Control", "no-store");

    return res.json({
      success: true,
      timestamp: new Date().toISOString(),
      stats,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getLiveTraffic,
};