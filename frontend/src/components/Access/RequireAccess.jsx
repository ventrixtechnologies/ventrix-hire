import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";

// Dashboard pages open only for a verified company with a running plan.
// Unverified companies go to Verify company; verified companies without a
// plan go to Renew subscription. Account pages (profile, settings, support,
// subscription) stay open so a company can still manage its account.
// The server checks the same rules again, so this only keeps people on the
// right page.

const ACCOUNT_PAGES = ["/company-profile", "/settings", "/customer-support", "/subscription"];

function apiBase() {
  return (
    import.meta.env.VITE_API_BASE_URL ||
    (window.APP_CONFIG && window.APP_CONFIG.API_BASE_URL) ||
    ""
  ).replace(/\/+$/, "");
}

async function getJson(path, token) {
  const response = await fetch(apiBase() + path, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  const data = await response.json().catch(() => ({}));
  return { status: response.status, ok: response.ok, data };
}

// A passed check is reused while moving between pages. A failed one is not,
// so the pages open as soon as the company pays or is approved.
let cached = { token: null, result: null };

async function checkAccess(token) {
  if (cached.token === token && cached.result) return cached.result;

  const [plan, verification] = await Promise.all([
    getJson("/subscriptions/current", token),
    getJson("/company-verification", token),
  ]);

  let result = "ok";
  if (plan.status === 401 || verification.status === 401) result = "login";
  else if (plan.ok && plan.data?.subscription) result = "ok";
  else if (verification.ok && verification.data?.verification && !verification.data.verification.verified) result = "verify";
  else if (plan.ok && !plan.data?.subscription) result = "plan";

  if (result === "ok") cached = { token, result };
  return result;
}

export default function RequireAccess() {
  const location = useLocation();
  const token = localStorage.getItem("ventrixcarrosToken");
  const [state, setState] = useState(() =>
    token && cached.token === token && cached.result ? cached.result : token ? "checking" : "login",
  );

  useEffect(() => {
    if (!token) return undefined;
    let cancelled = false;
    checkAccess(token)
      .then((result) => {
        if (!cancelled) setState(result);
      })
      // A network problem should not lock people out; the server still checks.
      .catch(() => {
        if (!cancelled) setState("ok");
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const accountPage = ACCOUNT_PAGES.includes(location.pathname);

  if (state === "login") {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");
    return <Navigate to="/login" replace />;
  }
  if (state === "checking") return accountPage ? <Outlet /> : null;
  if (state === "verify" && !accountPage) return <Navigate to="/verify-company" replace />;
  if (state === "plan" && !accountPage) return <Navigate to="/renew-subscription" replace />;
  return <Outlet />;
}
