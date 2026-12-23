import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import PaymentHeader from "../components/Payment/PaymentHeader";
import "../components/Payment/payment.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL || ""
).replace(/\/+$/, "");

// Same tokens the payment page uses: the signup token first, then the login token.
function authToken() {
  return (
    sessionStorage.getItem("ventrixcarrosPaymentToken") ||
    localStorage.getItem("ventrixcarrosToken") ||
    ""
  );
}

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${authToken()}`,
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.message || "Something went wrong. Please try again.");
    error.status = response.status;
    throw error;
  }
  return data;
}

// Companies prove they are real with a GSTIN (checked instantly) or, if they have
// no GST, a Udyam number (checked by our team). Payment opens once approved.
function VerifyCompany() {
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [stateCode, setStateCode] = useState("");
  const [idType, setIdType] = useState("gstin");
  const [gstin, setGstin] = useState("");
  const [udyam, setUdyam] = useState("");
  // Company logo (required). Starts with the one already on the profile, if any.
  const [logo, setLogo] = useState("");
  const [logoChanged, setLogoChanged] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    if (!authToken()) {
      navigate("/login", { replace: true });
      return;
    }
    api("/company-verification")
      .then((data) => {
        const v = data.verification;
        if (v.verified) {
          navigate("/payment", { replace: true });
          return;
        }
        setInfo(v);
        if (v.stateCode) setStateCode(v.stateCode);
        if (v.udyamNumber) {
          setIdType("udyam");
          setUdyam(v.udyamNumber);
        }
        if (v.gstin) setGstin(v.gstin);
        if (v.logo) setLogo(v.logo);
      })
      .catch((error) => {
        if (error.status === 401) {
          navigate("/login", { replace: true });
          return;
        }
        setMessage({ type: "error", text: error.message });
      })
      .finally(() => setLoading(false));
  }, [navigate]);

  const pickLogo = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      setMessage({ type: "error", text: "Choose a PNG, JPG or WebP logo image." });
      return;
    }
    if (file.size > 250 * 1024) {
      setMessage({ type: "error", text: "Choose a logo image smaller than 250 KB." });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setLogo(String(reader.result));
      setLogoChanged(true);
      setMessage(null);
    };
    reader.onerror = () => setMessage({ type: "error", text: "Could not read that image file." });
    reader.readAsDataURL(file);
  };

  const submit = async (event) => {
    event.preventDefault();
    setMessage(null);

    if (!logo) {
      setMessage({ type: "error", text: "Upload your company logo to continue." });
      return;
    }

    if (!stateCode) {
      setMessage({ type: "error", text: "Select the state where your company is registered." });
      return;
    }

    setSaving(true);
    try {
      const data = await api("/company-verification", {
        method: "POST",
        body: JSON.stringify({
          stateCode,
          ...(idType === "gstin" ? { gstin: gstin.trim() } : { udyamNumber: udyam.trim() }),
          ...(logoChanged ? { logoData: logo } : {}),
        }),
      });
      if (data.verification.verified) {
        setMessage({ type: "success", text: data.message });
        setTimeout(() => navigate("/payment", { replace: true }), 900);
      } else {
        setInfo({ ...info, ...data.verification });
      }
    } catch (error) {
      setMessage({ type: "error", text: error.message });
    } finally {
      setSaving(false);
    }
  };

  const pending = info?.status === "pending";
  const rejected = info?.status === "rejected";

  return (
    <>
      <PaymentHeader />
      <main className="page-wrap">
        <div className="container" style={{ maxWidth: 640 }}>
          <section className="page-head reveal-up">
            <h1 className="page-heading">Verify your company</h1>
            <p className="page-sub">
              To keep VentrixHire safe for job seekers, every company is verified before
              choosing a plan. It takes less than a minute with a GSTIN.
            </p>
          </section>

          <div className="panel reveal-up delay-1">
            {loading ? (
              <p className="panel-sub">Loading...</p>
            ) : pending ? (
              <div>
                <div style={{ marginBottom: 14 }}>
                  <h2 className="panel-title" style={{ marginBottom: 8 }}>We're checking your details</h2>
                  <p className="panel-sub">
                    {info.companyName}'s Udyam number <strong>{info.udyamNumber}</strong> is with
                    our team. This usually takes less than 24 hours, and we'll email you when
                    it's done. Then log in again to choose your plan.
                  </p>
                </div>
                <p className="panel-sub">
                  Have a GSTIN after all? Enter it below and you'll be verified right away.
                </p>
                <button
                  type="button"
                  className="btn btn-outline btn-block"
                  style={{ marginTop: 12 }}
                  onClick={() => {
                    setIdType("gstin");
                    setInfo({ ...info, status: "switching" });
                  }}
                >
                  Use a GSTIN instead
                </button>
              </div>
            ) : (
              <form onSubmit={submit}>
                <div className="panel-head">
                  <h2 className="panel-title">{info?.companyName || "Company"} details</h2>
                  {rejected && (
                    <div className="success-message show error" style={{ textAlign: "left" }}>
                      We couldn't verify your company{info.note ? `: ${info.note}` : "."} Please
                      check the details and try again.
                    </div>
                  )}
                </div>

                <div className="form-grid">
                  <div className="field full">
                    <label htmlFor="companyLogo">Company logo (required)</label>
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <div
                        style={{
                          width: 64, height: 64, flex: "0 0 64px", borderRadius: 14,
                          border: "1px dashed #c6d2ea", background: "#f7f9fd",
                          display: "grid", placeItems: "center", overflow: "hidden",
                        }}
                      >
                        {logo ? (
                          <img src={logo} alt="Company logo preview"
                            style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />
                        ) : (
                          <span style={{ fontSize: 11, color: "#9aa7bb" }}>No logo</span>
                        )}
                      </div>
                      <div style={{ display: "grid", gap: 4 }}>
                        <label htmlFor="companyLogo" className="btn btn-outline" style={{ cursor: "pointer", width: "fit-content" }}>
                          {logo ? "Change logo" : "Upload logo"}
                        </label>
                        <input id="companyLogo" type="file" accept="image/png,image/jpeg,image/webp"
                          onChange={pickLogo} style={{ display: "none" }} />
                        <span style={{ fontSize: 12, color: "var(--muted)" }}>PNG, JPG or WebP, up to 250 KB</span>
                      </div>
                    </div>
                  </div>

                  <div className="field full">
                    <label htmlFor="stateCode">State where the company is registered</label>
                    <select
                      id="stateCode"
                      value={stateCode}
                      onChange={(e) => setStateCode(e.target.value)}
                      required
                    >
                      <option value="">Select a state</option>
                      {(info?.states || []).map((s) => (
                        <option key={s.code} value={s.code}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div style={{ gridColumn: "1 / -1", display: "grid", gap: 6 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: "var(--deep-navy)" }}>
                      Registration type
                    </span>
                    <div className="payment-methods" style={{ marginBottom: 0 }}>
                      {[
                        ["gstin", "GSTIN", "Verified instantly"],
                        ["udyam", "Udyam (MSME) number", "No GST? Our team checks it within 24 hours"],
                      ].map(([value, title, note]) => (
                        <label
                          key={value}
                          className={"payment-method" + (idType === value ? " selected" : "")}
                        >
                          <span className="method-copy" style={{ flex: 1 }}>
                            <strong>{title}</strong>
                            <span>{note}</span>
                          </span>
                          <input
                            type="radio"
                            name="idType"
                            className="method-radio"
                            checked={idType === value}
                            onChange={() => setIdType(value)}
                          />
                        </label>
                      ))}
                    </div>
                  </div>

                  {idType === "gstin" ? (
                    <div className="field full">
                      <label htmlFor="gstin">GSTIN</label>
                      <input
                        id="gstin"
                        value={gstin}
                        maxLength={15}
                        placeholder="e.g. 33ABCDE1234F1Z5"
                        autoComplete="off"
                        onChange={(e) => setGstin(e.target.value.toUpperCase().replace(/\s/g, ""))}
                        required
                      />
                    </div>
                  ) : (
                    <div className="field full">
                      <label htmlFor="udyam">Udyam registration number</label>
                      <input
                        id="udyam"
                        value={udyam}
                        maxLength={19}
                        placeholder="e.g. UDYAM-TN-02-0012345"
                        autoComplete="off"
                        onChange={(e) => setUdyam(e.target.value.toUpperCase().replace(/\s/g, ""))}
                        required
                      />
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  className="btn btn-primary btn-block"
                  style={{ marginTop: 18 }}
                  disabled={saving}
                >
                  {saving ? "Checking..." : idType === "gstin" ? "Verify and continue" : "Submit for review"}
                </button>
              </form>
            )}

            {message && (
              <div className={`success-message show${message.type === "error" ? " error" : ""}`}>
                {message.text}
              </div>
            )}
          </div>
        </div>
      </main>
    </>
  );
}

export default VerifyCompany;
