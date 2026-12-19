const crypto = require("crypto");
const Invoice = require("../models/Invoice");

/* =====================================================
   CALCULATE SUBSCRIPTION EXPIRY
===================================================== */

function calculateSubscriptionExpiry(date, billingCycle) {
  const result = new Date(date);

  if (Number.isNaN(result.getTime())) {
    throw new Error("Invalid subscription start date.");
  }

  let monthsToAdd;

  switch (billingCycle) {
    case "monthly":
      monthsToAdd = 1;
      break;

    case "yearly":
      monthsToAdd = 12;
      break;

    default:
      throw new Error("Unsupported subscription billing cycle.");
  }

  // Preserve the original day where possible.
  // Example: January 31 + one month = February 28/29.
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

/* =====================================================
   ENSURE INVOICE FOR SUCCESSFUL PAYMENT
===================================================== */

async function ensureInvoiceForPayment(payment, transaction) {
  if (!payment || !payment.id) {
    throw new Error("Valid payment information is required.");
  }

  if (!transaction) {
    throw new Error("Database transaction is required for invoice creation.");
  }

  // Check whether an invoice already exists.
  const existingInvoice = await Invoice.findOne({
    where: {
      payment_id: payment.id,
    },
    transaction,
    lock: transaction.LOCK.UPDATE,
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

/* =====================================================
   EXPORTS
===================================================== */

module.exports = {
  calculateSubscriptionExpiry,
  ensureInvoiceForPayment,
};
