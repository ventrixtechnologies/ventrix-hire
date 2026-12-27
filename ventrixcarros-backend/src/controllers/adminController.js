const { Op } = require("sequelize");
const User = require("../models/User");
const Company = require("../models/Company");
const Job = require("../models/Job");
const Payment = require("../models/Payment");
const Plan = require("../models/Plan");
const Subscription = require("../models/Subscription");
const ActivityLog = require("../models/ActivityLog");
const PlatformSetting = require("../models/PlatformSetting");
const SupportTicket = require("../models/SupportTicket");
const sequelize = require("../config/database");

function createError(message, status) {
  const error = new Error(message);
  error.status = status;
  return error;
}

async function formatCompany(company) {
  return {
    id: company.id,
    name: company.name,
    email: company.email,
    location: company.location,
    website: company.website,
    industry: company.industry,
    company_size: company.company_size,
    status: company.status,
    createdAt: company.createdAt,
    users: await User.count({ where: { company_id: company.id } }),
    activeJobs: await Job.count({
      where: { company_id: company.id, status: "active" },
    }),
  };
}

async function getDashboard(req, res, next) {
  try {
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);

    const [totalCompanies, totalUsers, activeJobs, monthlyRevenue, companies] =
      await Promise.all([
        Company.count(),
        User.count(),
        Job.count({ where: { status: "active" } }),
        Payment.sum("amount", {
          where: {
            status: "paid",
            createdAt: { [Op.gte]: monthStart },
          },
        }),
        Company.findAll({
          attributes: ["id", "name", "email", "location", "status", "createdAt"],
          order: [["createdAt", "DESC"]],
          limit: 10,
        }),
      ]);

    const recentCompanies = await Promise.all(
      companies.map(formatCompany)
    );

    res.json({
      success: true,
      stats: {
        totalCompanies,
        totalUsers,
        activeJobs,
        monthlyRevenue: Number(monthlyRevenue || 0),
      },
      recentCompanies,
    });
  } catch (error) {
    next(error);
  }
}

async function getCompanies(req, res, next) {
  try {
    const companies = await Company.findAll({
      order: [["createdAt", "DESC"]],
    });

    const formattedCompanies = await Promise.all(
      companies.map(formatCompany)
    );

    res.json({
      success: true,
      stats: {
        totalCompanies: companies.length,
        activeCompanies: companies.filter((company) => company.status === "active").length,
        pendingCompanies: companies.filter((company) => company.status === "pending").length,
        inactiveCompanies: companies.filter((company) => company.status === "inactive").length,
      },
      companies: formattedCompanies,
    });
  } catch (error) {
    next(error);
  }
}

async function addCompany(req, res, next) {
  try {
    const name = String(req.body.name || "").trim();
    const email = String(req.body.email || "").trim().toLowerCase();

    if (!name || !email) {
      throw createError("Company name and email are required.", 400);
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      throw createError("Enter a valid company email address.", 400);
    }

    const [existingCompany, existingUser] = await Promise.all([
      Company.findOne({ where: { email } }),
      User.findOne({ where: { email } }),
    ]);

    if (existingCompany || existingUser) {
      throw createError("That email address is already in use.", 409);
    }

    const company = await Company.create({
      name,
      email,
      location: String(req.body.location || "").trim() || null,
      website: String(req.body.website || "").trim() || null,
      industry: String(req.body.industry || "").trim() || null,
      company_size: String(req.body.company_size || "").trim() || null,
      status: "pending",
    });

    res.status(201).json({
      success: true,
      message: "Company added.",
      company: await formatCompany(company),
    });
  } catch (error) {
    next(error);
  }
}

