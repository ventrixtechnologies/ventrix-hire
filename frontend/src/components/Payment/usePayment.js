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

const LOGIN_ROUTE = "/login";
const PAYMENT_ROUTE = "/payment";

const PAYU_ACTIONS = [
  "https://secure.payu.in/_payment",
  "https://test.payu.in/_payment",
];

/* ==========================================
   HELPERS
========================================== */

function getApiBaseUrl() {
  const baseUrl = import.meta.env.VITE_API_BASE_URL;

  if (typeof baseUrl !== "string" || !baseUrl.trim()) {
    throw new Error(
      "VITE_API_BASE_URL is missing from the frontend environment.",
    );
  }

  return baseUrl.trim().replace(/\/+$/, "");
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

  if (onboardingToken) {
    return {
      token: onboardingToken,
      onboarding: true,
    };
  }

  const loginToken = localStorage.getItem(KEYS.token);

  return {
    token: loginToken,
    onboarding: false,
  };
}

function formatMoney(amount, currency) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: currency || "INR",
    minimumFractionDigits: 2,
  }).format(Number(amount));
}

function authHeaders(token, extra = {}) {
  return {
    ...extra,
    Authorization: "Bearer " + token,
  };
}

async function parseResponse(response) {
  let data = {};

  try {
    data = await response.json();
  } catch {
    throw new Error(
      "The server returned an invalid response. Please try again.",
    );
  }

  if (!response.ok) {
    const error = new Error(
      data.message ||
        data.error ||
        `Request failed with status ${response.status}.`,
    );

    error.status = response.status;
    error.data = data;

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
    Object.entries(form).map(([key, value]) => [
      key,
      String(value || "").trim(),
    ]),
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

  if (checkout) {
    Object.keys(form).forEach((key) => {
      if (checkout[key]) {
        form[key] = checkout[key];
      }
    });
  }

  return form;
}

/* ==========================================
   COMPANY PROFILE
========================================== */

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

    headers: authHeaders(token, {
      "Content-Type": "application/json",
    }),

    body: JSON.stringify({
      name: values.companyName,
      email: values.email,
      location,
    }),
  });
}

/* ==========================================
   EXTRACT PAYU RESPONSE
========================================== */

// Supports:
// { payu: { action, params } }
// { action, params }
// { data: { payu: { action, params } } }
// { data: { action, params } }

function extractPayuResponse(responseData) {
  const candidates = [
    responseData?.payu,
    responseData?.data?.payu,
    responseData?.data,
    responseData,
  ];

  return (
    candidates.find(
      (item) =>
        item &&
        typeof item.action === "string" &&
        item.params &&
        typeof item.params === "object",
    ) || null
  );
}

/* ==========================================
   PAYU HOSTED CHECKOUT
========================================== */

function submitToPayu(action, params) {
  if (!PAYU_ACTIONS.includes(action)) {
    throw new Error("Invalid PayU gateway URL returned by the backend.");
  }

  if (
    !params ||
    typeof params !== "object" ||
    !params.txnid ||
    !params.hash ||
    !params.key
  ) {
    throw new Error(
      "PayU payment parameters are incomplete. Please contact support.",
    );
  }

  const form = document.createElement("form");

  form.method = "POST";
  form.action = action;
  form.style.display = "none";

  Object.entries(params).forEach(([name, value]) => {
    if (value === undefined || value === null) {
      return;
    }

    const input = document.createElement("input");

    input.type = "hidden";
    input.name = name;
    input.value = String(value);

    form.appendChild(input);
  });

  document.body.appendChild(form);

  // Submit the exact backend-generated hash and parameters.
  form.submit();
}

/* ==========================================
   PAYMENT HOOK
========================================== */

