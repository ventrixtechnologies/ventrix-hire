const { Op } = require("sequelize");
const Plan = require("../models/Plan");
const Subscription = require("../models/Subscription");

// Demo accounts skip payment and company verification. List their emails in
// the DEMO_ACCOUNT_EMAILS setting on the server, separated by commas.
// An active subscription also counts as a verified company, so giving a demo
// company a running plan is enough to open every page.
const DEMO_PLAN_DAYS = 365;

function demoEmails() {
  return String(process.env.DEMO_ACCOUNT_EMAILS || "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}

function isDemoEmail(email) {
  if (!email) return false;
  return demoEmails().includes(String(email).trim().toLowerCase());
}

// Gives a demo recruiter's company a running plan if it has none.
// Returns true when the user is a demo account with access.
async function ensureDemoAccess(user) {
  if (!user || user.role !== "recruiter" || !user.company_id || !isDemoEmail(user.email)) {
    return false;
  }

  const now = new Date();
  const running = await Subscription.findOne({
    where: {
      company_id: user.company_id,
      status: "active",
      ends_at: { [Op.gt]: now },
    },
  });
  if (running) return true;

  const plan = await Plan.findOne({
    where: { is_active: true },
    order: [["price", "ASC"]],
  });
  if (!plan) {
    console.error("Demo account: no active plan found to attach.");
    return false;
  }

  // Older "active" rows that already ended are marked expired first.
  await Subscription.update(
    { status: "expired" },
    { where: { company_id: user.company_id, status: "active" } }
  );

  const endsAt = new Date(now.getTime() + DEMO_PLAN_DAYS * 24 * 60 * 60 * 1000);
  await Subscription.create({
    company_id: user.company_id,
    plan_id: plan.id,
    status: "active",
    starts_at: now,
    ends_at: endsAt,
    auto_renew: false,
    renewal_reminder_sent_for: null,
  });

  return true;
}

module.exports = { isDemoEmail, ensureDemoAccess };