async function updateCompany(req, res, next) {
  try {
    const companyId = Number(req.params.id);

    if (!Number.isInteger(companyId) || companyId <= 0) {
      throw createError("Invalid company ID.", 400);
    }

    const company = await Company.findByPk(companyId);

    if (!company) {
      throw createError("Company was not found.", 404);
    }

    const updates = {};
    const fields = ["name", "email", "location", "website", "industry", "company_size"];

    for (const field of fields) {
      if (Object.prototype.hasOwnProperty.call(req.body, field)) {
        const value = String(req.body[field] || "").trim();
        updates[field] = field === "email"
          ? value.toLowerCase()
          : value || null;
      }
    }

    if (updates.name === null || updates.name === "") {
      throw createError("Company name cannot be empty.", 400);
    }

    if (updates.email) {
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(updates.email)) {
    throw createError("Enter a valid company email address.", 400);
  }

  const currentEmail = String(company.email).trim().toLowerCase();
  const isChangingEmail = updates.email !== currentEmail;

  if (isChangingEmail) {
    const [existingCompany, existingUser] = await Promise.all([
      Company.findOne({
        where: {
          email: updates.email,
          id: { [Op.ne]: companyId },
        },
      }),
      User.findOne({ where: { email: updates.email } }),
    ]);

    const userBelongsToAnotherCompany =
      existingUser &&
      Number(existingUser.company_id) !== Number(company.id);

    if (existingCompany || userBelongsToAnotherCompany) {
      throw createError("That email address is already in use.", 409);
    }
  }
}

    if (Object.prototype.hasOwnProperty.call(req.body, "status")) {
      const allowedStatuses = ["active", "inactive", "pending"];
      const status = String(req.body.status);

      if (!allowedStatuses.includes(status)) {
        throw createError("Status must be active, inactive, or pending.", 400);
      }

      updates.status = status;
    }

    if (!Object.keys(updates).length) {
      throw createError("There are no company details to update.", 400);
    }

    await company.update(updates);

    res.json({
      success: true,
      message: "Company updated.",
      company: await formatCompany(company),
    });
  } catch (error) {
    next(error);
  }
}
async function getUsers(req, res, next) {
  try {
    const users = await User.findAll({
      attributes: ["id", "name", "email", "role", "company_id", "createdAt"],
      include: [{
        model: Company,
        as: "company",
        attributes: ["id", "name"],
        required: false,
      }],
      order: [["createdAt", "DESC"]],
    });

    const stats = {
      totalUsers: users.length,
      candidates: users.filter((user) => user.role === "candidate").length,
      recruiters: users.filter((user) => user.role === "recruiter").length,
      companyAdmins: users.filter((user) => user.role === "company_admin").length,
      admins: users.filter((user) => user.role === "admin").length,
    };

    res.json({
      success: true,
      stats,
      users: users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        company_id: user.company_id,
        companyName: user.company?.name || "",
        createdAt: user.createdAt,
      })),
    });
  } catch (error) {
    next(error);
  }
}

