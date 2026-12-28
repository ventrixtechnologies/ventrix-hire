import { trackEvent } from "../../utils/metaPixel";
import { BarChart3, Eye, Lock, Zap } from "lucide-react";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ventrixlogomark from "../../assets/ventrix-logo-mark.png";

// Static icons swapped in when the password is shown or hidden.
const EYE_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.06 12.35a1 1 0 0 1 0-.7 10.75 10.75 0 0 1 19.88 0 1 1 0 0 1 0 .7 10.75 10.75 0 0 1-19.88 0"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF_ICON = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c4.5 0 8.4 2.7 9.94 6.65a1 1 0 0 1 0 .7 10.8 10.8 0 0 1-1.73 2.96"/><path d="M14.08 14.16a3 3 0 0 1-4.24-4.24"/><path d="M17.48 17.5A10.75 10.75 0 0 1 2.06 12.35a1 1 0 0 1 0-.7 10.79 10.79 0 0 1 4.45-5.14"/><path d="m2 2 20 20"/></svg>';

function SignupForm() {
  const navigate = useNavigate();

  useEffect(() => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL || "").replace(/\/+$/, "");

    if (!API_BASE_URL) {
      console.error("API_BASE_URL is missing from environment variables");
      return;
    }

    console.log("API BASE URL:", API_BASE_URL);

    const controller = new AbortController();
    const { signal } = controller;

    let googleAuthError = "";
    let otpCountdownInterval = null;
    let otpStep = false;
    let pendingSignup = null;

    const get = (id) => document.getElementById(id);

    const signupForm = get("signupForm");
    const signupOptions = get("signupOptions");
    const googleSignupButton = get("googleSignupButton");
    const signupFields = get("signupFields");
    const otpGroup = get("otpGroup");
    const otpInput = get("otpCode");
    const otpMessage = get("otpMessage");
    const formMessage = get("formMessage");
    const submitButton = get("submitButton");
    const resendCodeButton = get("resendCodeButton");
    const otpTimer = get("otpTimer");

    if (!signupForm) return;

    // Google authentication redirect
    const handleGoogleAuthRedirect = () => {
      const result = new URLSearchParams(window.location.hash.slice(1));
      const otpRequired = result.get("google_otp_required") === "true";
      const token = result.get("google_token");

      if (otpRequired) {
        let user = {};

        try {
          user = JSON.parse(result.get("google_signup_user") || "{}");
        } catch {
          user = {};
        }

        sessionStorage.setItem(
          "ventrixcarrosPendingSignup",
          JSON.stringify({
            companyName: result.get("google_company_name") || "",
            name: user.name || "",
            email: user.email || "",
          }),
        );
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
        return;
      }

      if (token) {
        let user = {};

        try {
          user = JSON.parse(result.get("google_user") || "{}");
        } catch {
          user = {};
        }

        localStorage.setItem("ventrixcarrosToken", token);
        localStorage.setItem("ventrixcarrosUser", JSON.stringify(user));
        const paymentToken = result.get("google_payment_token");
        if (paymentToken) {
          sessionStorage.setItem("ventrixcarrosPaymentToken", paymentToken);
          trackEvent("CompleteRegistration", { method: "google" });
        }

        sessionStorage.removeItem("ventrixcarrosOnboardingStep");
        sessionStorage.removeItem("ventrixcarrosReturnAfterLogin");
        sessionStorage.removeItem("ventrixcarrosPendingCheckout");

        const allowedDestinations = [
          "/company-profile",
          "/dashboard",
          "/admin-dashboard",
          "/telecaller-support",
          "company-profile.html",
          "dashboard.html",
          "admin-dashboard.html",
          "telecaller-support.html",
        ];

        const next = result.get("google_next");

        const destination = allowedDestinations.includes(next)
          ? next
          : "/dashboard";

        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search,
        );

        window.location.replace(destination);
        return;
      }

      googleAuthError = result.get("google_error") || "";

      if (googleAuthError) {
        window.history.replaceState(
          null,
          "",
          window.location.pathname + window.location.search,
        );
      }
    };

    handleGoogleAuthRedirect();

    // Stop OTP countdown
    const stopOtpCountdown = () => {
      if (otpCountdownInterval !== null) {
        clearInterval(otpCountdownInterval);
        otpCountdownInterval = null;
      }
    };

    // Display messages
    const showMessage = (message, type = "error") => {
      formMessage.textContent = message;
      formMessage.className = `form-message show ${type}`;
    };

    if (googleAuthError) {
      showMessage(googleAuthError);
    }

    // Show / Hide Password
    const setupTogglePassword = (inputId, buttonId) => {
      const input = get(inputId);
      const toggle = get(buttonId);

      if (!input || !toggle) return;

      toggle.addEventListener(
        "click",
        () => {
          const isVisible = input.type === "text";

          input.type = isVisible ? "password" : "text";
          toggle.innerHTML = isVisible ? EYE_ICON : EYE_OFF_ICON;
          toggle.title = isVisible ? "Show password" : "Hide password";

          toggle.setAttribute(
            "aria-label",
            isVisible ? "Show password" : "Hide password",
          );
        },
        { signal },
      );
    };

    setupTogglePassword("password", "togglePassword");
    setupTogglePassword("confirmPassword", "toggleConfirmPassword");

    // Google Signup
    googleSignupButton?.addEventListener(
      "click",
      () => {
        const companyName = get("companyName").value.trim();
        sessionStorage.setItem(
          "ventrixcarrosPendingSignup",
          JSON.stringify({ companyName }),
        );
        sessionStorage.removeItem("ventrixcarrosPaymentToken");

        const query = new URLSearchParams({
          intent: "signup",
          companyName,
        });

        window.location.href = `${API_BASE_URL}/auth/google?${query.toString()}`;
      },
      { signal },
    );


    // Display OTP verification screen
    const showOtpStep = (message) => {
      otpStep = true;

      signupOptions.hidden = true;
      signupFields.hidden = true;

      signupFields.querySelectorAll("[required]").forEach((input) => {
        input.required = false;
      });

      otpGroup.hidden = false;
      otpInput.required = true;

      resendCodeButton.hidden = false;
      otpMessage.textContent = message;

      submitButton.textContent = "Verify email";
    };

    // OTP countdown
    const startOtpCountdown = () => {
      stopOtpCountdown();

      const expiresAt = Date.now() + 60 * 1000;

      resendCodeButton.hidden = false;
      resendCodeButton.disabled = true;

      const updateCountdown = () => {
        const totalSeconds = Math.max(
          0,
          Math.ceil((expiresAt - Date.now()) / 1000),
        );

        const timeText =
          `${Math.floor(totalSeconds / 60)}:` +
          String(totalSeconds % 60).padStart(2, "0");

        otpTimer.textContent = `Code expires in ${timeText}`;

        resendCodeButton.disabled = totalSeconds > 0;

        resendCodeButton.textContent =
          totalSeconds > 0 ? `Resend code in ${timeText}` : "Resend code";

        if (totalSeconds === 0) {
          stopOtpCountdown();
        }
      };

      updateCountdown();

      otpCountdownInterval = window.setInterval(updateCountdown, 1000);
    };

    // Allow only 6 numeric OTP digits
    otpInput.addEventListener(
      "input",
      () => {
        otpInput.value = otpInput.value.replace(/\D/g, "").slice(0, 6);
      },
      { signal },
    );

    // Restore pending signup after page refresh
    const savedSignup = sessionStorage.getItem("ventrixcarrosPendingSignup");

    if (savedSignup) {
      try {
        pendingSignup = JSON.parse(savedSignup);

        if (pendingSignup.email) {
          showOtpStep(`Continue verification for ${pendingSignup.email}.`);

          otpTimer.textContent = "Enter the latest code or resend a new one.";

          resendCodeButton.disabled = false;
          resendCodeButton.textContent = "Resend code";
        }
      } catch {
        sessionStorage.removeItem("ventrixcarrosPendingSignup");
      }
    }

    // Resend OTP
    resendCodeButton.addEventListener(
      "click",
      async () => {
        if (!pendingSignup?.email) {
          showMessage("Please register again to request a code.");
          return;
        }

        resendCodeButton.disabled = true;

        try {
          const response = await fetch(
            `${API_BASE_URL}/auth/register/resend-otp`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                email: pendingSignup.email,
              }),
            },
          );

          const data = await response.json();

          if (!response.ok) {
            throw new Error(data.message || "Could not resend the code.");
          }

          showOtpStep(`Continue verification for ${pendingSignup.email}.`);

          otpTimer.textContent = "Enter the latest code.";

          showMessage(
            data.message || "Verification code sent successfully.",
            "success",
          );

          startOtpCountdown();
        } catch (error) {
          showMessage(error.message || "Could not resend the code.");

          resendCodeButton.disabled = false;
          resendCodeButton.textContent = "Resend code";
        }
      },
      { signal },
    );

    // Signup form submission
    signupForm.addEventListener(
      "submit",
      async (event) => {
        event.preventDefault();

        const companyName = get("companyName").value.trim();
        const inviteCode = get("inviteCode").value.trim();
        const email = get("workEmail").value.trim().toLowerCase();
        const name = get("fullName").value.trim();
        const password = get("password").value;
        const confirmPassword = get("confirmPassword").value;
        const otpCode = otpInput.value.trim();

        // Company validation
        if (!otpStep && !inviteCode && !companyName) {
          showMessage("Enter your company name, or enter an invitation code.");
          return;
        }

        // Invitation code validation
        if (!otpStep && inviteCode && !/^\d{6}$/.test(inviteCode)) {
          showMessage("Enter the 6-digit invitation code from your email.");
          return;
        }

        // Password validation
        if (!otpStep && password.length < 8) {
          showMessage("Password must be at least 8 characters.");
          return;
        }

        if (!otpStep && password !== confirmPassword) {
          showMessage("Passwords do not match.");
          return;
        }

        // OTP validation
        if (otpStep && !/^\d{6}$/.test(otpCode)) {
          showMessage("Enter the 6-digit verification code from your email.");
          otpInput.focus();
          return;
        }

        submitButton.disabled = true;

        submitButton.textContent = otpStep
          ? "Verifying code..."
          : "Creating account...";

        try {
          const response = otpStep
            ? await fetch(`${API_BASE_URL}/auth/verify-otp`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  email: pendingSignup.email,
                  code: otpCode,
                }),
              })
            : await fetch(`${API_BASE_URL}/auth/register`, {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                },
                body: JSON.stringify({
                  companyName,
                  inviteCode,
                  name,
                  email,
                  password,
                  role: "recruiter",
                }),
              });

          const data = await response.json();

          // OTP email delivery failed (account may already exist)
          if (!response.ok) {
            if (!otpStep && response.status === 503) {
              pendingSignup = {
                companyName,
                name,
                email,
              };

              sessionStorage.setItem(
                "ventrixcarrosPendingSignup",
                JSON.stringify(pendingSignup),
              );

              showOtpStep(
                "We couldn't send the code. Select Resend code to try again.",
              );

              otpTimer.textContent =
                "No code sent yet. Resend to start the countdown.";

              showMessage(
                data.message || "Verification email delivery failed.",
              );

              return;
            }

            throw new Error(
              data.message ||
                (otpStep
                  ? "Code verification failed."
                  : "Could not create your account."),
            );
          }

          // Registration successful - move to OTP
          if (!otpStep) {
            pendingSignup = {
              companyName,
              inviteCode,
              name,
              email,
            };

            sessionStorage.setItem(
              "ventrixcarrosPendingSignup",
              JSON.stringify(pendingSignup),
            );

            sessionStorage.removeItem("ventrixcarrosOnboardingStep");
            sessionStorage.removeItem("ventrixcarrosReturnAfterLogin");
            sessionStorage.removeItem("ventrixcarrosPendingCheckout");

            showOtpStep(
              data.message || `A verification code was sent to ${email}.`,
            );

            showMessage(
              "Check your email and enter the verification code.",
              "success",
            );

            startOtpCountdown();
            otpInput.focus();

            return;
          }

          // OTP verification successful
          // Save the normal authentication token if backend returns it.
          if (data.token) {
            localStorage.setItem("ventrixcarrosToken", data.token);
          }

          if (data.user) {
            localStorage.setItem(
              "ventrixcarrosUser",
              JSON.stringify(data.user),
            );
          }

          // Navigate to payment when a payment token is returned.
          if (data.paymentToken) {
            sessionStorage.setItem(
              "ventrixcarrosPaymentToken",
              data.paymentToken,
            );

            sessionStorage.removeItem("ventrixcarrosPendingSignup");

            stopOtpCountdown();

            trackEvent("CompleteRegistration");

            navigate("/payment", { replace: true });

            return;
          }

          // Preserve the existing company-profile flow
          // when the backend returns only a normal login token.
          if (data.token) {
            sessionStorage.removeItem("ventrixcarrosPendingSignup");

            stopOtpCountdown();

            // Demo accounts already have a plan, so they go to the dashboard.
            navigate(data.demo ? "/dashboard" : "/company-profile", { replace: true });

            return;
          }

          throw new Error(
            "Email verified, but authorization or payment details were not returned.",
          );
        } catch (error) {
          showMessage(
            error.message ||
              "We couldn't reach VentrixHire. Check your internet connection and try again.",
          );
        } finally {
          submitButton.disabled = false;

          submitButton.textContent = otpStep
            ? "Verify email"
            : "Create account";
        }
      },
      { signal },
    );

    // Cleanup when component unmounts
    return () => {
      stopOtpCountdown();
      controller.abort();
    };
  }, [navigate]);

  return (
    <main className="signup-wrap">
      <div className="signup-box">
        {/* Logo */}
        <div className="signup-logo reveal-up">
          <img
            className="signup-brand-logo"
            src={ventrixlogomark}
            alt="VentrixHire Logo"
          />
        </div>

        <h1
          style={{ textAlign: "center" }}
          className="signup-title reveal-up delay-1"
        >
          Create your company account
        </h1>

        <p
          style={{ textAlign: "center" }}
          className="signup-sub reveal-up delay-2"
        >
          Get started with VentrixHire in minutes
        </p>

        {/* Value Proposition */}
        <div className="value-prop fade-in delay-3">
          <h2>Why companies use VentrixHire</h2>
          <p>
            VentrixHire brings jobs, candidates, applications, interviews, and
            hiring insights into one clean dashboard. Recruiters save time on
            manual screening, collaborate faster, and make data-driven hiring
            decisions — from first application to final offer.
          </p>
        </div>

        {/* Signup Card */}
        <div className="signup-card fade-in delay-4">
          <div
            className="form-message"
            id="formMessage"
            role="alert"
            aria-live="polite"
          ></div>

          <form id="signupForm">
            <div id="signupFields">
              {/* Company Name and Work Email */}
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="companyName">
                    Company name
                  </label>

                  <input
                    className="form-input"
                    type="text"
                    id="companyName"
                    name="companyName"
                    autoComplete="organization"
                    placeholder="Your Company Ltd."
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="workEmail">
                    Work email
                  </label>

                  <input
                    className="form-input"
                    type="email"
                    id="workEmail"
                    name="workEmail"
                    autoComplete="email"
                    placeholder="you@company.com"
                    required
                  />
                </div>
              </div>

              {/* Invitation Code */}
              <div className="form-group">
                <label className="form-label" htmlFor="inviteCode">
                  Invitation code{" "}
                  <span className="form-note">
                    (leave blank for a new company)
                  </span>
                </label>

                <input
                  className="form-input"
                  type="text"
                  id="inviteCode"
                  name="inviteCode"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter the 6-digit code if invited"
                />
              </div>

              {/* Full Name */}
              <div className="form-group">
                <label className="form-label" htmlFor="fullName">
                  Full name
                </label>

                <input
                  className="form-input"
                  type="text"
                  id="fullName"
                  name="fullName"
                  autoComplete="name"
                  placeholder="Your name"
                  required
                />
              </div>

              {/* Password and Confirm Password */}
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="password">
                    Password
                  </label>

                  <div className="password-wrap">
                    <input
                      className="form-input"
                      type="password"
                      id="password"
                      name="password"
                      autoComplete="new-password"
                      placeholder="Create a password"
                      minLength={8}
                      required
                    />

                    <button
                      type="button"
                      className="toggle-password"
                      id="togglePassword"
                      title="Show password"
                      aria-label="Show password"
                    >
                      <Eye size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>

                  <p className="form-note">At least 8 characters</p>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="confirmPassword">
                    Confirm password
                  </label>

                  <div className="password-wrap">
                    <input
                      className="form-input"
                      type="password"
                      id="confirmPassword"
                      name="confirmPassword"
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      minLength={8}
                      required
                    />

                    <button
                      type="button"
                      className="toggle-password"
                      id="toggleConfirmPassword"
                      title="Show password"
                      aria-label="Show password"
                    >
                      <Eye size={18} strokeWidth={2} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Terms and Conditions */}
              <div className="form-actions">
                <input type="checkbox" id="terms" name="terms" required />

                <label htmlFor="terms">
                  I agree to the{" "}
                  <a href="/terms-and-conditions" target="_blank" rel="noopener noreferrer">
                    Terms and Conditions
                  </a> and{" "}
                  <a href="#">Privacy Policy</a>.
                </label>
              </div>
            </div>

            {/* OTP Verification */}
            <div className="form-group" id="otpGroup" hidden>
              <label className="form-label" htmlFor="otpCode">
                Email verification code
              </label>

              <input
                className="form-input"
                type="text"
                id="otpCode"
                name="otpCode"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="Enter the 6-digit code"
              />

              <p className="form-note" id="otpMessage"></p>

              <p className="form-note" id="otpTimer">
                Code expires in 1:00
              </p>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="btn btn-primary btn-block"
              id="submitButton"
            >
              Create account
            </button>

            {/* Resend Code */}
            <button
              type="button"
              className="btn btn-outline btn-block"
              id="resendCodeButton"
              hidden
              style={{ marginTop: "12px" }}
            >
              Resend code
            </button>
          </form>

          <div className="signup-divider">or</div>

          {/* Google Signup */}
          <section
            className="signup-options"
            id="signupOptions"
            aria-label="Google signup option"
          >
            <button
              type="button"
              className="signup-option"
              id="googleSignupButton"
            >
              <svg viewBox="0 0 48 48" aria-hidden="true">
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
          </section>

          {/* Login Link */}
          <div className="signup-footer">
            Already have an account? <a href="/login">Log in</a>
          </div>
        </div>
      </div>

      {/* Benefits */}
      <div className="benefits-row">
        <div className="benefit-mini fade-in delay-4">
          <div className="benefit-mini-icon"><Zap size={22} strokeWidth={2} aria-hidden="true" /></div>
          <div className="benefit-mini-text">
            <strong>AI screening</strong>
            <span>Auto-rank candidates by fit</span>
          </div>
        </div>

        <div className="benefit-mini fade-in delay-5">
          <div className="benefit-mini-icon"><BarChart3 size={22} strokeWidth={2} aria-hidden="true" /></div>
          <div className="benefit-mini-text">
            <strong>Analytics</strong>
            <span>Track applications &amp; hires</span>
          </div>
        </div>

        <div className="benefit-mini fade-in delay-6">
          <div className="benefit-mini-icon"><Lock size={22} strokeWidth={2} aria-hidden="true" /></div>
          <div className="benefit-mini-text">
            <strong>Secure</strong>
            <span>Private company data</span>
          </div>
        </div>
      </div>
    </main>
  );
}

export default SignupForm;
