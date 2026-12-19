const sequelize = require("../config/database");

const User = require("../models/User");
const Company = require("../models/Company");
const Plan = require("../models/Plan");
const Subscription = require("../models/Subscription");
const Payment = require("../models/Payment");
const Invoice = require("../models/Invoice");

const { ensureInvoiceForPayment } = require("./paymentUtils");

// Retrieve company billing history
async function getBillingHistory(userId) {
  const user = await User.findByPk(userId);

  if (!user || user.role !== "recruiter" || !user.company_id) {
    const error = new Error("Recruiter account must be linked to a company.");

    error.status = 403;
    throw error;
  }

  const company = await Company.findByPk(user.company_id, {
    attributes: ["id", "name", "email", "location"],
  });

  async function loadPayments() {
    return Payment.findAll({
      where: {
        company_id: user.company_id,
      },

      attributes: [
        "id",
        "subscription_id",
        "provider",
        "provider_order_id",
        "provider_payment_id",
        "amount",
        "currency",
        "status",
        "payment_method",
        "receipt_url",
        "created_at",
      ],

      include: [
        {
          model: Subscription,
          as: "subscription",
          attributes: ["id", "plan_id", "status", "starts_at", "ends_at"],

          include: [
            {
              model: Plan,
              as: "plan",
              attributes: ["id", "name", "billing_cycle"],
            },
          ],
        },

        {
          model: Invoice,
          as: "invoices",
          attributes: [
            "id",
            "invoice_number",
            "amount",
            "currency",
            "status",
            "issued_at",
            "pdf_url",
          ],
        },
      ],

      order: [["created_at", "DESC"]],
    });
  }

  let payments = await loadPayments();

  let createdMissingInvoice = false;

  // Generate missing invoices for previously paid payments
  for (const payment of payments) {
    const invoices = payment.invoices || [];

    if (payment.status === "paid" && invoices.length === 0) {
      const transaction = await sequelize.transaction();

      try {
        const lockedPayment = await Payment.findByPk(payment.id, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });

        if (lockedPayment && lockedPayment.status === "paid") {
          await ensureInvoiceForPayment(lockedPayment, transaction);

          createdMissingInvoice = true;
        }

        await transaction.commit();
      } catch (error) {
        await transaction.rollback();
        throw error;
      }
    }
  }

  if (createdMissingInvoice) {
    payments = await loadPayments();
  }

  return {
    company: company ? company.toJSON() : null,

    payments: payments.map((payment) => payment.toJSON()),
  };
}

module.exports = {
  getBillingHistory,
};