async function updateUser(req, res, next) {
  try {
    const userId = Number(req.params.id);

    if (!Number.isInteger(userId) || userId <= 0) {
      throw createError("Invalid user ID.", 400);
    }

    const user = await User.findByPk(userId);

    if (!user) {
      throw createError("User was not found.", 404);
    }

    const updates = {};
    const roles = ["candidate", "recruiter", "company_admin", "admin"];

    if (Object.prototype.hasOwnProperty.call(req.body, "name")) {
      const name = String(req.body.name || "").trim();
      if (!name) throw createError("Name cannot be empty.", 400);
      updates.name = name;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "role")) {
      const role = String(req.body.role);
      if (!roles.includes(role)) {
        throw createError("Choose a valid user role.", 400);
      }

      if (user.id === Number(req.user.id) && role !== "admin") {
        throw createError("You cannot remove your own admin role.", 400);
      }

      if (user.role === "admin" && role !== "admin") {
        const adminCount = await User.count({ where: { role: "admin" } });
        if (adminCount <= 1) {
          throw createError("The last admin account cannot be demoted.", 400);
        }
      }

      updates.role = role;
    }

    if (Object.prototype.hasOwnProperty.call(req.body, "company_id")) {
      const rawCompanyId = req.body.company_id;
      const companyId =
        rawCompanyId === "" || rawCompanyId === null
          ? null
          : Number(rawCompanyId);

      if (companyId !== null) {
        if (!Number.isInteger(companyId) || !(await Company.findByPk(companyId))) {
          throw createError("Choose a valid company.", 400);
        }
      }

      updates.company_id = companyId;
    }

    if (!Object.keys(updates).length) {
      throw createError("There are no user details to update.", 400);
    }

    await user.update(updates);

    const updatedUser = await User.findByPk(userId, {
      attributes: ["id", "name", "email", "role", "company_id", "createdAt"],
      include: [{
        model: Company,
        as: "company",
        attributes: ["id", "name"],
        required: false,
      }],
    });

    res.json({
      success: true,
      message: "User updated.",
      user: {
        id: updatedUser.id,
        name: updatedUser.name,
        email: updatedUser.email,
        role: updatedUser.role,
        company_id: updatedUser.company_id,
        companyName: updatedUser.company?.name || "",
        createdAt: updatedUser.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
}
async function getSubscriptions(req, res, next) {
  try {
    const [subscriptions, plans, activeCount, pendingCount, cancelledCount, expiredCount] =
      await Promise.all([
        Subscription.findAll({
          include: [
            { model: Company, as: "company", attributes: ["id", "name", "location"] },
            { model: Plan, as: "plan", attributes: ["id", "name", "price", "currency", "billing_cycle"] },
          ],
          order: [["created_at", "DESC"]],
        }),
        Plan.findAll({ order: [["name", "ASC"]] }),
        Subscription.count({ where: { status: "active" } }),
        Subscription.count({ where: { status: "pending" } }),
        Subscription.count({ where: { status: "cancelled" } }),
        Subscription.count({ where: { status: "expired" } }),
      ]);

    res.json({
      success: true,
      subscriptions,
      plans,
      stats: {
        total: activeCount + pendingCount + cancelledCount + expiredCount,
        active: activeCount,
        pending: pendingCount,
        cancelled: cancelledCount,
        expired: expiredCount,
      },
    });
  } catch (error) {
    next(error);
  }
}

async function updateSubscription(req, res, next) {
  try {
    const { status, auto_renew } = req.body;
    const allowedStatuses = ["pending", "active", "cancelled", "expired"];

    const subscription = await Subscription.findByPk(req.params.id);

    if (!subscription) {
      return res.status(404).json({
        success: false,
        message: "Subscription was not found.",
      });
    }

    const updates = {};

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid subscription status.",
        });
      }
      updates.status = status;
    }

    if (auto_renew !== undefined) {
      updates.auto_renew = Boolean(auto_renew);
    }

    // Move the company to another plan. Dates stay the same unless ends_at is sent.
    if (req.body.plan_id !== undefined) {
      const planId = Number(req.body.plan_id);
      const plan = Number.isInteger(planId) ? await Plan.findByPk(planId) : null;
      if (!plan) {
        return res.status(400).json({ success: false, message: "Choose a valid plan." });
      }
      updates.plan_id = plan.id;
    }

    if (req.body.ends_at !== undefined) {
      const endsAt = new Date(req.body.ends_at);
      if (Number.isNaN(endsAt.getTime())) {
        return res.status(400).json({ success: false, message: "Enter a valid end date." });
      }
      updates.ends_at = endsAt;
      updates.renewal_reminder_sent_for = null;
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, message: "There is nothing to update." });
    }

    await subscription.update(updates);
    await subscription.reload({
      include: [{ model: Plan, as: "plan", required: false }],
    }).catch(() => {});

    res.json({
      success: true,
      message: "Subscription updated.",
      subscription,
    });
  } catch (error) {
    next(error);
  }
}

async function getPlans(req, res, next) {
  try {
    const plans = await Plan.findAll({ order: [["name", "ASC"]] });
    res.json({ success: true, plans });
  } catch (error) {
    next(error);
  }
}

