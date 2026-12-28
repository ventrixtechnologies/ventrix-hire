import { trackEvent } from "../../utils/metaPixel";
import { planHasLaunchOffer, planCurrentPrice, offerTimeLeft } from "../../utils/launchOffer";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";

/* ==========================================
   CONSTANTS
========================================== */

const KEYS = {
  pendingSignup: "ventrixcarrosPendingSignup",
  pendingCheckout: "ventrixcarrosPendingCheckout",
  returnAfterLogin: "ventrixcarrosReturnAfterLogin",
  onboardingPaymentToken: "ventrixcarrosPaymentToken",
  onboardingStep: "ventrixcarrosOnboardingStep",
  pendingPayuTxn: "ventrixcarrosPendingPayuTxn",
  user: "ventrixcarrosUser",
  token: "ventrixcarrosToken",
};

// Change these if your routes are named differently
const LOGIN_ROUTE = "/login";
const PAYMENT_ROUTE = "/payment";

// The only PayU endpoints the browser is allowed to post to
const PAYU_ACTIONS = [
  "https://secure.payu.in/_payment",
  "https://test.payu.in/_payment",
];

/* ==========================================
   HELPERS (no React, easy to test)
========================================== */

function getApiBaseUrl() {
  return (
    import.meta.env.VITE_API_BASE_URL ||
    (window.APP_CONFIG && window.APP_CONFIG.API_BASE_URL) ||
    ""
  );
}

function readStoredJson(key, storage = sessionStorage) {
  try {
    return JSON.parse(storage.getItem(key) || "null");
  } catch {
    return null;
  }
}

function getPaymentAuthorization() {
  const onboardingToken = sessionStorage.getItem(KEYS.onboardingPaymentToken);
  if (onboardingToken) return { token: onboardingToken, onboarding: true };

  const loginToken = localStorage.getItem(KEYS.token);
  return { token: loginToken, onboarding: false };
}

function formatMoney(amount, currency) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
    minimumFractionDigits: 2,
  }).format(Number(amount));
}

function authHeaders(token, extra = {}) {
  return { ...extra, Authorization: "Bearer " + token };
}

async function parseResponse(response) {
  let data = {};

  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (!response.ok) {
    const error = new Error(
      data.message || "The request could not be completed.",
    );
    error.status = response.status;
    throw error;
  }

  return data;
}

async function apiRequest(path, options = {}) {
  const response = await fetch(getApiBaseUrl() + path, options);
  return parseResponse(response);
}

function trimValues(form) {
  return Object.fromEntries(
    Object.entries(form).map(([key, value]) => [key, value.trim()]),
  );
}

function buildInitialForm() {
  const signup = readStoredJson(KEYS.pendingSignup);
  const checkout = readStoredJson(KEYS.pendingCheckout);
  const user =
    readStoredJson(KEYS.user) || readStoredJson(KEYS.user, localStorage);

  const form = {
    companyName:
      (signup && signup.companyName) || (user && user.companyName) || "",
    contactName: (signup && signup.name) || (user && user.name) || "",
    email: (signup && signup.email) || (user && user.email) || "",
    phone: "",
    address: "",
    city: "",
    pincode: "",
  };

  // A saved checkout draft wins over signup/user data
  if (checkout) {
    Object.keys(form).forEach((key) => {
      if (checkout[key]) form[key] = checkout[key];
    });
  }

  return form;
}

async function ensureCompany(token, values) {
  const response = await fetch(getApiBaseUrl() + "/companies/mine", {
    headers: authHeaders(token),
  });

  if (response.ok) {
    await parseResponse(response);
    return;
  }

  let errorData = {};
  try {
    errorData = await response.json();
  } catch {
    errorData = {};
  }

  if (response.status !== 404) {
    throw new Error(
      errorData.message || "Could not confirm your company profile.",
    );
  }

  const location = [
    values.address,
    values.city,
    values.pincode ? "PIN " + values.pincode : "",
  ]
    .filter(Boolean)
    .join(", ");

  await apiRequest("/companies", {
    method: "POST",
    headers: authHeaders(token, { "Content-Type": "application/json" }),
    body: JSON.stringify({
      name: values.companyName,
      email: values.email,
      location,
    }),
  });
}

