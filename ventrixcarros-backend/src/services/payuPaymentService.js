/**
 * PayU Hosted Checkout Service
 *
 * Payment.provider            = "payu"
 * Payment.provider_order_id   = PayU transaction ID (txnid)
 * Payment.provider_payment_id = PayU payment ID (mihpayid)
 */

const crypto = require("crypto");
const sequelize = require("../config/database");

const User = require("../models/User");
const Company = require("../models/Company");
const Plan = require("../models/Plan");
const Subscription = require("../models/Subscription");
const Payment = require("../models/Payment");

const subscriptionEmailEventService = require("./subscriptionEmailEventService");

const {
  calculateSubscriptionExpiry,
  ensureInvoiceForPayment,
} = require("./paymentUtils");

/* =====================================================
   ENVIRONMENT UTILITIES
===================================================== */

function cleanEnv(value) {
  return String(value || "")
    .trim()
    .replace(/^["']|["']$/g, "")
    .trim();
}

function createError(message, status = 400) {
  const error = new Error(message);
  error.status = status;
  return error;
}

/* =====================================================
   PAYU CONFIGURATION
===================================================== */

function payuConfig() {
  const key = cleanEnv(process.env.PAYU_KEY);
  const salt = cleanEnv(process.env.PAYU_SALT);
  const callbackUrl = cleanEnv(process.env.PAYU_CALLBACK_URL);

  const environment = cleanEnv(process.env.PAYU_ENV).toLowerCase();

  const isProduction = environment === "production";

  if (!key || !salt || !callbackUrl) {
    throw createError(
      "PayU configuration is incomplete. Check PAYU_KEY, PAYU_SALT and PAYU_CALLBACK_URL.",
      503,
    );
  }

  if (!["test", "sandbox", "production"].includes(environment)) {
    throw createError("Invalid PAYU_ENV. Use test or production.", 503);
  }

  let callback;

  try {
    callback = new URL(callbackUrl);
  } catch {
    throw createError("Invalid PayU callback URL.", 503);
  }

  if (callback.protocol !== "https:") {
    throw createError("PayU callback URL must use HTTPS.", 503);
  }

  return {
    key,
    salt,
    callbackUrl,

    environment: isProduction ? "production" : "test",

    action: isProduction
      ? "https://secure.payu.in/_payment"
      : "https://test.payu.in/_payment",

    verifyUrl: isProduction
      ? "https://info.payu.in/merchant/postservice.php?form=2"
      : "https://test.payu.in/merchant/postservice.php?form=2",
  };
}

/* =====================================================
   HASH UTILITIES
===================================================== */

function sha512(value) {
  return crypto.createHash("sha512").update(value, "utf8").digest("hex");
}

function safeEqual(first, second) {
  const a = Buffer.from(String(first || "").toLowerCase());
  const b = Buffer.from(String(second || "").toLowerCase());

  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * PayU request hash formula:
 *
 * SHA512(
 *   key|txnid|amount|productinfo|firstname|email|
 *   udf1|udf2|udf3|udf4|udf5||||||
 *   SALT
 * )
 *
 * All UDF fields are empty for this checkout.
 *
 * This creates exactly 11 pipe separators between
 * email and SALT.
 */

function requestHash(config, { txnid, amount, productinfo, firstname, email }) {
  const udfFields = ["", "", "", "", ""];

  const hashString = [
    config.key,
    txnid,
    amount,
    productinfo,
    firstname,
    email,
    ...udfFields,
    "",
    "",
    "",
    "",
    "",
    "",
    config.salt,
  ].join("|");

  return sha512(hashString);
}

/**
 * PayU reverse response hash.
 */

function responseHash(config, body = {}) {
  const hashParts = [
    config.salt,
    body.status || "",
    "",
    "",
    "",
    "",
    "",
    body.udf5 || "",
    body.udf4 || "",
    body.udf3 || "",
    body.udf2 || "",
    body.udf1 || "",
    body.email || "",
    body.firstname || "",
    body.productinfo || "",
    body.amount || "",
    body.txnid || "",
    config.key,
  ];

  if (
    body.additional_charges !== undefined &&
    body.additional_charges !== null &&
    body.additional_charges !== ""
  ) {
    hashParts.unshift(body.additional_charges);
  }

  return sha512(hashParts.join("|"));
}

/* =====================================================
   VALIDATION UTILITIES
===================================================== */

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function amountsMatch(first, second) {
  const a = Number(first);
  const b = Number(second);

  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    return false;
  }

  return Math.round(a * 100) === Math.round(b * 100);
}

/* =====================================================
   SAFE PAYU DIAGNOSTICS
===================================================== */

function logPayuDiagnostics(config, hash) {
  console.log("PayU configuration diagnostic:", {
    environment: config.environment,
    action: config.action,
    key: config.key,
    saltLength: config.salt.length,
    saltFingerprint: sha512(config.salt).slice(0, 12),
    generatedHashPrefix: hash.slice(0, 12),
  });
}

/* =====================================================
   VERIFY PAYMENT WITH PAYU
===================================================== */

async function verifyWithPayu(config, txnid) {
  const command = "verify_payment";

  const hash = sha512([config.key, command, txnid, config.salt].join("|"));

  const response = await fetch(config.verifyUrl, {
    method: "POST",

    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },

    body: new URLSearchParams({
      key: config.key,
      command,
      var1: txnid,
      hash,
    }),
  });

  if (!response.ok) {
    throw new Error(`PayU verification failed with HTTP ${response.status}.`);
  }

  const data = await response.json();

  const details =
    data && data.transaction_details && data.transaction_details[txnid];

  if (!details) {
    return null;
  }

  return {
    status: String(details.status || "")
      .toLowerCase()
      .trim(),

    amount: details.amt,
    payuId: details.mihpayid,
    method: details.mode,
    message: details.error_Message || null,
  };
}

/* =====================================================
   CREATE PAYU ORDER
===================================================== */

async function createPayuOrder(userId, planId, customer = {}) {
  const config = payuConfig();

  const user = await User.findByPk(userId);

  if (!user || !user.company_id) {
    throw createError("Your account is not connected to a company.", 403);
  }

  const company = await Company.findByPk(user.company_id);

  if (!company) {
    throw createError("Company not found.", 404);
  }

  const plan = await Plan.findOne({
    where: {
      id: planId,
      is_active: true,
    },
  });

  if (!plan) {
    throw createError("Active plan not found.", 404);
  }

  if (String(plan.currency).toUpperCase() !== "INR") {
    throw createError("PayU payments support INR plans only.");
  }

  // Always use the database plan price.
  const price = Number(plan.price);

  if (!Number.isFinite(price) || price <= 0) {
    throw createError("The plan price is invalid.");
  }

  const amount = price.toFixed(2);

  // Unique transaction ID.
  const txnid = "VC" + crypto.randomBytes(8).toString("hex");

  const productinfo = `${plan.name} plan`;

  const firstname =
    String(customer.name || user.name || "Customer")
      .replace(/[^a-zA-Z0-9 ]/g, "")
      .trim()
      .slice(0, 60) || "Customer";

  const email = String(customer.email || user.email || "")
    .trim()
    .toLowerCase();

  const phone = String(customer.phone || user.phone || user.phone_number || "")
    .replace(/\D/g, "")
    .slice(-10);

  if (!isValidEmail(email)) {
    throw createError("A valid customer email is required for PayU payment.");
  }

  if (!/^\d{10}$/.test(phone)) {
    throw createError("A valid 10-digit customer phone number is required.");
  }

  // Generate hash from the exact submitted values.
  const hash = requestHash(config, {
    txnid,
    amount,
    productinfo,
    firstname,
    email,
  });

  // Do not log the salt or complete hash.
  logPayuDiagnostics(config, hash);

  const transaction = await sequelize.transaction();

  try {
    let subscription = await Subscription.findOne({
      where: {
        company_id: company.id,
        plan_id: plan.id,
        status: "active",
      },

      order: [["created_at", "DESC"]],

      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!subscription) {
      subscription = await Subscription.findOne({
        where: {
          company_id: company.id,
          plan_id: plan.id,
          status: "pending",
        },

        order: [["created_at", "DESC"]],

        transaction,
        lock: transaction.LOCK.UPDATE,
      });
    }

    if (!subscription) {
      subscription = await Subscription.create(
        {
          company_id: company.id,
          plan_id: plan.id,
          status: "pending",
          starts_at: null,
          ends_at: null,
          renewal_reminder_sent_for: null,
        },
        { transaction },
      );
    }

    await Payment.create(
      {
        company_id: company.id,
        subscription_id: subscription.id,
        provider: "payu",
        provider_order_id: txnid,
        amount,
        currency: "INR",
        status: "pending",
      },
      { transaction },
    );

    await transaction.commit();
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }

    throw error;
  }

  return {
    action: config.action,

    params: {
      key: config.key,
      txnid,
      amount,
      productinfo,
      firstname,
      email,
      phone,
      surl: config.callbackUrl,
      furl: config.callbackUrl,
      hash,
    },
  };
}

/* =====================================================
   ACTIVATE PAID PAYMENT
===================================================== */

async function activatePayment(paymentId, payuId, method) {
  const transaction = await sequelize.transaction();

  try {
    const payment = await Payment.findByPk(paymentId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!payment || !payment.subscription_id) {
      throw new Error("Payment record was not found.");
    }

    const subscription = await Subscription.findByPk(payment.subscription_id, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!subscription) {
      throw new Error("Subscription record not found.");
    }

    if (Number(subscription.company_id) !== Number(payment.company_id)) {
      throw new Error("Payment and subscription ownership do not match.");
    }

    // Prevent duplicate activation.
    if (payment.status === "paid") {
      if (
        payment.provider_payment_id &&
        payuId &&
        String(payment.provider_payment_id) !== String(payuId)
      ) {
        throw new Error(
          "This order was already confirmed with another payment.",
        );
      }

      await ensureInvoiceForPayment(payment, transaction);

      await transaction.commit();

      return {
        status: subscription.status,
        startsAt: subscription.starts_at,
        endsAt: subscription.ends_at,
      };
    }

    const now = new Date();

    const stillActive =
      subscription.status === "active" &&
      subscription.ends_at &&
      new Date(subscription.ends_at) > now;

    const startsAt = stillActive ? new Date(subscription.ends_at) : now;

    const plan = await Plan.findByPk(subscription.plan_id, { transaction });

    if (!plan) {
      throw new Error("Subscription plan not found.");
    }

    const endsAt = calculateSubscriptionExpiry(startsAt, plan.billing_cycle);

    const subscriptionStartAt =
      stillActive && subscription.starts_at
        ? new Date(subscription.starts_at)
        : startsAt;

    const otherActive = await Subscription.findAll({
      where: {
        company_id: subscription.company_id,
        status: "active",
      },

      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    for (const oldSubscription of otherActive) {
      if (String(oldSubscription.id) !== String(subscription.id)) {
        await oldSubscription.update({ status: "expired" }, { transaction });
      }
    }

    await payment.update(
      {
        status: "paid",
        provider_payment_id: payuId ? String(payuId) : null,
        payment_method: method || null,
      },
      { transaction },
    );

    await subscription.update(
      {
        status: "active",
        starts_at: subscriptionStartAt,
        ends_at: endsAt,
        renewal_reminder_sent_for: null,
      },
      { transaction },
    );

    await ensureInvoiceForPayment(payment, transaction);

    await subscriptionEmailEventService.queueSubscriptionRenewedEmail(
      subscription,
      payment.id,
      transaction,
    );

    await transaction.commit();

    return {
      status: "active",
      startsAt: subscriptionStartAt,
      endsAt,
    };
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }

    throw error;
  }
}

/* =====================================================
   MARK PAYMENT AS FAILED
===================================================== */

async function markPaymentFailed(paymentId) {
  const transaction = await sequelize.transaction();

  try {
    const payment = await Payment.findByPk(paymentId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!payment) {
      throw new Error("Payment record not found.");
    }

    if (payment.status !== "paid") {
      await payment.update({ status: "failed" }, { transaction });
    }

    await transaction.commit();

    return true;
  } catch (error) {
    if (!transaction.finished) {
      await transaction.rollback();
    }

    throw error;
  }
}

/* =====================================================
   HANDLE PAYU CALLBACK
===================================================== */

async function handlePayuCallback(body = {}) {
  const config = payuConfig();

  if (!body.txnid || !body.hash || !body.status) {
    console.warn("PayU callback is missing required fields.");

    return { status: "invalid" };
  }

  const expectedHash = responseHash(config, body);

  if (!safeEqual(expectedHash, body.hash)) {
    console.warn("PayU callback hash mismatch:", body.txnid);

    return { status: "invalid" };
  }

  const payment = await Payment.findOne({
    where: {
      provider: "payu",
      provider_order_id: String(body.txnid),
    },
  });

  if (
    !payment ||
    body.key !== config.key ||
    !amountsMatch(body.amount, payment.amount)
  ) {
    console.warn("PayU callback does not match payment records:", body.txnid);

    return { status: "invalid" };
  }

  if (payment.status === "paid") {
    return { status: "success" };
  }

  const remote = await verifyWithPayu(config, payment.provider_order_id);

  if (!remote) {
    return { status: "pending" };
  }

  if (remote.status === "success") {
    if (!amountsMatch(remote.amount, payment.amount)) {
      console.error("PayU verified amount mismatch:", body.txnid);

      return { status: "verification_error" };
    }

    await activatePayment(
      payment.id,
      remote.payuId || body.mihpayid,
      remote.method || body.mode,
    );

    return { status: "success" };
  }

  if (
    ["failure", "failed", "usercancelled", "cancelled"].includes(remote.status)
  ) {
    await markPaymentFailed(payment.id);

    return { status: "failed" };
  }

  return { status: "pending" };
}

/* =====================================================
   GET PAYMENT STATUS
===================================================== */

const FAILURE_STATUSES = new Set([
  "failure",
  "failed",
  "usercancelled",
  "cancelled",
]);

async function getPayuPaymentStatus(userId, txnid) {
  const config = payuConfig();

  const user = await User.findByPk(userId);

  if (!user || !user.company_id) {
    throw createError("Your account is not connected to a company.", 403);
  }

  const payment = await Payment.findOne({
    where: {
      provider: "payu",
      provider_order_id: String(txnid),
      company_id: user.company_id,
    },
  });

  if (!payment) {
    throw createError("Transaction not found.", 404);
  }

  if (payment.status === "paid") {
    return { status: "success" };
  }

  let remote;

  try {
    remote = await verifyWithPayu(config, payment.provider_order_id);
  } catch (error) {
    console.error("PayU verify_payment failed:", error.message);

    return {
      status: "initiated",
      message: "Unable to verify payment right now.",
    };
  }

  if (!remote) {
    return { status: "initiated" };
  }

  if (remote.status === "success") {
    if (!amountsMatch(remote.amount, payment.amount)) {
      console.error("PayU amount mismatch:", txnid);

      return {
        status: "verification_error",
        message: "The verified payment amount does not match the order.",
      };
    }

    await activatePayment(payment.id, remote.payuId, remote.method);

    return { status: "success" };
  }

  if (remote.status === "pending") {
    return { status: "pending" };
  }

  if (FAILURE_STATUSES.has(remote.status)) {
    await markPaymentFailed(payment.id);

    return {
      status: "failed",
      message:
        remote.message && remote.message !== "No Error"
          ? remote.message
          : "Payment was not successful.",
    };
  }

  return { status: "initiated" };
}

/* =====================================================
   EXPORTS
===================================================== */

module.exports = {
  createPayuOrder,
  handlePayuCallback,
  getPayuPaymentStatus,
};
