import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { planHasLaunchOffer, planHasOffer, offerDeadline, offerEndLabel } from "../../../utils/launchOffer";
import { trackEvent } from "../../../utils/metaPixel";
import { motion, useReducedMotion } from "framer-motion";
import {
  Check,
  CircleAlert,
  CreditCard,
  Download,
  Briefcase,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  UsersRound,
  X,
} from "lucide-react";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  window.APP_CONFIG?.API_BASE_URL ||
  "http://localhost:5000/api"
).replace(/\/+$/, "");

function formatMoney(amount, currency = "INR") {
  const value = Number(amount);

  return Number.isFinite(value)
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency,
      }).format(value)
    : "Price unavailable";
}

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

function csvCell(value) {
  let text = String(value ?? "");

  // Prevent spreadsheet formulas from executing.
  if (/^[=+\-@\t\r]/.test(text)) {
    text = "'" + text;
  }

  return `"${text.replace(/"/g, '""')}"`;
}

function downloadFile(contents, fileName, mimeType) {
  const blob = new Blob([contents], { type: mimeType });
  const fileUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = fileUrl;
  link.download = fileName;
  link.style.display = "none";

  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => {
    URL.revokeObjectURL(fileUrl);
  }, 1000);
}

function escapeHTML(value) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;",
  };

  return String(value ?? "").replace(/[&<>"']/g, (character) => map[character]);
}

// Razorpay's checkout script, loaded the first time someone pays
let razorpayScriptPromise = null;

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();

  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://checkout.razorpay.com/v1/checkout.js";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        razorpayScriptPromise = null;
        script.remove();
        reject(
          new Error(
            "Razorpay Checkout did not load. Check your internet connection and try again.",
          ),
        );
      };
      document.body.appendChild(script);
    });
  }

  return razorpayScriptPromise;
}

// Says how close the plan is to ending, in words, during its final week.
function planEndsSoonText(endsAt) {
  const end = new Date(endsAt).getTime();
  if (Number.isNaN(end) || end <= Date.now()) return "";
  const days = Math.ceil((end - Date.now()) / 86400000);
  if (days <= 1) return " Your plan ends today. Renew now to keep your jobs live.";
  if (days <= 7) return ` Only ${days} days left. Renew now to keep your jobs live.`;
  return "";
}