// PayU hosted checkout is a form POST: build a hidden form and submit it
function submitToPayu(action, params) {
  if (!PAYU_ACTIONS.includes(action)) {
    throw new Error("The payment gateway address is not valid.");
  }

  const form = document.createElement("form");
  form.method = "POST";
  form.action = action;
  form.style.display = "none";

  Object.entries(params).forEach(([name, value]) => {
    if (value === undefined || value === null) return;

    const input = document.createElement("input");
    input.type = "hidden";
    input.name = name;
    input.value = String(value);
    form.appendChild(input);
  });

  document.body.appendChild(form);
  form.submit();
}

// Razorpay Standard Checkout script, loaded only when it is needed
const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";
let razorpayScriptPromise = null;

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve(true);

  if (!razorpayScriptPromise) {
    razorpayScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve(true);
      script.onerror = () => {
        razorpayScriptPromise = null;
        script.remove();
        reject(
          new Error(
            "Could not load Razorpay checkout. Check your connection and try again.",
          ),
        );
      };
      document.body.appendChild(script);
    });
  }

  return razorpayScriptPromise;
}

/* ==========================================
   THE HOOK
========================================== */

export default function usePayment() {
  const navigate = useNavigate();

  const [form, setForm] = useState(buildInitialForm);
  const [plan, setPlan] = useState(null);
  const [planError, setPlanError] = useState("");
  const [status, setStatus] = useState(null); // { message, type: success | error | info }
  const [isProcessing, setIsProcessing] = useState(false);
  const [processingText, setProcessingText] = useState("");
  const [pendingTxn, setPendingTxn] = useState(null); // PayU still confirming this transaction
  const [provider, setProvider] = useState(null); // "razorpay" or "payu", from the backend
  const [paymentMethod, setPaymentMethod] = useState("upi");

  const isProcessingRef = useRef(false);
  const pendingTxnRef = useRef(null);
  const redirectTimerRef = useRef(null);

  /* ---------- small state helpers ---------- */

  const showStatus = (message, type = "success") =>
    setStatus({ message, type });

  const hideStatus = () => setStatus(null);

  const setBusy = (busy, text = "") => {
    isProcessingRef.current = busy;
    setIsProcessing(busy);
    setProcessingText(text);
  };

  const savePendingTxn = (txnid) => {
    pendingTxnRef.current = txnid;
    setPendingTxn(txnid);
  };

  /* ---------- finish / outcome handling ---------- */

  const finishSuccess = (message, { free = false, track = true } = {}) => {
    savePendingTxn(null);
    if (!track) {
      // Nothing was bought, so nothing is tracked.
    } else if (plan && free) {
      // Meta needs a value above 0, so send what the plan is worth after the
      // launch offer (its normal price) as the expected value.
      const planValue = Number(plan.price) > 0 ? Number(plan.price) : 1;
      trackEvent("StartTrial", {
        value: planValue,
        predicted_ltv: planValue,
        currency: plan.currency || "INR",
        content_name: plan.name,
      });
    } else if (plan) {
      trackEvent("Purchase", {
        value: Number(plan.price) || 0,
        currency: plan.currency || "INR",
        content_name: plan.name,
      });
    }
    showStatus(
      message || "Payment confirmed. Your subscription is active.",
      "success",
    );
    setBusy(true, "Payment confirmed");

    sessionStorage.removeItem(KEYS.pendingPayuTxn);
    sessionStorage.removeItem(KEYS.onboardingPaymentToken);
    sessionStorage.removeItem(KEYS.pendingSignup);
    sessionStorage.removeItem(KEYS.pendingCheckout);
    sessionStorage.removeItem(KEYS.returnAfterLogin);
    sessionStorage.removeItem(KEYS.onboardingStep);
    localStorage.removeItem(KEYS.token);
    localStorage.removeItem(KEYS.user);

    window.clearTimeout(redirectTimerRef.current);
    redirectTimerRef.current = window.setTimeout(() => {
      navigate(LOGIN_ROUTE);
    }, 1800);
  };

  // Asks YOUR backend for the final result. Never trust the redirect URL alone.
  const checkTransaction = async (token, txnid, isCancelled = () => false) => {
    const data = await apiRequest(
      "/payments/payu/status/" + encodeURIComponent(txnid),
      { headers: authHeaders(token) },
    );

    if (isCancelled()) return;

    if (data.status === "success") {
      finishSuccess(data.message);
      return;
    }

    if (data.status === "failed") {
      sessionStorage.removeItem(KEYS.pendingPayuTxn);
      savePendingTxn(null);
      showStatus(
        data.message || "The payment did not go through. You can try again.",
        "error",
      );
      setBusy(false);
      return;
    }

    if (data.status === "pending") {
      sessionStorage.setItem(KEYS.pendingPayuTxn, txnid);
      savePendingTxn(txnid);
      showStatus(
        "Your payment is still being confirmed by the bank. Please check again in a minute and do not pay again.",
        "info",
      );
      setBusy(false);
      return;
    }

    // "initiated": the customer left PayU without paying
    sessionStorage.removeItem(KEYS.pendingPayuTxn);
    savePendingTxn(null);
    hideStatus();
    setBusy(false);
  };

  /* ---------- start a payment ---------- */

  const startPayuCheckout = async (token, isOnboarding, values) => {
    if (!plan) {
      throw new Error(
        "The subscription plan has not loaded. Refresh this page and try again.",
      );
    }

    if (!isOnboarding) {
      await ensureCompany(token, values);
    }

    const data = await apiRequest("/payments/payu/create-order", {
      method: "POST",
      headers: authHeaders(token, { "Content-Type": "application/json" }),
      body: JSON.stringify({
        planId: Number(plan.id),
        customer: {
          name: values.contactName,
          email: values.email,
          phone: values.phone,
        },
      }),
    });

    const payu = data.payu;

    if (!payu || !payu.action || !payu.params || !payu.params.txnid) {
      throw new Error(
        "We couldn't start the PayU payment. Please try again.",
      );
    }

    // Remember the transaction so we can confirm it when the customer returns
    sessionStorage.setItem(KEYS.pendingPayuTxn, payu.params.txnid);

    setBusy(true, "Redirecting to PayU...");
    submitToPayu(payu.action, payu.params);
  };

  const startRazorpayCheckout = async (token, isOnboarding, values) => {
    if (!plan) {
      throw new Error(
        "The subscription plan has not loaded. Refresh this page and try again.",
      );
    }

    if (!isOnboarding) {
      await ensureCompany(token, values);
    }

    const [order] = await Promise.all([
      apiRequest("/payments/razorpay/create-order", {
        method: "POST",
        headers: authHeaders(token, { "Content-Type": "application/json" }),
        body: JSON.stringify({ planId: Number(plan.id) }),
      }),
      loadRazorpayScript(),
    ]);

    if (!order || !order.order_id || !order.key_id) {
      throw new Error(
        "We couldn't start the Razorpay payment. Please try again.",
      );
    }

    const verifyPayment = async (response) => {
      setBusy(true, "Confirming your payment...");

      try {
        const data = await apiRequest("/payments/razorpay/verify", {
          method: "POST",
          headers: authHeaders(token, { "Content-Type": "application/json" }),
          body: JSON.stringify({
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          }),
        });
        finishSuccess(data.message);
      } catch (error) {
        showStatus(
          (error.message || "We could not confirm your payment.") +
            " If money was taken from your account, do not pay again. Contact support with payment ID " +
            response.razorpay_payment_id +
            ".",
          "error",
        );
        setBusy(false);
      }
    };

    // Shown again if the customer closes the window after a failed attempt
    let lastFailure = "";

    const checkout = new window.Razorpay({
      key: order.key_id,
      amount: order.amount,
      currency: order.currency,
      order_id: order.order_id,
      name: "Ventrix Hire",
      description: (order.plan_name || plan.name) + " subscription",
      prefill: {
        name: values.contactName,
        email: values.email,
        contact: values.phone,
        method: paymentMethod,
      },
      notes: {
        company: values.companyName,
      },
      theme: { color: "#2563eb" },
      handler: verifyPayment,
      modal: {
        // The customer closed the payment window without paying
        ondismiss: () => {
          if (lastFailure) {
            showStatus(lastFailure + " You can try again or use another method.", "error");
          } else {
            showStatus("Payment cancelled. You can try again when ready.", "info");
          }
          setBusy(false);
        },
      },
    });

    // Razorpay keeps its window open after a failure so the customer can retry
    checkout.on("payment.failed", (response) => {
      lastFailure =
        (response && response.error && response.error.description) ||
        "The payment failed.";
      showStatus(lastFailure + " You can try again or use another method.", "error");
    });

    setBusy(true, "Waiting for payment...");
    checkout.open();
  };

  /* ---------- effects ---------- */

  // Unverified companies verify first. Coming back from PayU skips this check.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("payu") === "return") return undefined;
    const token = getPaymentAuthorization().token;
    if (!token) return undefined;

    let cancelled = false;
    fetch(`${getApiBaseUrl().replace(/\/+$/, "")}/company-verification`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (!cancelled && data?.verification && !data.verification.verified) {
          navigate("/verify-company", { replace: true });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  // Ask the backend which checkout to use
  useEffect(() => {
    let cancelled = false;

    apiRequest("/payments/config")
      .then((data) => {
        if (!cancelled) {
          setProvider(data.provider === "razorpay" ? "razorpay" : "payu");
        }
      })
      .catch(() => {
        if (!cancelled) setProvider("payu");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Load the plan
  useEffect(() => {
    let cancelled = false;

    async function loadPlan() {
      try {
        const data = await apiRequest("/plans");
        const plans = Array.isArray(data.plans) ? data.plans : [];

        if (plans.length === 0) {
          throw new Error("No active subscription plans are available.");
        }

        const requestedPlanId = new URLSearchParams(window.location.search).get(
          "planId",
        );

        const selected =
          plans.find((item) => String(item.id) === requestedPlanId) ||
          plans.find((item) => item.slug === "basic") ||
          plans[0];

        if (!cancelled) setPlan(selected);
      } catch (error) {
        if (cancelled) return;
        const message =
          error.message || "Could not load the subscription plan.";
        setPlanError(message);
        showStatus(message, "error");
      }
    }

    loadPlan();

    return () => {
      cancelled = true;
    };
  }, []);

  // Back from PayU (or the customer reloaded mid-payment): confirm the transaction
  useEffect(() => {
    let cancelled = false;

    const params = new URLSearchParams(window.location.search);
    const returnedTxn =
      params.get("payu") === "return" ? params.get("txnid") : null;
    const txnid = returnedTxn || sessionStorage.getItem(KEYS.pendingPayuTxn);

    if (!txnid) return undefined;

    // Remove ?payu=return&txnid=... from the address bar
    if (returnedTxn) {
      window.history.replaceState({}, "", window.location.pathname);
    }

    const token = getPaymentAuthorization().token;

    if (!token) {
      showStatus(
        "Please sign in again so we can confirm your payment.",
        "error",
      );
      return undefined;
    }

    setBusy(true, "Confirming your payment...");

    checkTransaction(token, txnid, () => cancelled).catch((error) => {
      if (cancelled) return;
      showStatus(
        error.message ||
          "We could not confirm your payment yet. Please check again shortly.",
        "error",
      );
      sessionStorage.setItem(KEYS.pendingPayuTxn, txnid);
      savePendingTxn(txnid);
      setBusy(false);
    });

    return () => {
      cancelled = true;
    };
    // Runs once on mount, on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If the customer presses Back from PayU, the browser may restore this page as it was
  useEffect(() => {
    const onPageShow = (event) => {
      if (event.persisted) setBusy(false);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  useEffect(() => {
    return () => window.clearTimeout(redirectTimerRef.current);
  }, []);

  /* ---------- form handlers ---------- */

  // Each input's id matches its key in `form`
  const handleChange = (event) => {
    const { id, value } = event.target;
    setForm((prev) => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    hideStatus();

    if (isProcessingRef.current) return;

    const authorization = getPaymentAuthorization();
    const token = authorization.token;
    const values = trimValues(form);

    // Not signed in: save the form, go to login, and come back here
    if (!token) {
      sessionStorage.setItem(KEYS.pendingCheckout, JSON.stringify(values));
      sessionStorage.setItem(KEYS.returnAfterLogin, PAYMENT_ROUTE);
      navigate(LOGIN_ROUTE);
      return;
    }

    // A payment is still being confirmed: check it again instead of paying twice
    if (pendingTxnRef.current) {
      setBusy(true, "Checking payment status...");
      try {
        await checkTransaction(token, pendingTxnRef.current);
      } catch (error) {
        showStatus(
          error.message ||
            "Could not check the payment status. Try again shortly.",
          "error",
        );
        setBusy(false);
      }
      return;
    }

    // Launch offer: the plan is free, so activate it without checkout.
    if (planHasLaunchOffer(plan)) {
      setBusy(true, "Activating your free plan...");
      try {
        if (!authorization.onboarding) {
          await ensureCompany(token, values);
        }
        const data = await apiRequest("/payments/launch-offer/activate", {
          method: "POST",
          headers: authHeaders(token, { "Content-Type": "application/json" }),
          body: JSON.stringify({ planId: Number(plan.id) }),
        });
        finishSuccess(data.message || "Launch offer applied. Your plan is active.", {
          free: true,
        });
      } catch (error) {
        // The company already has a plan (for example an account set up again
        // for an existing company), so there is nothing to activate: go and log in.
        if (/already has an active plan/i.test(error.message || "")) {
          finishSuccess("Your company already has an active plan. Taking you to log in.", {
            track: false,
          });
          return;
        }
        showStatus(
          error.message || "Could not apply the launch offer. Please try again.",
          "error",
        );
        setBusy(false);
      }
      return;
    }

    setBusy(true, "Preparing secure checkout...");

    try {
      trackEvent("InitiateCheckout", {
        value: planCurrentPrice(plan) || 0,
        currency: plan?.currency || "INR",
      });
      if (provider === "razorpay") {
        await startRazorpayCheckout(token, authorization.onboarding, values);
      } else {
        await startPayuCheckout(token, authorization.onboarding, values);
      }
    } catch (error) {
      showStatus(
        error.message || "Could not start payment. Please try again.",
        "error",
      );
      setBusy(false);
    }
  };

  /* ---------- values for the UI ---------- */

  const hasToken = Boolean(getPaymentAuthorization().token);
  const isFreeOffer = planHasLaunchOffer(plan);
  const price = plan
    ? formatMoney(planCurrentPrice(plan), plan.currency)
    : "";
  const placeholder = planError ? "Unavailable" : "Loading...";

  let cycle = "";
  let cycleLabel = placeholder;
  if (plan) {
    cycle = String(plan.billing_cycle || "monthly");
    cycleLabel = cycle.charAt(0).toUpperCase() + cycle.slice(1);
  }

  const summary = {
    planName: plan
      ? plan.name + " Plan"
      : planError
        ? "Plan unavailable"
        : "Loading plan...",
    pricePill: plan
      ? isFreeOffer
        ? "Launch offer · " + price + (offerTimeLeft(plan) ? " · " + offerTimeLeft(plan) : "")
        : price + " / " + cycle
      : placeholder,
    subscription: plan
      ? isFreeOffer
        ? formatMoney(plan.price, plan.currency) + " → " + price
        : price
      : placeholder,
    billingCycle: cycleLabel,
    total: plan ? price : placeholder,
  };

  let buttonLabel;
  if (isProcessing) buttonLabel = processingText;
  else if (pendingTxn) buttonLabel = "Check payment status";
  else if (planError) buttonLabel = "Plan unavailable";
  else if (!plan || !provider) buttonLabel = "Loading plan...";
  else
    buttonLabel = hasToken
      ? isFreeOffer
        ? "Activate free plan"
        : "Pay " + price + " securely"
      : "Continue to sign in";

  return {
    form,
    handleChange,
    handleSubmit,
    paymentMethod,
    setPaymentMethod,
    provider,
    summary,
    status,
    buttonLabel,
    isButtonDisabled: isProcessing || ((!plan || !provider) && !pendingTxn),
  };
}
