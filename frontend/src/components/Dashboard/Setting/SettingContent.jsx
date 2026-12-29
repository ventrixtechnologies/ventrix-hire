import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import {
  Bell,
  CalendarDays,
  Download,
  Globe2,
  Mail,
  Puzzle,
  Save,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL || "").replace(/\/+$/, "");

function downloadJSON(data, fileName) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json;charset=utf-8",
  });

  const fileUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = fileUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();

  window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
}

// CSV version of the export: one row per value, with its place in the data
// (for example "jobs.0.title"), so it opens cleanly in Excel or Sheets.
function downloadCSV(data, fileName) {
  const rows = [["Field", "Value"]];
  const walk = (value, path) => {
    if (value && typeof value === "object") {
      const entries = Array.isArray(value)
        ? value.map((item, index) => [String(index + 1), item])
        : Object.entries(value);
      if (!entries.length) rows.push([path, ""]);
      for (const [key, item] of entries) walk(item, path ? `${path}.${key}` : key);
      return;
    }
    rows.push([path, value === null || value === undefined ? "" : String(value)]);
  };
  walk(data, "");
  const escape = (cell) => `"${String(cell).replace(/"/g, '""')}"`;
  const csv = "\uFEFF" + rows.map((row) => row.map(escape).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const fileUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = fileUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(fileUrl), 1000);
}

