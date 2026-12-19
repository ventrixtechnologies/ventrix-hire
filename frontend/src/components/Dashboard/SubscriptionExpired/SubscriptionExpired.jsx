import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./subExpired.css";

function SubscriptionExpired() {
  const navigate = useNavigate();

  const [statusMessage, setStatusMessage] = useState("");
  const [checking, setChecking] = useState(false);

  // Ref guard: prevents overlapping requests without re-creating the callback
  const checkingRef = useRef(false);

  const logout = useCallback(() => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");

    navigate("/login", { replace: true });
  }, [navigate]);

  const checkSubscription = useCallback(async () => {
    const token = localStorage.getItem("ventrixcarrosToken");

    if (!token) {
      logout();
      return;
    }

    const configuredApiBaseUrl = import.meta.env.VITE_API_BASE_URL;
    const apiBaseUrl =
      typeof configuredApiBaseUrl === "string"
        ? configuredApiBaseUrl.trim().replace(/\/+$/, "")
        : "";

    if (!apiBaseUrl) {
      setStatusMessage("API configuration is missing. Please try again later.");
      return;
    }

    if (checkingRef.current) return;

    checkingRef.current = true;
    setChecking(true);

    try {
      const response = await fetch(`${apiBaseUrl}/subscriptions/current`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        cache: "no-store",
      });

      if (response.status === 401) {
        logout();
        return;
      }

      if (!response.ok) {
        throw new Error("Subscription verification failed.");
      }

      const data = await response.json();
      const subscription = data?.subscription;

      const now = Date.now();

      const startDate = subscription?.starts_at
        ? new Date(subscription.starts_at).getTime()
        : NaN;

      const endDate = subscription?.ends_at
        ? new Date(subscription.ends_at).getTime()
        : NaN;

      const isActive =
        subscription?.status === "active" &&
        Number.isFinite(startDate) &&
        Number.isFinite(endDate) &&
        startDate <= now &&
        endDate > now;

      if (isActive) {
        navigate("/dashboard", { replace: true });
        return;
      }

      setStatusMessage("");
    } catch (error) {
      console.error("Subscription verification error:", error);

      setStatusMessage(
        "Unable to verify your subscription. Please check your connection and try again.",
      );
    } finally {
      checkingRef.current = false;
      setChecking(false);
    }
  }, [logout, navigate]);

  useEffect(() => {
    checkSubscription();

    const interval = window.setInterval(() => {
      checkSubscription();
    }, 30000);

    const handleFocus = () => {
      checkSubscription();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        checkSubscription();
      }
    };

    window.addEventListener("focus", handleFocus);

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.clearInterval(interval);

      window.removeEventListener("focus", handleFocus);

      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [checkSubscription]);

  return (
    <main className="subscription-expired-page">
      <div className="container">
        <div className="brand">
          <span className="brand-icon">V</span>
          VentrixHire
        </div>

        <section className="lock-card">
          <div className="lock-icon">
            <svg
              width="40"
              height="40"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
              <circle cx="12" cy="16" r="1" />
            </svg>
          </div>

          <span className="lock-eyebrow">ACCOUNT ACCESS RESTRICTED</span>

          <h1 id="lockHeading">Subscription Required</h1>

          <p className="description" id="lockDescription">
            Your subscription is inactive or expired. Renew your subscription to
            continue using VentrixCarros recruitment services.
          </p>

          <div className="information">
            <span className="information-icon">✓</span>

            <p>
              Your existing jobs, candidates, applications, and company data are
              preserved. Your access will be restored after successful
              subscription activation.
            </p>
          </div>

          <Link to={"/renew-subscription"} className="renew-button">
            Renew Subscription
            <span>→</span>
          </Link>

          <button type="button" className="logout-button" onClick={logout}>
            <span>↪</span>
            Logout
          </button>

          <p
            className="status"
            id="subscriptionStatus"
            role="status"
            aria-live="polite"
          >
            {checking ? "Checking subscription status..." : statusMessage}
          </p>
        </section>

        <div className="footer">
          <span>VentrixCarros</span>
          <span>—</span>
          AI Recruitment Platform
        </div>
      </div>
    </main>
  );
}

export default SubscriptionExpired;
