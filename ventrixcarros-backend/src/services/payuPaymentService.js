/**
 * PayU hosted checkout, built on your existing models.
 * Uses the same Payment / Subscription / Invoice tables as the old Razorpay flow:
 *   Payment.provider            = "payu"
 *   Payment.provider_order_id   = our txnid
 *   Payment.provider_payment_id = PayU's mihpayid
 *
 * REQUIRED one-line change in paymentService.js: add ensureInvoiceForPayment
 * to its module.exports (calculateSubscriptionExpiry is already exported).
 */

const crypto = require("crypto");
const sequelize = require("../config/database");

const User = require("../models/User");
const Company = require("../models/Company");
const Plan = require("../models/Plan");
const { priceForCompany } = require("./companyPriceService");
const Subscription = require("../models/Subscription");
const Payment = require("../models/Payment");

const subscriptionEmailEventService = require("./subscriptionEmailEventService");
const {
  calculateSubscriptionExpiry,
  ensureInvoiceForPayment,
} = require("./paymentUtils");

/* ---------- config ---------- */

function payuConfig() {
  const key = process.env.PAYU_KEY;
  const salt = process.env.PAYU_SALT;
  const callbackUrl = process.env.PAYU_CALLBACK_URL;
  const isProd = process.env.PAYU_ENV === "production";

  if (!key || !salt || !callbackUrl) {
    const error = new Error("Online payments are not configured.");
    error.status = 503;
    throw error;
  }

  return {
    key,
    salt,
    callbackUrl,
    action: isProd
      ? "https://secure.payu.in/_payment"
      : "https://test.payu.in/_payment",
    verifyUrl: isProd
      ? "https://info.payu.in/merchant/postservice.php?form=2"
      : "https://test.payu.in/merchant/postservice.php?form=2",
  };
}

/* ---------- hashing ---------- */

const sha512 = (text) =>
  crypto.createHash("sha512").update(text, "utf8").digest("hex");

// key|txnid|amount|productinfo|firstname|email|udf1..udf5||||||SALT
// No udf fields are used, so the 10 slots between email and SALT are empty.
function requestHash(config, { txnid, amount, productinfo, firstname, email }) {
  return sha512(
    [
      config.key,
      txnid,
      amount,
      productinfo,
      firstname,
      email,
      ...Array(10).fill(""),
      config.salt,
    ].join("|"),
  );
}

// SALT|status||||||udf5|udf4|udf3|udf2|udf1|email|firstname|productinfo|amount|txnid|key
// With additional_charges: additional_charges|SALT|status|...
function responseHash(config, body) {
  const parts = [
    config.salt,
    body.status,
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
    body.email,
    body.firstname,
    body.productinfo,
    body.amount,
    body.txnid,
    config.key,
  ];

  if (body.additional_charges) parts.unshift(body.additional_charges);

  return sha512(parts.join("|"));
}

function safeEqual(a, b) {
  const bufA = Buffer.from(String(a));
  const bufB = Buffer.from(String(b));
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

/* ---------- PayU verify_payment API ---------- */

// Hash: sha512(key|command|var1|salt)
// Check the response shape against a real test response before going live.
async function verifyWithPayu(config, txnid) {
  const command = "verify_payment";
  const hash = sha512([config.key, command, txnid, config.salt].join("|"));

  const response = await fetch(config.verifyUrl, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ key: config.key, command, var1: txnid, hash }),
  });

  const data = await response.json();
  const details =
    data && data.transaction_details && data.transaction_details[txnid];

  if (!details) return null; // PayU has no record: the customer never reached PayU

  return {
    status: String(details.status || "").toLowerCase(),
    amount: details.amt,
    payuId: details.mihpayid,
    method: details.mode,
    message: details.error_Message || null,
  };
}

/* ---------- 1. create the order ---------- */

async function createPayuOrder(userId, planId, customer = {}) {
  const config = payuConfig();

  const user = await User.findByPk(userId);

  if (!user || !user.company_id) {
    throw new Error("Your account is not connected to a company.");
  }

  const company = await Company.findByPk(user.company_id);

  if (!company) {
    throw new Error("Company not found.");
  }

  const plan = await Plan.findOne({
    where: { id: planId, is_active: true },
  });

  if (!plan) {
    throw new Error("Active plan not found.");
  }

  if (plan.currency !== "INR") {
    throw new Error("PayU payments support INR plans only.");
  }

  const price = await priceForCompany(company.id, plan);

  if (!Number.isFinite(price) || price <= 0) {
    throw new Error("The plan price is invalid.");
  }

  // The amount always comes from the database, never from the browser
  const amount = price.toFixed(2);
  const txnid = "VC" + crypto.randomBytes(8).toString("hex");
  const productinfo = `${plan.name} plan`;

  const firstname =
    String(customer.name || user.name || "Customer")
      .replace(/[^a-zA-Z0-9 ]/g, "")
      .trim()
      .slice(0, 60) || "Customer";

  const email = String(customer.email || user.email || "");
  const phone = String(customer.phone || "")
    .replace(/\D/g, "")
    .slice(-10);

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
      subscription = await Subscription.create(
        {
          company_id: company.id,
          plan_id: plan.id,
          status: "pending",
          starts_at: null,
          ends_at: null,
          auto_renew: false,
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
        amount: price,
        currency: plan.currency,
        status: "pending",
      },
      { transaction },
    );

    await transaction.commit();
  } catch (error) {
    await transaction.rollback();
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
      hash: requestHash(config, {
        txnid,
        amount,
        productinfo,
        firstname,
        email,
      }),
    },
  };
}

