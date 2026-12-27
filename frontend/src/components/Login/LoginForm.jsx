import { useCallback, useState, useEffect } from "react";
import { BarChart3, Eye, EyeOff, Lock, Zap } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ventrixlogomark from "../../assets/ventrix-logo-mark.png";
function LoginForm() {
  const navigate = useNavigate();

  const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL || "").replace(/\/+$/, "");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formMessage, setFormMessage] = useState("");
  const [messageType, setMessageType] = useState("error");
  // After the password is accepted, the server emails a 6-digit code.
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");

  const showMessage = useCallback((message, type = "error") => {
    setFormMessage(message);
    setMessageType(type);
  }, []);

  const redirectUser = useCallback(async (user, token) => {
    const onboardingStep = sessionStorage.getItem(
      "ventrixcarrosOnboardingStep",
    );

    const returnAfterLogin = sessionStorage.getItem(
      "ventrixcarrosReturnAfterLogin",
    );

    let destination = "/dashboard";
    let shouldCheckSubscription = false;

    if (user?.role === "admin") {
      destination = "/admin-dashboard";
    } else if (user?.role === "telecaller") {
      destination = "/telecaller-support";
    } else if (onboardingStep === "profile") {
      destination = "/company-profile";
    } else if (onboardingStep === "subscription") {
      destination = "/subscription#availablePlans";
    } else if (returnAfterLogin === "/payment") {
      destination = "/payment";
    } else {
      shouldCheckSubscription = true;
    }

    sessionStorage.removeItem("ventrixcarrosOnboardingStep");
    sessionStorage.removeItem("ventrixcarrosReturnAfterLogin");

    if (shouldCheckSubscription) {
      if (!API_BASE_URL) {
        showMessage("API URL is not configured. Unable to verify subscription.");
        return;
      }

      try {
        const response = await fetch(
          `${API_BASE_URL.replace(/\/+$/, "")}/subscriptions/current`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            cache: "no-store",
          },
        );
        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(
            data.message || "Unable to verify your subscription.",
          );
        }

        if (!data.subscription) {
          destination = "/renew-subscription";
        }
      } catch (error) {
        showMessage(
          error.message || "Unable to verify your subscription. Please retry.",
        );
        return;
      }
    }

    navigate(destination, { replace: true });
  }, [API_BASE_URL, navigate, showMessage]);

  useEffect(() => {
    const result = new URLSearchParams(window.location.hash.slice(1));
    const token = result.get("google_token");
    const googleError = result.get("google_error");

    if (token) {
      let user = {};
      try {
        user = JSON.parse(result.get("google_user") || "{}");
      } catch (error) {
        user = {};
      }
      localStorage.setItem("ventrixcarrosToken", token);
      localStorage.setItem("ventrixcarrosUser", JSON.stringify(user));
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
      void redirectUser(user, token);
      return;
    }

    if (googleError) {
      showMessage(googleError);
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, [redirectUser, showMessage]);

  const handleGoogleLogin = () => {
    if (!API_BASE_URL) {
      showMessage("API URL is not configured.");
      return;
    }
    window.location.href = `${API_BASE_URL}/auth/google?intent=login`;
  };


  const togglePassword = () => {
    setShowPassword((prev) => !prev);
  };

  const handleLogin = async (event) => {
    event.preventDefault();

    setFormMessage("");
    setLoading(true);

    try {
      if (!API_BASE_URL) {
        throw new Error("API URL is not configured.");
      }

      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Unable to log in. Please try again.");
      }

      if (data.otpRequired) {
        setOtpEmail(data.email || email.trim().toLowerCase());
        setOtpCode("");
        showMessage(data.message || "We sent a 6-digit login code to your email.", "success");
        return;
      }

      await finishLogin(data);
    } catch (error) {
      showMessage(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const finishLogin = async (data) => {
    if (!data.token) {
      throw new Error(
        "Login succeeded, but the server did not return a login token.",
      );
    }

    localStorage.setItem("ventrixcarrosToken", data.token);
    if (data.user) {
      localStorage.setItem("ventrixcarrosUser", JSON.stringify(data.user));
    }
    await redirectUser(data.user, data.token);
  };

  const handleVerifyOtp = async (event) => {
    event.preventDefault();
    setFormMessage("");

    if (!/^\d{6}$/.test(otpCode)) {
      showMessage("Enter the 6-digit code from your email.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/auth/verify-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: otpEmail, code: otpCode }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "The code is invalid or expired.");
      }

      await finishLogin(data);
    } catch (error) {
      showMessage(error.message || "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // Sending the password again makes the server email a fresh code.
  const handleResendOtp = (event) => {
    void handleLogin(event);
  };

  const backToPassword = () => {
    setOtpEmail("");
    setOtpCode("");
    setFormMessage("");
  };

  return (
    <>
      <main className="login-wrap">
        <div className="login-box">
          <div className="form-logo-box">
            <img
              className="form-logo"
              src={ventrixlogomark}
              alt="VentrixHire Logo"
            />
          </div>
          <h1 className="login-title">Log in to VentrixHire</h1>
          <p className="login-sub">Access your company hiring dashboard</p>
          <div className="value-prop">
            <h2>Why companies use VentrixHire</h2>
            <p>
              VentrixHire brings jobs, candidates, applications, interviews,
              and hiring insights into one clean dashboard. Recruiters save time
              on manual screening, collaborate faster, and make data-driven
              hiring decisions — from first application to final offer.
            </p>
          </div>
          <div className="login-card">
            <div
              className={`form-message ${
                formMessage ? `show ${messageType}` : ""
              }`}
              role="alert"
              aria-live="polite"
            >
              {formMessage}
            </div>

            {otpEmail ? (
              <form onSubmit={handleVerifyOtp}>
                <p className="form-note" style={{ marginTop: 0, marginBottom: 16 }}>
                  Enter the 6-digit code we sent to <strong>{otpEmail}</strong>. It
                  expires in 5 minutes.
                </p>
                <div className="form-group">
                  <label className="form-label" htmlFor="loginOtp">
                    Login code
                  </label>
                  <input
                    className="form-input"
                    id="loginOtp"
                    name="loginOtp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="6-digit code"
                    value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    autoFocus
                    required
                  />
                </div>
                <button
                  type="submit"
                  className="login_btn login_btn-primary login_btn-block"
                  disabled={loading}
                >
                  {loading ? "Checking..." : "Verify and log in"}
                </button>
                <div className="form-actions" style={{ marginTop: 14 }}>
                  <button type="button" className="forgot" onClick={backToPassword}
                    style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }}>
                    Use a different account
                  </button>
                  <button type="button" className="forgot" onClick={handleResendOtp} disabled={loading}
                    style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }}>
                    Send a new code
                  </button>
                </div>
              </form>
            ) : (
            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label className="form-label" htmlFor="email">
                  Email address
                </label>

                <input
                  className="form-input"
                  type="email"
                  id="email"
                  name="email"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="password">
                  Password
                </label>

                <div className="password-wrap">
                  <input
                    className="form-input"
                    type={showPassword ? "text" : "password"}
                    id="password"
                    name="password"
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />

                  <button
                    type="button"
                    className="toggle-password"
                    onClick={togglePassword}
                    title={showPassword ? "Hide password" : "Show password"}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              <div className="form-actions">
                <label className="remember">
                  <input type="checkbox" id="rememberMe" />
                  Remember me
                </label>

                <Link className="forgot" to="/forgot-password">
                  Forgot password?
                </Link>
              </div>
              <button
                type="submit"
                className="login_btn login_btn-primary login_btn-block"
                id="submitButton"
                disabled={loading}
              >
                {loading ? "Logging in..." : "Log in"}
              </button>
            </form>
            )}
            <div className="login-divider">or</div>
            <button
              type="button"
              className="login_btn login_btn-outline login_btn-block"
              id="googleLoginButton"
              onClick={handleGoogleLogin}
            >
              <svg
                viewBox="0 0 48 48"
                aria-hidden="true"
                style={{ width: "19px", height: "19px" }}
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.72 7.18l7.62 5.91c4.45-4.1 7.14-10.14 7.14-17.56z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.75-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.53 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.83 2.27-8.28 2.27-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="login-footer">
              Don’t have an account?{" "}
              <a href="/signup">Create company account</a>
            </div>
          </div>
        </div>
        <div className="benefits-row">
          <div className="benefit-mini">
            <div className="benefit-mini-icon"><Zap size={22} strokeWidth={2} aria-hidden="true" /></div>
            <div className="benefit-mini-text">
              <strong>AI screening</strong>
              <span>Auto-rank candidates by fit</span>
            </div>
          </div>

          <div className="benefit-mini">
            <div className="benefit-mini-icon"><BarChart3 size={22} strokeWidth={2} aria-hidden="true" /></div>
            <div className="benefit-mini-text">
              <strong>Analytics</strong>
              <span>Track applications &amp; hires</span>
            </div>
          </div>

          <div className="benefit-mini">
            <div className="benefit-mini-icon"><Lock size={22} strokeWidth={2} aria-hidden="true" /></div>
            <div className="benefit-mini-text">
              <strong>Secure</strong>
              <span>Private company data</span>
            </div>
          </div>
        </div>
        <div className="trusted-strip">
          <p className="trusted-label">Trusted by growing teams</p>

          <div className="trusted-logos">
            <span>Northstar</span>
            <span>BrightPath</span>
            <span>Elevate</span>
            <span>Vertex</span>
          </div>
        </div>
      </main>
    </>
  );
}

export default LoginForm;