export default function usePayment() {
  const navigate = useNavigate();

  const [form, setForm] = useState(buildInitialForm);

  const [plan, setPlan] = useState(null);
  const [planError, setPlanError] = useState("");

  const [status, setStatus] = useState(null);

  const [isProcessing, setIsProcessing] = useState(false);
  const [processingText, setProcessingText] = useState("");

  const [pendingTxn, setPendingTxn] = useState(() =>
    sessionStorage.getItem(KEYS.pendingPayuTxn),
  );

  const isProcessingRef = useRef(false);

  const pendingTxnRef = useRef(sessionStorage.getItem(KEYS.pendingPayuTxn));

  const redirectTimerRef = useRef(null);

  /* ==========================================
     STATE HELPERS
  ========================================== */

  const showStatus = (message, type = "success") => {
    setStatus({ message, type });
  };

  const hideStatus = () => {
    setStatus(null);
  };

  const setBusy = (busy, text = "") => {
    isProcessingRef.current = busy;
    setIsProcessing(busy);
    setProcessingText(text);
  };

  const savePendingTxn = (txnid) => {
    pendingTxnRef.current = txnid;
    setPendingTxn(txnid);
  };

  /* ==========================================
     PAYMENT SUCCESS
  ========================================== */

  const finishSuccess = (message) => {
    const isOnboarding = Boolean(
      sessionStorage.getItem(KEYS.onboardingPaymentToken),
    );

    savePendingTxn(null);

    showStatus(
      message || "Payment confirmed. Your subscription is active.",
      "success",
    );

    setBusy(true, "Payment confirmed");

    sessionStorage.removeItem(KEYS.pendingPayuTxn);
    sessionStorage.removeItem(KEYS.pendingCheckout);
    sessionStorage.removeItem(KEYS.returnAfterLogin);

    if (isOnboarding) {
      sessionStorage.removeItem(KEYS.onboardingPaymentToken);
      sessionStorage.removeItem(KEYS.pendingSignup);
      sessionStorage.removeItem(KEYS.onboardingStep);

      localStorage.removeItem(KEYS.token);
      localStorage.removeItem(KEYS.user);
    }

    window.clearTimeout(redirectTimerRef.current);

    redirectTimerRef.current = window.setTimeout(() => {
      navigate(isOnboarding ? LOGIN_ROUTE : "/subscription", { replace: true });
    }, 1800);
  };

  /* ==========================================
     CHECK PAYMENT STATUS
  ========================================== */

  const checkTransaction = async (token, txnid, isCancelled = () => false) => {
    const data = await apiRequest(
      "/payments/payu/status/" + encodeURIComponent(txnid),
      {
        headers: authHeaders(token),
      },
    );

    if (isCancelled()) return;

    if (data.status === "success") {
      sessionStorage.removeItem(KEYS.pendingPayuTxn);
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

    sessionStorage.removeItem(KEYS.pendingPayuTxn);

    savePendingTxn(null);

    hideStatus();

    setBusy(false);
  };

  /* ==========================================
     START PAYU CHECKOUT
  ========================================== */

  const startPayuCheckout = async (token, isOnboarding, values) => {
    if (!plan) {
      throw new Error(
        "The subscription plan has not loaded. Refresh the page and try again.",
      );
    }

    if (!isOnboarding) {
      await ensureCompany(token, values);
    }

    // Create payment order using backend.
    const data = await apiRequest("/payments/payu/create-order", {
      method: "POST",

      headers: authHeaders(token, {
        "Content-Type": "application/json",
      }),

      body: JSON.stringify({
        planId: Number(plan.id),

        customer: {
          name: values.contactName,
          email: values.email,
          phone: values.phone,
        },
      }),
    });

    // Support different backend response structures.
    const payu = extractPayuResponse(data);

    if (!payu) {
      console.error("Invalid create-order response structure:", {
        responseKeys: Object.keys(data || {}),
        nestedDataKeys: Object.keys(data?.data || {}),
      });

      throw new Error(
        data.message ||
          "The backend did not return valid PayU checkout details. Check the create-order API response.",
      );
    }

    // Validate payment parameters before redirecting.
    if (!payu.params.txnid || !payu.params.hash) {
      throw new Error(
        "PayU transaction ID or hash is missing from the backend response.",
      );
    }

    // Save transaction ID before redirecting.
    sessionStorage.setItem(KEYS.pendingPayuTxn, payu.params.txnid);

    savePendingTxn(payu.params.txnid);

    setBusy(true, "Redirecting to PayU...");

    // Do not recalculate or modify the backend hash.
    submitToPayu(payu.action, payu.params);
  };

  /* ==========================================
     LOAD SUBSCRIPTION PLAN
  ========================================== */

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

        if (!cancelled) {
          setPlan(selected);
        }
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

  /* ==========================================
     HANDLE RETURN FROM PAYU
  ========================================== */

  useEffect(() => {
    let cancelled = false;

    const params = new URLSearchParams(window.location.search);

    const returnedTxn =
      params.get("payu") === "return" ? params.get("txnid") : null;

    const txnid = returnedTxn || sessionStorage.getItem(KEYS.pendingPayuTxn);

    if (!txnid) {
      return undefined;
    }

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

    savePendingTxn(txnid);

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

    // Runs once on mount intentionally.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ==========================================
     BROWSER BACK / FORWARD
  ========================================== */

  useEffect(() => {
    const onPageShow = (event) => {
      if (event.persisted) {
        setBusy(false);
      }
    };

    window.addEventListener("pageshow", onPageShow);

    return () => {
      window.removeEventListener("pageshow", onPageShow);
    };
  }, []);

  /* ==========================================
     CLEANUP
  ========================================== */

  useEffect(() => {
    return () => {
      window.clearTimeout(redirectTimerRef.current);
    };
  }, []);

  /* ==========================================
     FORM HANDLERS
  ========================================== */

  const handleChange = (event) => {
    const { id, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [id]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isProcessingRef.current) {
      return;
    }

    hideStatus();

    const authorization = getPaymentAuthorization();

    const token = authorization.token;

    const values = trimValues(form);

    // Require valid customer details.
    if (!values.contactName || !values.email || !values.phone) {
      showStatus(
        "Please enter your contact name, email address and phone number.",
        "error",
      );

      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) {
      showStatus("Please enter a valid email address.", "error");

      return;
    }

    // Save checkout information before login.
    if (!token) {
      sessionStorage.setItem(KEYS.pendingCheckout, JSON.stringify(values));

      sessionStorage.setItem(KEYS.returnAfterLogin, PAYMENT_ROUTE);

      navigate(LOGIN_ROUTE);

      return;
    }

    // Check an existing pending transaction first.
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

    setBusy(true, "Preparing secure checkout...");

    try {
      await startPayuCheckout(token, authorization.onboarding, values);
    } catch (error) {
      console.error("Payment checkout error:", {
        message: error.message,
        status: error.status,
      });

      showStatus(
        error.message || "Could not start payment. Please try again.",
        "error",
      );

      setBusy(false);
    }
  };

  /* ==========================================
     SUMMARY
  ========================================== */

  const hasToken = Boolean(getPaymentAuthorization().token);

  const price = plan ? formatMoney(plan.price, plan.currency) : "";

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

    pricePill: plan ? price + " / " + cycle : placeholder,

    subscription: plan ? price : placeholder,

    billingCycle: cycleLabel,

    total: plan ? price : placeholder,
  };

  let buttonLabel;

  if (isProcessing) {
    buttonLabel = processingText;
  } else if (pendingTxn) {
    buttonLabel = "Check payment status";
  } else if (planError) {
    buttonLabel = "Plan unavailable";
  } else if (!plan) {
    buttonLabel = "Loading plan...";
  } else {
    buttonLabel = hasToken
      ? "Pay " + price + " securely"
      : "Continue to sign in";
  }

  return {
    form,
    handleChange,
    handleSubmit,
    summary,
    status,
    buttonLabel,

    isButtonDisabled: isProcessing || (!plan && !pendingTxn),
  };
}