/* ---------- activate a paid payment (safe to call more than once) ---------- */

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
      throw new Error(
        "Payment and subscription company ownership do not match.",
      );
    }

    // Already processed (callback and status check can race): just make sure the invoice exists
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

    // Extend from the existing expiry if the subscription is still active
    const startsAt = stillActive ? new Date(subscription.ends_at) : now;

    const plan = await Plan.findByPk(subscription.plan_id, { transaction });

    if (!plan) {
      throw new Error("Subscription plan not found.");
    }

    const endsAt = calculateSubscriptionExpiry(startsAt, plan.billing_cycle);

    // Keep the original start date during an uninterrupted renewal
    const subscriptionStartAt =
      stillActive && subscription.starts_at
        ? new Date(subscription.starts_at)
        : startsAt;

    // Expire the company's other active subscriptions when switching plans
    const otherActive = await Subscription.findAll({
      where: { company_id: subscription.company_id, status: "active" },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    for (const old of otherActive) {
      if (old.id !== subscription.id) {
        await old.update({ status: "expired" }, { transaction });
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

    return { status: "active", startsAt: subscriptionStartAt, endsAt };
  } catch (error) {
    await transaction.rollback();
    throw error;
  }
}

/* ---------- 2. PayU posts the result to surl / furl ---------- */

async function handlePayuCallback(body = {}) {
  const config = payuConfig();

  // Reject anything PayU did not sign
  if (
    !safeEqual(
      responseHash(config, body),
      String(body.hash || "").toLowerCase(),
    )
  ) {
    console.warn("PayU callback hash mismatch for", body.txnid);
    return; // the status check will reconcile directly with PayU
  }

  const payment = await Payment.findOne({
    where: { provider: "payu", provider_order_id: String(body.txnid || "") },
  });

  if (
    !payment ||
    body.key !== config.key ||
    Number(body.amount) !== Number(payment.amount)
  ) {
    console.warn("PayU callback does not match our records:", body.txnid);
    return;
  }

  // Only a signed, matching success activates the plan.
  // Failures and pending payments are left to the status check, which asks PayU.
  if (body.status === "success") {
    await activatePayment(payment.id, body.mihpayid, body.mode);
  }
}

/* ---------- 3. the front end asks for the final result ---------- */

const FAILURE_STATUSES = new Set(["failure", "failed", "usercancelled"]);

async function getPayuPaymentStatus(userId, txnid) {
  const config = payuConfig();

  const user = await User.findByPk(userId);

  if (!user || !user.company_id) {
    const error = new Error("Your account is not connected to a company.");
    error.status = 403;
    throw error;
  }

  const payment = await Payment.findOne({
    where: {
      provider: "payu",
      provider_order_id: String(txnid),
      company_id: user.company_id, // a company can only see its own payments
    },
  });

  if (!payment) {
    const error = new Error("Transaction not found.");
    error.status = 404;
    throw error;
  }

  if (payment.status === "paid") return { status: "success" };

  // Not final yet: ask PayU directly
  let remote = null;
  try {
    remote = await verifyWithPayu(config, payment.provider_order_id);
  } catch (error) {
    console.error("PayU verify_payment failed:", error);
  }

  if (!remote) return { status: "initiated" };

  if (remote.status === "success") {
    if (Number(remote.amount) !== Number(payment.amount)) {
      console.error("PayU amount mismatch for", txnid);
      return {
        status: "failed",
        message:
          "The paid amount did not match the order. Please contact support.",
      };
    }

    await activatePayment(payment.id, remote.payuId, remote.method);
    return { status: "success" };
  }

  if (remote.status === "pending") return { status: "pending" };

  if (FAILURE_STATUSES.has(remote.status)) {
    return {
      status: "failed",
      message:
        remote.message && remote.message !== "No Error"
          ? remote.message
          : undefined,
    };
  }

  return { status: "initiated" };
}

module.exports = {
  createPayuOrder,
  handlePayuCallback,
  getPayuPaymentStatus,
};
