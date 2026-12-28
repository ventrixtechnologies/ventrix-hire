import usePayment from "./usePayment";
import { CreditCard, Landmark, Lock, Smartphone } from "lucide-react";

const FIELDS = [
  {
    id: "companyName",
    label: "Company name",
    type: "text",
    placeholder: "Enter company name",
  },
  {
    id: "contactName",
    label: "Contact person",
    type: "text",
    placeholder: "Enter contact name",
  },
  {
    id: "email",
    label: "Email address",
    type: "email",
    placeholder: "company@email.com",
  },
  {
    id: "phone",
    label: "Phone number",
    type: "tel",
    placeholder: "+91 98765 43210",
  },
  {
    id: "address",
    label: "Billing address",
    type: "text",
    placeholder: "Enter billing address",
    full: true,
  },
  { id: "city", label: "City", type: "text", placeholder: "Enter city" },
  {
    id: "pincode",
    label: "PIN code",
    type: "text",
    placeholder: "Enter PIN code",
  },
];

const PAYMENT_METHODS = [
  {
    id: "upi",
    icon: <Smartphone size={20} strokeWidth={2} aria-hidden="true" />,
    title: "UPI",
    description: "Pay using Google Pay, PhonePe, Paytm, or UPI ID",
  },
  {
    id: "card",
    icon: <CreditCard size={20} strokeWidth={2} aria-hidden="true" />,
    title: "Debit or credit card",
    description: "Visa, Mastercard, RuPay, and more",
  },
  {
    id: "netbanking",
    icon: <Landmark size={20} strokeWidth={2} aria-hidden="true" />,
    title: "Net banking",
    description: "Pay securely through your bank account",
  },
];

const FEATURES = [
  "AI-powered candidate screening and shortlisting",
  "Post jobs and manage applications",
  "Interview scheduling and candidate tracking",
  "Recruiter accounts and company dashboard access",
];

function PaymentMain() {
  const {
    form,
    handleChange,
    handleSubmit,
    paymentMethod,
    setPaymentMethod,
    summary,
    status,
    buttonLabel,
    isButtonDisabled,
  } = usePayment();

  const statusClass =
    "success-message" +
    (status ? " show" : "") +
    (status && status.type === "error" ? " error" : "");

  return (
    <main className="page-wrap">
      <div className="container">
        <section className="page-head reveal-up">
          <h1 className="page-heading">Complete your payment</h1>

          <p className="page-sub">
            Subscribe to VentrixHire and unlock AI-powered recruitment tools
            for your company.
          </p>
        </section>

        <section className="payment-grid">
          <div className="panel reveal-up delay-1">
            <div className="panel-head">
              <h2 className="panel-title">Billing details</h2>
              <p className="panel-sub">
                Enter your company billing information
              </p>
            </div>

            <form id="paymentForm" onSubmit={handleSubmit}>
              <div className="form-grid">
                {FIELDS.map((field) => (
                  <div
                    key={field.id}
                    className={"field" + (field.full ? " full" : "")}
                  >
                    <label htmlFor={field.id}>{field.label}</label>

                    <input
                      id={field.id}
                      type={field.type}
                      placeholder={field.placeholder}
                      value={form[field.id]}
                      onChange={handleChange}
                      required
                    />
                  </div>
                ))}
              </div>

              <div className="panel-head" style={{ marginTop: "22px" }}>
                <h2 className="panel-title">Payment method</h2>
                <p className="panel-sub">Choose how you want to pay</p>
              </div>

              <div className="payment-methods">
                {PAYMENT_METHODS.map((method) => (
                  <label
                    key={method.id}
                    className={
                      "payment-method" +
                      (paymentMethod === method.id ? " selected" : "")
                    }
                    htmlFor={method.id}
                  >
                    <div className="method-icon">{method.icon}</div>

                    <div className="method-copy">
                      <strong>{method.title}</strong>
                      <span>{method.description}</span>
                    </div>

                    <input
                      id={method.id}
                      className="method-radio"
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      checked={paymentMethod === method.id}
                      onChange={() => setPaymentMethod(method.id)}
                    />
                  </label>
                ))}
              </div>

              <button
                id="payButton"
                className="btn btn-primary btn-block"
                type="submit"
                disabled={isButtonDisabled}
              >
                {buttonLabel}
              </button>

              <p className="payment-terms-note">
                By paying, you agree to our{" "}
                <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">
                  Terms and Conditions
                </a>
                .
              </p>

              <div
                id="successMessage"
                className={statusClass}
                role="status"
                aria-live="polite"
              >
                {status && status.message}
              </div>
            </form>
          </div>

          <aside className="panel reveal-up delay-2">
            <div className="panel-head">
              <h2 className="panel-title">Order summary</h2>
              <p className="panel-sub">
                Review your subscription before payment
              </p>
            </div>

            <div className="plan-summary">
              <div className="plan-name">
                <strong>{summary.planName}</strong>
                <span className="pill">{summary.pricePill}</span>
              </div>

              <div className="summary-row">
                <span>Subscription</span>
                <span>{summary.subscription}</span>
              </div>

              <div className="summary-row">
                <span>GST</span>
                <span>As applicable</span>
              </div>

              <div className="summary-row">
                <span>Billing cycle</span>
                <span>{summary.billingCycle}</span>
              </div>

              <div className="summary-row total">
                <span>Total due today</span>
                <span>{summary.total}</span>
              </div>
            </div>

            <div className="features-list">
              {FEATURES.map((feature) => (
                <div className="feature-item" key={feature}>
                  <span className="feature-icon">✓</span>
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            <div className="secure-note">
              <Lock size={14} strokeWidth={2} aria-hidden="true" /> Your payment information is encrypted and secure.
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}

export default PaymentMain;