function SubscriptionContent() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const [availablePlans, setAvailablePlans] = useState([]);
  const [currentSubscription, setCurrentSubscription] = useState(null);
  const [billingHistory, setBillingHistory] = useState([]);
  const [billingCompany, setBillingCompany] = useState(null);

  const [activeJobs, setActiveJobs] = useState("—");
  const [loading, setLoading] = useState(true);
  const [pageMessage, setPageMessage] = useState(null);

  const [paymentLoading, setPaymentLoading] = useState(false);
  const [processingPlanId, setProcessingPlanId] = useState(null);


  const token = localStorage.getItem("ventrixcarrosToken");

  const apiRequest = useCallback(
    async (path, options = {}) => {
      if (!API_BASE_URL) {
        throw new Error("VITE_API_BASE_URL is missing from the frontend environment.");
      }

      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${token}`,
          ...(options.headers || {}),
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        localStorage.removeItem("ventrixcarrosToken");
        localStorage.removeItem("ventrixcarrosUser");
        navigate("/login", { replace: true });

        throw new Error("Your login session expired. Please log in again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "The request could not be completed.");
      }

      return data;
    },
    [token, navigate],
  );

  const showPageMessage = useCallback((message, type = "error") => {
    setPageMessage({ message, type });
  }, []);

  // =========================================
  // LOAD SUBSCRIPTION DATA
  // =========================================

  const loadPlans = useCallback(async () => {
    const data = await apiRequest("/plans");

    setAvailablePlans(Array.isArray(data.plans) ? data.plans : []);
  }, [apiRequest]);

  const loadCurrentSubscription = useCallback(async () => {
    const data = await apiRequest("/subscriptions/current");

    setCurrentSubscription(data.subscription || null);
  }, [apiRequest]);

  const loadActiveJobCount = useCallback(async () => {
    try {
      const data = await apiRequest("/dashboard/summary");

      setActiveJobs(Number(data.stats?.activeJobs) || 0);
    } catch (error) {
      console.warn("Could not load job usage:", error.message);
    }
  }, [apiRequest]);

  const loadBillingHistory = useCallback(async () => {
    const data = await apiRequest("/payments/history");

    setBillingHistory(Array.isArray(data.payments) ? data.payments : []);

    setBillingCompany(data.company || null);
  }, [apiRequest]);

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    let cancelled = false;

    async function loadPage() {
      setLoading(true);

      const results = await Promise.allSettled([
        loadPlans(),
        loadCurrentSubscription(),
        loadActiveJobCount(),
        loadBillingHistory(),
      ]);

      if (cancelled) return;

      const errors = results
        .filter((result) => result.status === "rejected")
        .map((result) => result.reason);

      if (errors.length > 0) {
        console.error("Subscription loading errors:", errors);

        showPageMessage(
          errors[0]?.message || "Could not load subscription information.",
        );
      }

      setLoading(false);
    }

    loadPage();

    return () => {
      cancelled = true;
    };
  }, [
    token,
    navigate,
    loadPlans,
    loadCurrentSubscription,
    loadActiveJobCount,
    loadBillingHistory,
    showPageMessage,
  ]);

  // =========================================
  // CURRENT SUBSCRIPTION
  // =========================================

  const currentPlan = currentSubscription?.plan || null;

  const currentPlanId = currentSubscription?.plan_id;

  const isSubscriptionActive =
    currentSubscription?.status === "active" &&
    currentSubscription?.starts_at &&
    currentSubscription?.ends_at &&
    new Date(currentSubscription.starts_at).getTime() <= Date.now() &&
    new Date(currentSubscription.ends_at).getTime() > Date.now();

  const jobLimit = Number(currentPlan?.max_active_jobs);
  const teamLimit = Number(currentPlan?.max_users);

  const jobLimitText = !currentPlan
    ? "Subscribe to activate jobs"
    : jobLimit === -1
      ? "Unlimited active jobs on this plan"
      : `Plan limit: ${Number.isFinite(jobLimit) ? jobLimit : "—"} active jobs`;

  const teamLimitText = !currentPlan
    ? "No active plan"
    : teamLimit === -1
      ? "Unlimited"
      : Number.isFinite(teamLimit)
        ? String(teamLimit)
        : "—";

  const subscriptionDetails = currentPlan
    ? `Active from ${formatDate(
        currentSubscription.starts_at,
      )} until ${formatDate(currentSubscription.ends_at)}.${planEndsSoonText(currentSubscription.ends_at)}`
    : "Choose a plan below. It turns on as soon as your payment is confirmed.";

  const subscriptionSubtitle = currentPlan
    ? "Your current plan and what it includes."
    : "No active subscription found for your company.";

  const subscribeToPlan = async (planId) => {
    if (paymentLoading) return;

    setPaymentLoading(true);
    setProcessingPlanId(Number(planId));
    setPageMessage(null);

    // Launch offer: the plan is free, so activate it without checkout.
    const offerPlan = availablePlans.find(
      (item) => Number(item.id) === Number(planId) && planHasLaunchOffer(item),
    );
    // The plan is free right now and already active: there is nothing to pay.
    if (offerPlan && isSubscriptionActive) {
      const until = offerEndLabel(offerPlan);
      showPageMessage(
        `This plan is free during the launch offer${until ? ` until ${until}` : ""}, so there is nothing to pay now. You can renew once the offer ends.`,
        "success",
      );
      setPaymentLoading(false);
      setProcessingPlanId(null);
      return;
    }

    if (offerPlan && !isSubscriptionActive) {
      try {
        const data = await apiRequest("/payments/launch-offer/activate", {
          method: "POST",
          body: JSON.stringify({ planId: Number(planId) }),
        });
        const subscriptionData = await apiRequest("/subscriptions/current", {
          cache: "no-store",
        });
        setCurrentSubscription(subscriptionData.subscription || null);
        // Meta needs a value above 0, so send the plan's normal price.
        const planValue = Number(offerPlan.price) > 0 ? Number(offerPlan.price) : 1;
        trackEvent("StartTrial", {
          value: planValue,
          predicted_ltv: planValue,
          currency: offerPlan.currency || "INR",
          content_name: offerPlan.name,
        });
        sessionStorage.removeItem("ventrixcarrosOnboardingStep");
        sessionStorage.removeItem("ventrixcarrosPendingSignup");
        showPageMessage(
          `${data.message || "Launch offer applied."} Redirecting to Dashboard...`,
          "success",
        );
        window.setTimeout(() => navigate("/dashboard", { replace: true }), 1500);
      } catch (error) {
        showPageMessage(error.message || "Could not apply the launch offer.");
      } finally {
        setPaymentLoading(false);
        setProcessingPlanId(null);
      }
      return;
    }

    try {
      const [result] = await Promise.all([
        apiRequest("/payments/razorpay/create-order", {
          method: "POST",
          body: JSON.stringify({
            planId: Number(planId),
          }),
        }),
        loadRazorpayScript(),
      ]);

      const order = {
        orderId: result.order_id,
        keyId: result.key_id,
        amount: result.amount,
        currency: result.currency,
        planName: result.plan_name,
      };

      if (!order.orderId || !order.keyId) {
        throw new Error(
          "We couldn't start the Razorpay payment. Please try again.",
        );
      }

      const checkoutOptions = {
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Ventrix Hire",
        description: `${order.planName} subscription`,
        order_id: order.orderId,

        handler: async (paymentResponse) => {
          showPageMessage(
            "Payment received. Verifying it securely...",
            "success",
          );

          try {
            await apiRequest("/payments/razorpay/verify", {
              method: "POST",
              body: JSON.stringify({
                razorpay_order_id: paymentResponse.razorpay_order_id,
                razorpay_payment_id: paymentResponse.razorpay_payment_id,
                razorpay_signature: paymentResponse.razorpay_signature,
              }),
            });

            sessionStorage.removeItem("ventrixcarrosOnboardingStep");

            sessionStorage.removeItem("ventrixcarrosPendingSignup");

            const subscriptionData = await apiRequest(
              "/subscriptions/current",
              { cache: "no-store" },
            );

            const subscription = subscriptionData.subscription;

            const now = Date.now();

            const isActive =
              subscription &&
              subscription.status === "active" &&
              new Date(subscription.starts_at).getTime() <= now &&
              new Date(subscription.ends_at).getTime() > now;

            if (!isActive) {
              showPageMessage(
                "Payment verified, but subscription activation is pending. Please refresh the page.",
              );
              return;
            }

            setCurrentSubscription(subscription);
            trackEvent("Purchase", {
              value: Number(order.amount) / 100 || 0,
              currency: order.currency || "INR",
              content_name: order.planName,
            });

            showPageMessage(
              "Subscription activated successfully. Redirecting to Dashboard...",
              "success",
            );

            window.setTimeout(() => {
              navigate("/dashboard", { replace: true });
            }, 1500);
          } catch (error) {
            showPageMessage(
              error.message ||
                "Payment verification failed. Contact support before trying to pay again.",
            );
          } finally {
            setPaymentLoading(false);
            setProcessingPlanId(null);
          }
        },

        theme: {
          color: "#2c83f8",
        },

        modal: {
          ondismiss: () => {
            setPaymentLoading(false);
            setProcessingPlanId(null);
          },
        },
      };

      const checkout = new window.Razorpay(checkoutOptions);

      checkout.on("payment.failed", (event) => {
        showPageMessage(
          event.error?.description ||
            "Payment failed. Your subscription was not activated.",
        );

        setPaymentLoading(false);
        setProcessingPlanId(null);
      });

      checkout.open();
    } catch (error) {
      showPageMessage(
        error.message ||
          "We couldn't start the payment. Check your internet connection and try again.",
      );

      setPaymentLoading(false);
      setProcessingPlanId(null);
    }
  };

  // =========================================
  // BILLING HISTORY EXPORT
  // =========================================

  const exportBillingHistory = () => {
    if (!billingHistory.length) {
      showPageMessage("There are no billing records to export yet.");
      return;
    }

    const rows = [
      [
        "Date",
        "Invoice number",
        "Plan",
        "Amount",
        "Currency",
        "Status",
        "Payment provider",
        "Payment method",
      ],

      ...billingHistory.map((payment) => {
        const invoice = Array.isArray(payment.invoices)
          ? payment.invoices[0]
          : null;

        const plan = payment.subscription?.plan;

        return [
          formatDate(payment.created_at),
          invoice?.invoice_number || "",
          plan?.name || "Subscription plan",
          payment.amount,
          payment.currency,
          payment.status,
          payment.provider,
          payment.payment_method,
        ];
      }),
    ];

    const csv =
      "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

    downloadFile(
      csv,
      "ventrixhire-billing-history.csv",
      "text/csv;charset=utf-8",
    );

    showPageMessage("Billing history exported successfully.", "success");
  };

  // =========================================
  // DOWNLOAD INVOICE
  // =========================================

  const downloadInvoice = (paymentId) => {
    const payment = billingHistory.find(
      (item) => Number(item.id) === Number(paymentId),
    );

    if (!payment) {
      showPageMessage("No payment record is available yet.");
      return;
    }

    const invoice = Array.isArray(payment.invoices)
      ? payment.invoices[0]
      : null;

    if (!invoice) {
      showPageMessage("An invoice has not been issued for this payment yet.");
      return;
    }

    const invoiceNumber = String(invoice.invoice_number || "");

    const companyName = billingCompany?.name || "Company";

    const plan = payment.subscription?.plan?.name || "Subscription plan";

    const amount = formatMoney(payment.amount, payment.currency || "INR");

    const invoiceHtml = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>VentrixHire Invoice</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: Arial, sans-serif;
      max-width: 700px;
      margin: 40px auto;
      padding: 20px;
      color: #172033;
    }
    h1 { color: #274cdc; }
    .row {
      display: flex;
      justify-content: space-between;
      gap: 20px;
      padding: 12px 0;
      border-bottom: 1px solid #d7dbe3;
    }
    button {
      padding: 10px 16px;
      border: 0;
      border-radius: 8px;
      background: #274cdc;
      color: white;
      cursor: pointer;
    }
    @media print {
      button { display: none; }
    }
  </style>
</head>
<body>
  <button onclick="window.print()">Print / Save as PDF</button>
  <h1>VentrixHire Invoice</h1>
  <p>Invoice number: ${escapeHTML(invoiceNumber)}</p>
  <p>Issued: ${escapeHTML(
    formatDate(invoice.issued_at || payment.created_at),
  )}</p>
  <div class="row"><span>Company</span><strong>${escapeHTML(companyName)}</strong></div>
  <div class="row"><span>Plan</span><strong>${escapeHTML(plan)}</strong></div>
  <div class="row"><span>Payment status</span><strong>${escapeHTML(payment.status || "—")}</strong></div>
  <div class="row"><span>Payment reference</span><strong>${escapeHTML(payment.provider_payment_id || payment.provider_order_id || "—")}</strong></div>
  <div class="row"><span>Total</span><strong>${escapeHTML(amount)}</strong></div>
</body>
</html>`;

    downloadFile(
      invoiceHtml,
      `ventrixhire-invoice-${payment.id}.html`,
      "text/html;charset=utf-8",
    );
  };

  // =========================================
  // DOWNLOAD LATEST AVAILABLE INVOICE
  // =========================================

  const downloadLatestInvoice = () => {
    const payment =
      billingHistory.find(
        (item) => String(item.status).toLowerCase() === "paid",
      ) || billingHistory[0];

    if (!payment) {
      showPageMessage(
        "No payment record is available yet. Complete a payment first.",
      );
      return;
    }

    downloadInvoice(payment.id);
  };

  // =========================================
  // RENDER
  // =========================================

  return (
    <motion.main
      className="subscription-page"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.35,
        ease: "easeOut",
      }}
    >
      <div className="page-wrap">
        <div className="container">
          {/* PAGE HEADER */}

          <div className="page-head reveal-up">
            <div>
              <h1 className="page-title-large">Subscription</h1>

              <p className="page-sub">
                View your plan and securely complete payment with Razorpay.
              </p>
            </div>

            <div className="actions-right">
              <button
                className="btn btn-outline"
                type="button"
                onClick={downloadLatestInvoice}
              >
                <Download aria-hidden="true" />
                Download invoice
              </button>

              <button
                className="btn btn-primary"
                type="button"
                onClick={() =>
                  showPageMessage(
                    "Please contact your VentrixHire administrator for support.",
                    "success",
                  )
                }
              >
                <MessageCircle aria-hidden="true" />
                Contact support
              </button>
            </div>
          </div>

          {/* PAGE MESSAGE */}

          {pageMessage && (
            <div
              className={`subscription-message ${
                pageMessage.type === "success"
                  ? "message-success"
                  : "message-error"
              }`}
              role="status"
            >
              <span>
                {pageMessage.type === "success" ? (
                  <Check aria-hidden="true" />
                ) : (
                  <CircleAlert aria-hidden="true" />
                )}
              </span>

              <p>{pageMessage.message}</p>

              <button
                type="button"
                onClick={() => setPageMessage(null)}
                aria-label="Dismiss message"
              >
                <X aria-hidden="true" />
              </button>
            </div>
          )}

          <div className="section-grid">
            {/* LEFT COLUMN */}

            <div>
              {/* CURRENT PLAN */}

              <section className="panel reveal-up delay-1">
                <div className="panel-head">
                  <div>
                    <div className="panel-title">Current plan</div>

                    <div className="panel-sub">
                      {loading
                        ? "Checking your subscription..."
                        : subscriptionSubtitle}
                    </div>
                  </div>

                  <span
                    className={`plan-badge ${
                      isSubscriptionActive
                        ? "plan-badge-active"
                        : "plan-badge-inactive"
                    }`}
                  >
                    {loading
                      ? "Checking..."
                      : currentPlan
                        ? currentSubscription?.status || "Active"
                        : "No active plan"}
                  </span>
                </div>

                <div className="plan-summary">
                  <div>
                    <div className="plan-name">
                      {loading
                        ? "Loading plan..."
                        : currentPlan
                          ? `${currentPlan.name} — ${formatMoney(
                              currentPlan.price,
                              currentPlan.currency,
                            )}/${currentPlan.billing_cycle === "yearly" ? "year" : "month"}`
                          : "No active subscription"}
                    </div>

                    <div className="plan-desc">
                      {loading
                        ? "Loading subscription details..."
                        : subscriptionDetails}
                    </div>
                  </div>

                  <div className="actions-right">
                    {currentPlan && (
                      <button
                        className="btn btn-outline"
                        type="button"
                        disabled={paymentLoading}
                        onClick={() => subscribeToPlan(currentPlan.id)}
                      >
                        {paymentLoading &&
                        processingPlanId === Number(currentPlan.id)
                          ? "Preparing..."
                          : "Renew Now"}
                      </button>
                    )}
                  </div>
                </div>

                {/* USAGE */}

                <div className="usage-row">
                  <div className="usage-card">
                    <div className="usage-top">
                      <div className="usage-label">Active jobs</div>
                      <span className="usage-icon">
                        <Briefcase aria-hidden="true" />
                      </span>
                    </div>

                    <div className="usage-value">{activeJobs}</div>

                    <div className="usage-sub">{jobLimitText}</div>
                  </div>

                  <div className="usage-card">
                    <div className="usage-top">
                      <div className="usage-label">AI screenings</div>
                      <span className="usage-icon usage-icon-violet">
                        <Sparkles aria-hidden="true" />
                      </span>
                    </div>

                    <div className="usage-value">—</div>

                    <div className="usage-sub">
                      Usage count coming soon
                    </div>
                  </div>

                  <div className="usage-card">
                    <div className="usage-top">
                      <div className="usage-label">Team members</div>
                      <span className="usage-icon usage-icon-teal">
                        <UsersRound aria-hidden="true" />
                      </span>
                    </div>

                    <div className="usage-value">{teamLimitText}</div>

                    <div className="usage-sub">Plan seat limit</div>
                  </div>
                </div>
              </section>

              {/* AVAILABLE PLANS */}

              <section
                className="panel reveal-up delay-2"
                style={{ marginTop: "18px" }}
              >
                <div className="panel-head">
                  <div>
                    <div className="panel-title">Available plans</div>

                    <div className="panel-sub">
                      Choose a plan. It turns on as soon as your payment is
                      confirmed.
                    </div>
                  </div>
                </div>

                <div className="plan-features" id="availablePlans">
                  {loading && availablePlans.length === 0 ? (
                    <div className="panel-sub">Loading available plans...</div>
                  ) : availablePlans.length === 0 ? (
                    <div className="panel-sub">
                      No active plans are available right now.
                    </div>
                  ) : (
                    availablePlans.map((plan) => {
                      const isCurrent =
                        currentPlanId != null &&
                        Number(currentPlanId) === Number(plan.id);

                      const features = Array.isArray(plan.features)
                        ? plan.features
                        : [];

                      return (
                        <article
                          className={`available-plan-card ${
                            isCurrent ? "current-plan-card" : ""
                          }`}
                          key={plan.id}
                        >
                          <div className="available-plan-header">
                            <div className="available-plan-info">
                              <div className="available-plan-name">
                                {plan.name}
                              </div>

                              <p className="panel-sub">
                                {plan.description ||
                                  "A flexible plan for your hiring needs."}
                              </p>

                              <div className="available-plan-price">
                                {planHasOffer(plan) && !isCurrent && (
                                  <s className="available-plan-old-price">
                                    {formatMoney(plan.price, plan.currency)}
                                  </s>
                                )}
                                {planHasOffer(plan) && !isCurrent
                                  ? formatMoney(plan.offer_price, plan.currency)
                                  : formatMoney(plan.price, plan.currency)}

                                <span>
                                  /{" "}
                                  {plan.billing_cycle === "yearly"
                                    ? "year"
                                    : "month"}
                                </span>
                                {planHasOffer(plan) && !isCurrent && (
                                  <em className="available-plan-offer">
                                    Launch offer: {offerDeadline(plan)}
                                  </em>
                                )}
                              </div>
                            </div>

                            {isCurrent && (
                              <span className="plan-badge">Current plan</span>
                            )}
                          </div>

                          {features.length > 0 && (
                            <div className="plan-feature-list">
                              {features.map((feature, index) => (
                                <div
                                  className="plan-feature"
                                  key={`${plan.id}-${index}`}
                                >
                                  <span>
                                    <Check aria-hidden="true" />
                                  </span>
                                  {feature}
                                </div>
                              ))}
                            </div>
                          )}

                          <button
                            className={`btn ${
                              isCurrent ? "btn-outline" : "btn-primary"
                            } plan-action`}
                            type="button"
                            disabled={
                              isCurrent ||
                              Boolean(isSubscriptionActive && currentPlan) ||
                              paymentLoading ||
                              loading
                            }
                            onClick={() => subscribeToPlan(plan.id)}
                          >
                            {isCurrent
                              ? "Current plan"
                              : isSubscriptionActive && currentPlan
                                ? "Available when your plan ends"
                                : planHasLaunchOffer(plan) &&
                                    !(
                                      paymentLoading &&
                                      processingPlanId === Number(plan.id)
                                    )
                                  ? "Start free"
                                  : paymentLoading &&
                                  processingPlanId === Number(plan.id)
                                ? "Preparing checkout..."
                                : "Subscribe"}
                          </button>
                        </article>
                      );
                    })
                  )}
                </div>
              </section>
            </div>

            {/* RIGHT COLUMN */}

            <div>
              {/* PAYMENT METHOD */}

              <section className="panel reveal-up delay-2">
                <div className="panel-head">
                  <div>
                    <div className="panel-title">Payment method</div>

                    <div className="panel-sub">
                      Secure checkout with Razorpay
                    </div>
                  </div>

                  <span className="payment-secure-badge">
                    <ShieldCheck aria-hidden="true" /> Secure
                  </span>
                </div>

                <div className="payment-row">
                  <div className="payment-method-icon">
                    <CreditCard aria-hidden="true" />
                  </div>

                  <div className="payment-info">
                    <strong>Secure payment checkout</strong>

                    <span>
                      Choose your preferred payment method during Razorpay checkout.
                    </span>
                  </div>
                </div>

                <div className="panel-sub payment-note" id="paymentNote">
                  We never store your card details. Razorpay handles every payment.
                </div>
              </section>

              {/* BILLING HISTORY */}

              <section
                className="panel reveal-up delay-3"
                style={{ marginTop: "18px" }}
              >
                <div className="panel-head">
                  <div>
                    <div className="panel-title">Billing history</div>

                    <div className="panel-sub">Past invoices and payments</div>
                  </div>

                  <button
                    className="btn btn-outline btn-sm"
                    type="button"
                    onClick={exportBillingHistory}
                    disabled={billingHistory.length === 0}
                  >
                    Export CSV
                  </button>
                </div>

                <div className="table-wrap">
                  <table className="billing-table">
                    <thead>
                      <tr>
                        <th>Date</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th>Invoice</th>
                      </tr>
                    </thead>

                    <tbody>
                      {loading ? (
                        <tr>
                          <td colSpan={4}>Loading billing history...</td>
                        </tr>
                      ) : billingHistory.length === 0 ? (
                        <tr>
                          <td colSpan={4}>No billing records yet.</td>
                        </tr>
                      ) : (
                        billingHistory.map((payment) => {
                          const hasInvoice =
                            Array.isArray(payment.invoices) &&
                            payment.invoices.length > 0;

                          return (
                            <tr key={payment.id}>
                              <td>{formatDate(payment.created_at)}</td>

                              <td className="billing-amount">
                                {formatMoney(
                                  payment.amount,
                                  payment.currency || "INR",
                                )}
                              </td>

                              <td>
                                <span
                                  className={`billing-status ${
                                    String(payment.status).toLowerCase() ===
                                    "paid"
                                      ? "status-paid"
                                      : "status-pending"
                                  }`}
                                >
                                  {payment.status || "—"}
                                </span>
                              </td>

                              <td>
                                {hasInvoice ? (
                                  <button
                                    type="button"
                                    className="btn btn-outline btn-sm"
                                    onClick={() => downloadInvoice(payment.id)}
                                  >
                                    Download
                                  </button>
                                ) : (
                                  <span className="invoice-unavailable">
                                    Not issued
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </motion.main>
  );
}

export default SubscriptionContent;