async function addPlan(req, res, next) {
  try {
    const {
      name,
      slug,
      description,
      price,
      currency,
      billing_cycle,
      max_users,
      max_active_jobs,
      features,
    } = req.body;

    if (!String(name || "").trim() || !String(slug || "").trim()) {
      return res.status(400).json({
        success: false,
        message: "Plan name and slug are required.",
      });
    }

    const parsedPrice = Number(price);
    if (!Number.isFinite(parsedPrice) || parsedPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Enter a valid plan price.",
      });
    }

    const offerFields = {};
    const rawOffer = req.body.offer_price;
    if (rawOffer !== undefined && rawOffer !== null && rawOffer !== "") {
      const offerPrice = Number(rawOffer);
      const offerEnds = new Date(req.body.offer_ends_at);
      if (!Number.isFinite(offerPrice) || offerPrice < 0 || offerPrice >= parsedPrice) {
        return res.status(400).json({ success: false, message: "The offer price must be lower than the plan price." });
      }
      if (offerPrice > 0 && offerPrice < 1) {
        return res.status(400).json({ success: false, message: "A paid offer must be at least Rs 1." });
      }
      if (!req.body.offer_ends_at || Number.isNaN(offerEnds.getTime())) {
        return res.status(400).json({ success: false, message: "Choose the date the offer ends." });
      }
      offerFields.offer_price = Math.round(offerPrice * 100) / 100;
      offerFields.offer_ends_at = offerEnds;
    }

    const plan = await Plan.create({
      name: String(name).trim(),
      slug: String(slug).trim().toLowerCase(),
      description: description || null,
      price: parsedPrice,
      currency: currency || "INR",
      billing_cycle: billing_cycle || "monthly",
      max_users: Number.isInteger(Number(max_users)) ? Number(max_users) : -1,
      max_active_jobs: Number.isInteger(Number(max_active_jobs))
        ? Number(max_active_jobs)
        : 1,
      features: Array.isArray(features)
        ? features.map((item) => String(item || "").trim().slice(0, 200)).filter(Boolean).slice(0, 30)
        : [],
      is_active: true,
      ...offerFields,
    });

    res.status(201).json({
      success: true,
      message: "Plan created.",
      plan,
    });
  } catch (error) {
    if (error.name === "SequelizeUniqueConstraintError") {
      error.status = 409;
      error.message = "A plan already uses that slug.";
    }
    next(error);
  }
}
async function getLogs(req, res, next) {
  try {
    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [logs, total, today, adminActions, securityAlerts] =
      await Promise.all([
        ActivityLog.findAll({
          order: [["created_at", "DESC"]],
          limit: 100,
        }),
        ActivityLog.count(),
        ActivityLog.count({
          where: { created_at: { [Op.gte]: todayStart } },
        }),
        ActivityLog.count({
          where: { admin_id: { [Op.not]: null } },
        }),
        ActivityLog.count({
          where: { status: { [Op.ne]: "success" } },
        }),
      ]);

    res.json({
      success: true,
      logs,
      stats: { total, today, adminActions, securityAlerts },
    });
  } catch (error) {
    next(error);
  }
}
const DEFAULT_ADMIN_SETTINGS = {
  platformName: "VentrixCarros",
  defaultLanguage: "English",
  timezone: "Asia/Kolkata",
  notifications: {
    newCompanyAlerts: true,
    paymentAlerts: true,
    supportAlerts: true,
  },
  security: {
    twoFactorAuth: true,
    loginAlerts: true,
    sessionTimeoutMinutes: 30,
  },
  platform: {
    aiRecruitmentEnabled: true,
    allowNewRegistrations: true,
    maintenanceMode: false,
  },
};

