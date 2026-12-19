const { performance } = require("node:perf_hooks");

let activeRequests = 0;
let peakConcurrentRequests = 0;
let totalRequests = 0;

const recentRequests = [];

function pruneRequests() {
  const cutoff = Date.now() - 60000;

  while (
    recentRequests.length &&
    recentRequests[0].time < cutoff
  ) {
    recentRequests.shift();
  }
}

function trafficMonitor(req, res, next) {
  if (
    !req.path.startsWith("/api/") ||
    req.path === "/api/admin/traffic-stats" ||
    req.method === "OPTIONS"
  ) {
    return next();
  }

  const startTime = performance.now();

  activeRequests++;
  totalRequests++;

  peakConcurrentRequests = Math.max(
    peakConcurrentRequests,
    activeRequests
  );

  let completed = false;

  function recordRequest(aborted = false) {
    if (completed) return;
    completed = true;

    activeRequests--;

    recentRequests.push({
      time: Date.now(),
      duration: performance.now() - startTime,
      status: aborted ? 0 : res.statusCode,
    });

    pruneRequests();
  }

  res.once("finish", () => recordRequest());
  res.once("close", () =>
    recordRequest(!res.writableFinished)
  );

  next();
}

function getTrafficStats() {
  pruneRequests();

  const requests = recentRequests.length;

  const successful = recentRequests.filter(
    (r) => r.status >= 200 && r.status < 400
  ).length;

  const failed = recentRequests.filter(
    (r) => r.status === 0 || r.status >= 400
  ).length;

  const rateLimited = recentRequests.filter(
    (r) => r.status === 429
  ).length;

  const serverErrors = recentRequests.filter(
    (r) => r.status >= 500
  ).length;

  const averageResponseTime = requests
    ? Math.round(
        recentRequests.reduce(
          (sum, r) => sum + r.duration,
          0
        ) / requests
      )
    : 0;

  return {
    activeRequests,
    peakConcurrentRequests,
    totalRequests,
    requestsPerMinute: requests,
    successfulRequests: successful,
    failedRequests: failed,
    rateLimitedRequests: rateLimited,
    serverErrors,
    averageResponseTime,
    successRate: requests
      ? Number(((successful / requests) * 100).toFixed(2))
      : null,
  };
}

module.exports = {
  trafficMonitor,
  getTrafficStats,
};