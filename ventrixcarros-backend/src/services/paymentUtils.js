const crypto = require("crypto");
const Invoice = require("../models/Invoice");

// Calculate subscription expiry based on billing cycle
function calculateSubscriptionExpiry(date, billingCycle) {
  const result = new Date(date);

  if (Number.isNaN(result.getTime())) {
    throw new Error("Invalid subscription start date.");
  }

  let monthsToAdd;

  if (billingCycle === "monthly") {
    monthsToAdd = 1;
  } else if (billingCycle === "yearly") {
    monthsToAdd = 12;
  } else {
    throw new Error("Unsupported subscription billing cycle.");
  }

  const originalDay = result.getDate();

  result.setDate(1);
  result.setMonth(result.getMonth() + monthsToAdd);

  const lastDayOfTargetMonth = new Date(
    result.getFullYear(),
    result.getMonth() + 1,
    0,
  ).getDate();

  result.setDate(Math.min(originalDay, lastDayOfTargetMonth));

  return result;
}

// Generate invoice for successful payment
async function ensureInvoiceForPayment(payment, transaction) {
  const existingInvoice = await Invoice.findOne({
    where: {
      payment_id: payment.id,
    },
    transaction,
  });

  if (existingInvoice) {
    return existingInvoice;
  }

  const invoiceNumber = [
    "VC",
    payment.company_id,
    Date.now(),
    crypto.randomBytes(3).toString("hex").toUpperCase(),
  ].join("-");

  return Invoice.create(
    {
      company_id: payment.company_id,
      subscription_id: payment.subscription_id,
      payment_id: payment.id,
      invoice_number: invoiceNumber,
      amount: payment.amount,
      currency: payment.currency,
      status: "paid",
      issued_at: new Date(),
      due_date: null,
      pdf_url: null,
    },
    { transaction },
  );
}

module.exports = {
  calculateSubscriptionExpiry,
  ensureInvoiceForPayment,
};