async function getSettings(req, res, next) {
  try {
    let record = await PlatformSetting.findByPk(1);

    if (!record) {
      record = await PlatformSetting.create({
        id: 1,
        settings: DEFAULT_ADMIN_SETTINGS,
      });
    }

    res.json({
      success: true,
      settings: record.settings,
    });
  } catch (error) {
    next(error);
  }
}
async function updateSettings(req, res, next) {
  try {
    const input = req.body?.settings ?? req.body;

    if (!input || typeof input !== "object" || Array.isArray(input)) {
      throw createError("Settings must be sent as an object.", 400);
    }

    let record = await PlatformSetting.findByPk(1);

    if (!record) {
      record = await PlatformSetting.create({
        id: 1,
        settings: DEFAULT_ADMIN_SETTINGS,
      });
    }

    const current = record.settings || DEFAULT_ADMIN_SETTINGS;
    const settings = {
      ...DEFAULT_ADMIN_SETTINGS,
      ...current,
      notifications: {
        ...DEFAULT_ADMIN_SETTINGS.notifications,
        ...(current.notifications || {}),
      },
      security: {
        ...DEFAULT_ADMIN_SETTINGS.security,
        ...(current.security || {}),
      },
      platform: {
        ...DEFAULT_ADMIN_SETTINGS.platform,
        ...(current.platform || {}),
      },
    };

    if (input.platformName !== undefined) {
      const platformName = String(input.platformName).trim();
      if (!platformName || platformName.length > 100) {
        throw createError("Platform name must be 1 to 100 characters.", 400);
      }
      settings.platformName = platformName;
    }

    if (input.defaultLanguage !== undefined) {
      if (!["English", "Hindi"].includes(input.defaultLanguage)) {
        throw createError("Choose a supported language.", 400);
      }
      settings.defaultLanguage = input.defaultLanguage;
    }

    if (input.timezone !== undefined) {
      if (!["Asia/Kolkata", "UTC"].includes(input.timezone)) {
        throw createError("Choose a supported timezone.", 400);
      }
      settings.timezone = input.timezone;
    }

    const booleanFields = {
      notifications: [
        "newCompanyAlerts",
        "paymentAlerts",
        "supportAlerts",
      ],
      security: ["twoFactorAuth", "loginAlerts"],
      platform: [
        "aiRecruitmentEnabled",
        "allowNewRegistrations",
        "maintenanceMode",
      ],
    };

    for (const [group, fields] of Object.entries(booleanFields)) {
      if (input[group] === undefined) continue;

      if (
        !input[group] ||
        typeof input[group] !== "object" ||
        Array.isArray(input[group])
      ) {
        throw createError(`Invalid ${group} settings.`, 400);
      }

      for (const field of fields) {
        if (input[group][field] === undefined) continue;
        if (typeof input[group][field] !== "boolean") {
          throw createError(`${field} must be true or false.`, 400);
        }
        settings[group][field] = input[group][field];
      }
    }

    if (input.security?.sessionTimeoutMinutes !== undefined) {
      const timeout = Number(input.security.sessionTimeoutMinutes);
      if (![30, 60, 120].includes(timeout)) {
        throw createError("Choose a valid session timeout.", 400);
      }
      settings.security.sessionTimeoutMinutes = timeout;
    }

    await record.update({
      settings,
      updated_by: req.user.id,
    });

    res.json({
      success: true,
      message: "Settings saved.",
      settings: record.settings,
    });
  } catch (error) {
    next(error);
  }
}
async function getPayments(req, res, next) {
  try {
    const [payments, total, paidCount, paidAmount] = await Promise.all([
      Payment.findAll({
        include: [
          {
            model: Company,
            as: "company",
            attributes: ["id", "name", "email"],
          },
          {
            model: Subscription,
            as: "subscription",
            attributes: ["id", "status"],
            include: [
              {
                model: Plan,
                as: "plan",
                attributes: ["id", "name", "billing_cycle"],
              },
            ],
          },
        ],
        order: [["created_at", "DESC"]],
        limit: 100,
      }),
      Payment.count(),
      Payment.count({ where: { status: "paid" } }),
      Payment.sum("amount", { where: { status: "paid" } }),
    ]);

    res.json({
      success: true,
      payments,
      stats: {
        total,
        paid: paidCount,
        paidAmount: Number(paidAmount || 0),
      },
    });
  } catch (error) {
    next(error);
  }
}
async function getNotifications(req, res, next) {
  try {
    const [pendingCompanies, failedPayments, urgentTickets] =
      await Promise.all([
        Company.findAll({
          where: { status: "pending" },
          attributes: ["id", "name", "createdAt"],
          order: [["created_at", "DESC"]],
          limit: 5,
        }),
        Payment.findAll({
          where: { status: "failed" },
          attributes: ["id", "company_id", "createdAt"],
          include: [
            {
              model: Company,
              as: "company",
              attributes: ["name"],
            },
          ],
          order: [["created_at", "DESC"]],
          limit: 5,
        }),
        SupportTicket.findAll({
          where: { status: "open", priority: "high" },
          attributes: ["id", "subject", "company_name", "createdAt"],
          order: [["created_at", "DESC"]],
          limit: 5,
        }),
      ]);

    const notifications = [
      ...pendingCompanies.map((company) => ({
        type: "company",
        message: `${company.name} is awaiting review.`,
        createdAt: company.createdAt,
      })),
      ...failedPayments.map((payment) => ({
        type: "payment",
        message: `A payment for ${payment.company?.name || "a company"} failed.`,
        createdAt: payment.createdAt,
      })),
      ...urgentTickets.map((ticket) => ({
        type: "support",
        message: `High-priority ticket: ${ticket.subject}`,
        createdAt: ticket.createdAt,
      })),
    ]
      .sort(
        (first, second) =>
          new Date(second.createdAt).getTime() -
          new Date(first.createdAt).getTime()
      )
      .slice(0, 10);

    res.json({
      success: true,
      count: notifications.length,
      notifications,
    });
  } catch (error) {
    next(error);
  }
}
// Edit a plan: name, description, price, billing cycle, limits or whether it is on sale.
// A new price applies to the next payment; plans already paid for are unchanged.
async function updatePlan(req, res, next) {
  try {
    const plan = await Plan.findByPk(Number(req.params.id));
    if (!plan) {
      return res.status(404).json({ success: false, message: "Plan was not found." });
    }

    const body = req.body || {};
    const updates = {};
    const has = (key) => Object.prototype.hasOwnProperty.call(body, key);

    if (has("name")) {
      const name = String(body.name || "").trim().slice(0, 100);
      if (!name) throw createError("Plan name cannot be empty.", 400);
      updates.name = name;
    }
    if (has("description")) {
      updates.description = String(body.description || "").trim().slice(0, 1000) || null;
    }
    if (has("price")) {
      const price = Number(body.price);
      if (!Number.isFinite(price) || price < 0 || price > 10000000) {
        throw createError("Enter a valid plan price.", 400);
      }
      updates.price = Math.round(price * 100) / 100;
    }
    if (has("billing_cycle")) {
      if (!["monthly", "yearly"].includes(body.billing_cycle)) {
        throw createError("Billing cycle must be monthly or yearly.", 400);
      }
      updates.billing_cycle = body.billing_cycle;
    }
    for (const key of ["max_active_jobs", "max_users"]) {
      if (has(key)) {
        const value = Number(body[key]);
        if (!Number.isInteger(value) || value < -1) {
          throw createError("Limits must be a whole number, or -1 for unlimited.", 400);
        }
        updates[key] = value;
      }
    }
    if (has("features")) {
      if (!Array.isArray(body.features)) throw createError("Features must be a list.", 400);
      updates.features = body.features
        .map((item) => String(item || "").trim().slice(0, 200))
        .filter(Boolean)
        .slice(0, 30);
    }
    if (has("is_active")) {
      updates.is_active = Boolean(body.is_active);
    }
    // Offer price and end date. Empty values remove the offer.
    if (has("offer_price")) {
      const raw = body.offer_price;
      if (raw === null || raw === "") {
        updates.offer_price = null;
      } else {
        const offerPrice = Number(raw);
        if (!Number.isFinite(offerPrice) || offerPrice < 0 || offerPrice > 10000000) {
          throw createError("Enter a valid offer price.", 400);
        }
        updates.offer_price = Math.round(offerPrice * 100) / 100;
      }
    }
    if (has("offer_ends_at")) {
      if (body.offer_ends_at === null || body.offer_ends_at === "") {
        updates.offer_ends_at = null;
      } else {
        const endsAt = new Date(body.offer_ends_at);
        if (Number.isNaN(endsAt.getTime())) throw createError("Enter a valid offer end date.", 400);
        updates.offer_ends_at = endsAt;
      }
    }

    if (!Object.keys(updates).length) {
      throw createError("There are no plan details to update.", 400);
    }

    const offerPrice = has("offer_price") ? updates.offer_price : plan.offer_price;
    const offerEnds = has("offer_ends_at") ? updates.offer_ends_at : plan.offer_ends_at;
    const finalPrice = has("price") ? updates.price : Number(plan.price);
    if (offerPrice !== null && offerPrice !== undefined) {
      if (!offerEnds) throw createError("Choose the date the offer ends.", 400);
      if (Number(offerPrice) >= finalPrice) {
        throw createError("The offer price must be lower than the plan price.", 400);
      }
      if (Number(offerPrice) > 0 && Number(offerPrice) < 1) {
        throw createError("A paid offer must be at least Rs 1.", 400);
      }
    }

    await plan.update(updates);
    res.json({ success: true, message: "Plan updated.", plan });
  } catch (error) {
    next(error);
  }
}