function SettingContent() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();

  const [activeTab, setActiveTab] = useState("general");

  const [account, setAccount] = useState({
    name: "",
    email: "",
  });

  const [newEmail, setNewEmail] = useState("");
  const [emailCode, setEmailCode] = useState("");

  const [timeZone, setTimeZone] = useState("Asia/Kolkata");
  const [language, setLanguage] = useState("English");

  const [showEmailCode, setShowEmailCode] = useState(false);

  const [notifications, setNotifications] = useState({
    applications: true,
    interviews: true,
    weekly: false,
    updates: true,
  });

  const [loading, setLoading] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [requestingCode, setRequestingCode] = useState(false);
  const [verifyingCode, setVerifyingCode] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [exportFormat, setExportFormat] = useState("csv");

  const token = localStorage.getItem("ventrixcarrosToken");

  const tabs = [
    { id: "general", label: "General", icon: SlidersHorizontal },
    { id: "notifications", label: "Notifications", icon: Bell },
    { id: "integrations", label: "Integrations", icon: Puzzle },
    { id: "privacy", label: "Privacy & Security", icon: ShieldCheck },
  ];

  const notificationItems = [
    {
      key: "applications",
      title: "New applications",
      description: "Email me when a candidate applies to any job",
    },
    {
      key: "interviews",
      title: "Interview reminders",
      description: "Send reminders before scheduled interviews",
    },
    {
      key: "weekly",
      title: "Weekly summary",
      description: "Weekly email with hiring stats and insights",
    },
    {
      key: "updates",
      title: "Product updates",
      description: "Emails about new features and improvements",
    },
  ];

  const integrations = [
    {
      icon: CalendarDays,
      name: "Google Calendar",
      description: "Sync interviews with your calendar",
      action: "Connect",
    },
    {
      icon: Mail,
      name: "Email (SMTP)",
      description: "Send emails from your company domain",
      action: "Configure",
    },
    {
      icon: Puzzle,
      name: "ATS Integration",
      description: "Push hired candidates to your ATS",
      action: "Connect",
    },
    {
      icon: Globe2,
      name: "Job Boards",
      description: "Publish jobs to external boards automatically",
      action: "Manage",
    },
  ];

  // =========================================
  // LOGOUT
  // =========================================

  const logOut = useCallback(() => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");

    navigate("/login", { replace: true });
  }, [navigate]);

  // =========================================
  // API REQUEST
  // =========================================

  const apiRequest = useCallback(
    async (path, method = "GET", body) => {
      if (!API_BASE_URL) {
        throw new Error("VITE_API_BASE_URL is missing from the frontend environment.");
      }

      const response = await fetch(`${API_BASE_URL}${path}`, {
        method,
        headers: {
          ...(body ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${token}`,
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        logOut();
        throw new Error("Your session expired. Please log in again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "The request could not be completed.");
      }

      return data;
    },
    [token, logOut],
  );

  // =========================================
  // ACCOUNT DETAILS
  // =========================================

  const showAccount = useCallback((user) => {
    if (!user) return;

    setAccount({
      name: user.name || "User",
      email: user.email || "",
    });
  }, []);

  // =========================================
  // LOAD ACCOUNT
  // =========================================

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    let cancelled = false;

    async function loadAccount() {
      setLoading(true);

      // Show saved details immediately.
      try {
        const savedUser = localStorage.getItem("ventrixcarrosUser");

        if (savedUser) {
          showAccount(JSON.parse(savedUser));
        }
      } catch (error) {
        console.error("Could not read saved account details:", error);
      }

      try {
        const data = await apiRequest("/auth/me");

        if (cancelled) return;

        if (!data.user) {
          throw new Error("Could not load account details.");
        }

        showAccount(data.user);

        localStorage.setItem("ventrixcarrosUser", JSON.stringify(data.user));
      } catch (error) {
        if (!cancelled) {
          console.error("Settings account loading error:", error);

          window.alert(
            error.message ||
              "We couldn't load your account details. Refresh the page to try again.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadAccount();

    return () => {
      cancelled = true;
    };
  }, [token, navigate, apiRequest, showAccount]);

  // =========================================
  // UPDATE PROFILE NAME
  // =========================================

  const saveProfile = async () => {
    const name = account.name.trim();

    if (!name) {
      window.alert("Please enter your name.");
      return;
    }

    setSavingProfile(true);

    try {
      const data = await apiRequest("/auth/profile", "PUT", {
        name,
      });

      if (data.user) {
        showAccount(data.user);

        localStorage.setItem("ventrixcarrosUser", JSON.stringify(data.user));
      }

      window.alert("Your name was saved.");
    } catch (error) {
      window.alert(error.message || "Could not save your profile.");
    } finally {
      setSavingProfile(false);
    }
  };

  // =========================================
  // REQUEST EMAIL VERIFICATION CODE
  // =========================================

  const requestEmailCode = async () => {
    const email = newEmail.trim().toLowerCase();

    if (!email) {
      window.alert("Please enter your new email address.");
      return;
    }

    setRequestingCode(true);

    try {
      const data = await apiRequest("/auth/profile/email/request", "POST", {
        email,
      });

      setShowEmailCode(true);

      window.alert(
        data.message || "A verification code was sent to your new email.",
      );
    } catch (error) {
      window.alert(error.message || "Could not send verification code.");
    } finally {
      setRequestingCode(false);
    }
  };

  // =========================================
  // VERIFY NEW EMAIL
  // =========================================

  const verifyEmailCode = async () => {
    const email = newEmail.trim().toLowerCase();
    const code = emailCode.trim();

    if (!/^\d{6}$/.test(code)) {
      window.alert("Please enter the 6-digit verification code.");
      return;
    }

    setVerifyingCode(true);

    try {
      const data = await apiRequest("/auth/profile/email/verify", "POST", {
        email,
        code,
      });

      if (data.user) {
        showAccount(data.user);

        localStorage.setItem("ventrixcarrosUser", JSON.stringify(data.user));
      }

      setNewEmail("");
      setEmailCode("");
      setShowEmailCode(false);

      window.alert("Your email address was verified and updated.");
    } catch (error) {
      window.alert(error.message || "Could not verify your email.");
    } finally {
      setVerifyingCode(false);
    }
  };

  // =========================================
  // EXPORT ACCOUNT DATA
  // =========================================

  const downloadAccountData = async () => {
    setExporting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/auth/export`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const result = await response.json().catch(() => ({}));

      if (response.status === 401 || response.status === 403) {
        logOut();
        return;
      }

      if (!response.ok || !result.data) {
        throw new Error(
          result.message || "Could not export your account data.",
        );
      }

      const date = new Date().toISOString().slice(0, 10);

      if (exportFormat === "json") {
        downloadJSON(result.data, `ventrixhire-account-data-${date}.json`);
      } else {
        downloadCSV(result.data, `ventrixhire-account-data-${date}.csv`);
      }

      window.alert("Your account data has been exported successfully.");
    } catch (error) {
      console.error("Account data export failed:", error);

      window.alert(error.message || "Could not export your account data.");
    } finally {
      setExporting(false);
    }
  };

  // =========================================
  // NOTIFICATION TOGGLE
  // =========================================

  const toggleNotification = (key) => {
    setNotifications((previous) => ({
      ...previous,
      [key]: !previous[key],
    }));
  };

  // =========================================
  // RENDER
  // =========================================

  return (
    <motion.main
      className="page-wrap settings-page"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.35,
        ease: "easeOut",
      }}
    >
      <div className="container">
        {/* PAGE HEADER */}

        <div className="page-head reveal-up">
          <div>
            <h1 className="page-title-large">Settings</h1>

            <p className="page-sub">
              Manage your account preferences, notifications, integrations, and
              security.
            </p>
          </div>

          <div className="actions-right">
            <select
              className="form-select export-format"
              aria-label="Export file format"
              value={exportFormat}
              onChange={(event) => setExportFormat(event.target.value)}
              disabled={exporting}
            >
              <option value="csv">CSV (Excel)</option>
              <option value="json">JSON</option>
            </select>

            <button
              className="btn btn-outline"
              type="button"
              onClick={downloadAccountData}
              disabled={exporting || loading}
            >
              {exporting ? (
                "Exporting..."
              ) : (
                <>
                  <Download aria-hidden="true" />
                  Export my data
                </>
              )}
            </button>

            <button
              className="btn btn-primary"
              type="button"
              onClick={saveProfile}
              disabled={savingProfile || loading}
            >
              {savingProfile ? (
                "Saving..."
              ) : (
                <>
                  <Save aria-hidden="true" />
                  Save changes
                </>
              )}
            </button>
          </div>
        </div>

        {/* SETTINGS TABS */}

        <div className="tabs reveal-up delay-1" role="tablist">
          {tabs.map((tab) => {
            const TabIcon = tab.icon;

            return (
              <button
                key={tab.id}
                type="button"
                className={`tab ${activeTab === tab.id ? "active" : ""}`}
                onClick={() => setActiveTab(tab.id)}
                aria-selected={activeTab === tab.id}
                aria-controls={`${tab.id}-panel`}
                role="tab"
              >
                <TabIcon aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* GENERAL SETTINGS */}

        {activeTab === "general" && (
          <section
            className="panel reveal-up delay-2"
            id="general-panel"
            role="tabpanel"
          >
            <div className="panel-head">
              <div>
                <div className="panel-title">General settings</div>

                <div className="panel-sub">
                  Profile, email, time zone, and language
                </div>
              </div>
            </div>

            {loading ? (
              <div className="settings-loading">
                Loading your account details...
              </div>
            ) : (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  saveProfile();
                }}
              >
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="fullName">
                      Full name
                    </label>

                    <input
                      className="form-input"
                      type="text"
                      id="fullName"
                      name="fullName"
                      placeholder="Enter your full name"
                      value={account.name}
                      onChange={(event) =>
                        setAccount((previous) => ({
                          ...previous,
                          name: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="email">
                      Registered email
                    </label>

                    <input
                      className="form-input"
                      type="email"
                      id="email"
                      name="email"
                      placeholder="Registered email"
                      value={account.email}
                      readOnly
                    />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="timeZone">
                      Time zone
                    </label>

                    <select
                      className="form-select"
                      id="timeZone"
                      name="timeZone"
                      value={timeZone}
                      onChange={(event) => setTimeZone(event.target.value)}
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                      <option value="America/New_York">
                        America/New_York (EST)
                      </option>
                      <option value="Europe/London">Europe/London (GMT)</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="language">
                      Language
                    </label>

                    <select
                      className="form-select"
                      id="language"
                      name="language"
                      value={language}
                      onChange={(event) => setLanguage(event.target.value)}
                    >
                      <option value="English">English</option>
                      <option value="Hindi">Hindi</option>
                      <option value="Spanish">Spanish</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="newEmail">
                      New email address
                    </label>

                    <input
                      className="form-input"
                      type="email"
                      id="newEmail"
                      name="newEmail"
                      placeholder="Enter the email you want to use"
                      value={newEmail}
                      onChange={(event) => setNewEmail(event.target.value)}
                    />
                  </div>

                  <div className="form-group form-action-group">
                    <button
                      className="btn btn-outline"
                      type="button"
                      onClick={requestEmailCode}
                      disabled={requestingCode}
                    >
                      {requestingCode
                        ? "Sending code..."
                        : "Send verification code"}
                    </button>
                  </div>
                </div>

                {showEmailCode && (
                  <div className="form-grid" id="emailCodeSection">
                    <div className="form-group">
                      <label className="form-label" htmlFor="emailChangeCode">
                        Verification code
                      </label>

                      <input
                        className="form-input"
                        type="text"
                        id="emailChangeCode"
                        name="emailChangeCode"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={6}
                        placeholder="Enter the 6-digit code"
                        value={emailCode}
                        onChange={(event) =>
                          setEmailCode(
                            event.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                      />
                    </div>

                    <div className="form-group form-action-group">
                      <button
                        className="btn btn-primary"
                        type="button"
                        onClick={verifyEmailCode}
                        disabled={verifyingCode}
                      >
                        {verifyingCode
                          ? "Verifying..."
                          : "Verify and update email"}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            )}
          </section>
        )}

        {/* NOTIFICATIONS */}

        {activeTab === "notifications" && (
          <section
            className="panel reveal-up delay-2"
            id="notifications-panel"
            role="tabpanel"
          >
            <div className="panel-head">
              <div>
                <div className="panel-title">Notifications</div>

                <div className="panel-sub">
                  Choose what you want to be notified about
                </div>
              </div>
            </div>

            {notificationItems.map((item) => (
              <div className="toggle-row" key={item.key}>
                <div className="toggle-info">
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </div>

                <button
                  type="button"
                  className={`toggle-switch ${
                    notifications[item.key] ? "active" : ""
                  }`}
                  onClick={() => toggleNotification(item.key)}
                  role="switch"
                  aria-checked={notifications[item.key]}
                  aria-label={item.title}
                >
                  <span className="toggle-knob" />
                </button>
              </div>
            ))}

            <p className="settings-note">
              These choices aren't saved to your account yet, so they reset when
              you reload the page. Saving them is coming soon.
            </p>
          </section>
        )}

        {/* INTEGRATIONS */}

        {activeTab === "integrations" && (
          <section
            className="panel reveal-up delay-2"
            id="integrations-panel"
            role="tabpanel"
          >
            <div className="panel-head">
              <div>
                <div className="panel-title">Integrations</div>

                <div className="panel-sub">Connect your favorite tools</div>
              </div>
            </div>

            {integrations.map((integration) => {
              const IntegrationIcon = integration.icon;

              return (
                <div className="integration-row" key={integration.name}>
                  <div className="integration-info">
                    <div className="integration-icon">
                      <IntegrationIcon aria-hidden="true" />
                    </div>

                    <div className="integration-name">
                      <strong>{integration.name}</strong>
                      <span>{integration.description}</span>
                    </div>
                  </div>

                  <button
                    className="btn btn-outline btn-sm"
                    type="button"
                    onClick={() =>
                      window.alert(
                        `${integration.name} integration is not configured yet.`,
                      )
                    }
                  >
                    {integration.action}
                  </button>
                </div>
              );
            })}
          </section>
        )}

        {/* PRIVACY AND SECURITY */}

        {activeTab === "privacy" && (
          <section
            className="panel reveal-up delay-2"
            id="privacy-panel"
            role="tabpanel"
          >
            <div className="panel-head">
              <div>
                <div className="panel-title">Privacy & Security</div>

                <div className="panel-sub">
                  Password, 2FA, and account actions
                </div>
              </div>
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();

                window.alert(
                  "Changing your password here is coming soon. For now, use Forgot password on the log in page.",
                );
              }}
            >
              <div className="form-grid">
                <div className="form-group">
                  <label className="form-label" htmlFor="currentPassword">
                    Current password
                  </label>

                  <input
                    className="form-input"
                    type="password"
                    id="currentPassword"
                    name="currentPassword"
                    autoComplete="current-password"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="newPassword">
                    New password
                  </label>

                  <input
                    className="form-input"
                    type="password"
                    id="newPassword"
                    name="newPassword"
                    autoComplete="new-password"
                  />
                </div>
              </div>

              <div className="settings-form-action">
                <button className="btn btn-outline btn-sm" type="submit">
                  Update password
                </button>
              </div>
            </form>

            <div className="toggle-row">
              <div className="toggle-info">
                <strong>Two-factor authentication (2FA)</strong>
                <span>Add an extra layer of security to your account</span>
              </div>

              <button
                className="btn btn-outline btn-sm"
                type="button"
                onClick={() =>
                  window.alert("Two-step sign-in is already on: we email you a code every time you log in.")
                }
              >
                How it works
              </button>
            </div>

            <div className="privacy-actions">
              <select
                className="form-select export-format"
                aria-label="Export file format"
                value={exportFormat}
                onChange={(event) => setExportFormat(event.target.value)}
                disabled={exporting}
              >
                <option value="csv">CSV (Excel)</option>
                <option value="json">JSON</option>
              </select>

              <button
                className="btn btn-outline"
                type="button"
                onClick={downloadAccountData}
                disabled={exporting}
              >
                {exporting ? (
                  "Exporting..."
                ) : (
                  <>
                    <Download aria-hidden="true" />
                    Download my data
                  </>
                )}
              </button>

              <button
                className="btn btn-danger"
                type="button"
                onClick={() =>
                  window.alert(
                    "Account deletion is not available yet. Please contact your administrator.",
                  )
                }
              >
                <Trash2 aria-hidden="true" />
                Delete my account
              </button>
            </div>
          </section>
        )}
      </div>
    </motion.main>
  );
}

export default SettingContent;
