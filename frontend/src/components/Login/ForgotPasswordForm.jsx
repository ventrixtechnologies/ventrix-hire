import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import ventrixlogomark from "../../assets/ventrix-logo-mark.png";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL || ""
).replace(/\/+$/, "");

async function post(path, body) {
  if (!API_BASE_URL) throw new Error("API URL is not configured.");
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const fieldError = Array.isArray(data.errors) ? data.errors[0]?.message : "";
    throw new Error(fieldError || data.message || "Something went wrong. Please try again.");
  }
  return data;
}

// Step 1: enter email and get a code. Step 2: enter the code and a new password.
function ForgotPasswordForm() {
  const navigate = useNavigate();
  const [step, setStep] = useState("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ text: "", type: "error" });

  const show = (text, type = "error") => setMessage({ text, type });

  const requestCode = async (event) => {
    event?.preventDefault();
    show("");
    setLoading(true);
    try {
      const data = await post("/auth/forgot-password", {
        email: email.trim().toLowerCase(),
      });
      setStep("reset");
      setCode("");
      show(data.message || "Check your email for the reset code.", "success");
    } catch (error) {
      show(error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    show("");

    if (!/^\d{6}$/.test(code)) return show("Enter the 6-digit code from the email.");
    if (password.length < 8) return show("Password must be at least 8 characters.");
    if (password !== confirm) return show("The two passwords don't match.");

    setLoading(true);
    try {
      const data = await post("/auth/reset-password", {
        email: email.trim().toLowerCase(),
        code,
        password,
      });
      show(data.message || "Your password was changed.", "success");
      setTimeout(() => navigate("/login", { replace: true }), 1500);
    } catch (error) {
      show(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-wrap">
      <div className="login-box">
        <div className="form-logo-box">
          <img className="form-logo" src={ventrixlogomark} alt="VentrixHire Logo" />
        </div>
        <h1 className="login-title">Reset your password</h1>
        <p className="login-sub">
          {step === "email"
            ? "Enter your account email and we'll send you a 6-digit code."
            : "Enter the code from the email and choose a new password."}
        </p>

        <div className="login-card">
          <div
            className={`form-message ${message.text ? `show ${message.type}` : ""}`}
            role="alert"
            aria-live="polite"
          >
            {message.text}
          </div>

          {step === "email" ? (
            <form onSubmit={requestCode}>
              <div className="form-group">
                <label className="form-label" htmlFor="resetEmail">Email address</label>
                <input
                  className="form-input"
                  type="email"
                  id="resetEmail"
                  autoComplete="email"
                  placeholder="you@company.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="login_btn login_btn-primary login_btn-block"
                disabled={loading}
              >
                {loading ? "Sending..." : "Send reset code"}
              </button>
            </form>
          ) : (
            <form onSubmit={resetPassword}>
              <p className="form-note" style={{ marginTop: 0, marginBottom: 16 }}>
                Code sent to <strong>{email.trim().toLowerCase()}</strong>. It expires in 10 minutes.
              </p>
              <div className="form-group">
                <label className="form-label" htmlFor="resetCode">Reset code</label>
                <input
                  className="form-input"
                  id="resetCode"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="6-digit code"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="newPassword">New password</label>
                <div className="password-wrap">
                  <input
                    className="form-input"
                    type={showPassword ? "text" : "password"}
                    id="newPassword"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff size={18} strokeWidth={2} aria-hidden="true" /> : <Eye size={18} strokeWidth={2} aria-hidden="true" />}
                  </button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label" htmlFor="confirmPassword">Confirm new password</label>
                <input
                  className="form-input"
                  type={showPassword ? "text" : "password"}
                  id="confirmPassword"
                  autoComplete="new-password"
                  placeholder="Type it again"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  required
                />
              </div>
              <button
                type="submit"
                className="login_btn login_btn-primary login_btn-block"
                disabled={loading}
              >
                {loading ? "Saving..." : "Change password"}
              </button>
              <div className="form-actions" style={{ marginTop: 14 }}>
                <button
                  type="button"
                  className="forgot"
                  onClick={() => { setStep("email"); show(""); }}
                  style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }}
                >
                  Change email
                </button>
                <button
                  type="button"
                  className="forgot"
                  onClick={requestCode}
                  disabled={loading}
                  style={{ background: "none", border: 0, padding: 0, cursor: "pointer" }}
                >
                  Send a new code
                </button>
              </div>
            </form>
          )}

          <div className="login-footer">
            Remembered it? <Link to="/login">Back to log in</Link>
          </div>
        </div>
      </div>
    </main>
  );
}

export default ForgotPasswordForm;