// Every job on Ventrix Hire, newest first, with its company and applicant count.
async function getJobs(req, res, next) {
  const Application = require("../models/Application");
  try {
    const jobs = await Job.findAll({
      order: [["created_at", "DESC"]],
      include: [{ model: Company, as: "company", attributes: ["id", "name", "email"], required: false }],
    });
    const counts = await Application.findAll({
      attributes: ["job_id", [sequelize.fn("COUNT", sequelize.col("id")), "count"]],
      group: ["job_id"],
      raw: true,
    });
    const byJob = Object.fromEntries(counts.map((row) => [row.job_id, Number(row.count)]));
    res.json({
      success: true,
      jobs: jobs.map((job) => ({ ...job.toJSON(), applications_count: byJob[job.id] || 0 })),
    });
  } catch (error) {
    next(error);
  }
}

// Permanently delete a job with its applications, interviews and shortlists.
async function deleteJob(req, res, next) {
  const jobId = Number(req.params.id);
  if (!Number.isInteger(jobId) || jobId <= 0) {
    return next(createError("Invalid job ID.", 400));
  }
  const Application = require("../models/Application");
  const ApplicationResume = require("../models/ApplicationResume");
  const ApplicationEmailEvent = require("../models/ApplicationEmailEvent");
  const transaction = await sequelize.transaction();
  try {
    const job = await Job.findByPk(jobId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!job) {
      await transaction.rollback();
      return res.status(404).json({ success: false, message: "Job was not found." });
    }
    const applicationIds = (
      await Application.findAll({ where: { job_id: jobId }, attributes: ["id"], transaction })
    ).map((row) => row.id);
    // These tables have no foreign key, so clean them by hand.
    if (applicationIds.length) {
      await ApplicationResume.destroy({ where: { application_id: applicationIds }, transaction });
      await ApplicationEmailEvent.destroy({ where: { application_id: applicationIds }, transaction });
    }
    await ApplicationEmailEvent.destroy({ where: { job_id: jobId }, transaction });
    // Applications, interviews and shortlists go with the job (ON DELETE CASCADE).
    await job.destroy({ transaction });
    await transaction.commit();
    res.json({ success: true, message: "Job deleted.", id: jobId, applications: applicationIds.length });
  } catch (error) {
    await transaction.rollback();
    next(error);
  }
}

