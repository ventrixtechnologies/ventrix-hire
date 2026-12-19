require("dotenv").config();

process.env.DB_NAME = "ventrixcarros_subscription_test";
process.env.PORT = "5001";
process.env.FRONTEND_URL = "http://127.0.0.1:5501";
process.env.ENABLE_SUBSCRIPTION_EXPIRY = "false";
process.env.ENABLE_SUBSCRIPTION_EMAILS = "false";

// Disable scheduled background jobs during testing
require("node-cron").schedule = () => ({
  start() {},
  stop() {},
  destroy() {},
});

console.log("Test database:", process.env.DB_NAME);
console.log("Test server port:", process.env.PORT);

require("./src/server.js");