// Permanently delete a user and everything that belongs to them.
// Candidates lose their profile, applications, resumes and interviews.
// Admin accounts cannot be deleted here.
async function deleteUser(req, res, next) {
  const userId = Number(req.params.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    return next(createError("Invalid user ID.", 400));
  }

  const transaction = await sequelize.transaction();
  try {
    const user = await User.findByPk(userId, { transaction, lock: transaction.LOCK.UPDATE });
    if (!user) throw createError("User was not found.", 404);
    if (user.role === "admin") throw createError("Admin accounts cannot be deleted.", 400);

    const Candidate = require("../models/Candidate");
    const Application = require("../models/Application");
    const ApplicationResume = require("../models/ApplicationResume");
    const ApplicationEmailEvent = require("../models/ApplicationEmailEvent");
    const PasswordResetOtp = require("../models/PasswordResetOtp");
    const SignupOtp = require("../models/SignupOtp");

    const candidate = await Candidate.findOne({ where: { user_id: user.id }, transaction });
    if (candidate) {
      const applications = await Application.findAll({
        where: { candidate_id: candidate.id },
        attributes: ["id"],
        transaction,
      });
      const applicationIds = applications.map((application) => application.id);
      if (applicationIds.length) {
        await ApplicationResume.destroy({ where: { application_id: applicationIds }, transaction });
        await ApplicationEmailEvent.destroy({ where: { application_id: applicationIds }, transaction });
      }
    }

    // These tables do not delete their rows on their own.
    await PasswordResetOtp.destroy({ where: { user_id: user.id }, transaction });
    await SignupOtp.destroy({ where: { user_id: user.id }, transaction });
    await ActivityLog.update(
      { admin_id: null },
      { where: { admin_id: user.id }, transaction }
    ).catch(() => {});

    // The database removes the candidate profile, applications, interviews,
    // shortlists, messages and one-time codes that point at this user.
    await user.destroy({ transaction });
    await transaction.commit();

    res.json({ success: true, message: "User deleted." });
  } catch (error) {
    await transaction.rollback();
    if (error.name === "SequelizeForeignKeyConstraintError") {
      return next(createError("This user still has records that must be removed first.", 409));
    }
    next(error);
  }
}

module.exports = {
  getDashboard,
  getCompanies,
  addCompany,
  updateCompany,
  getUsers,
  updateUser,
  getSubscriptions,
  updateSubscription,
  getPlans,
  addPlan,
  updatePlan,
  deleteUser,
  getJobs,
  deleteJob,
  getLogs,
  getSettings,
  updateSettings,
  getPayments,
  getNotifications,
};