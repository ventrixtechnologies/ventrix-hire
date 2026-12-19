import React, { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { Check, CircleAlert, Eye, Info, Save, X } from "lucide-react";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");

const DEFAULT_BRAND_COLORS = {
  primary: "#4263eb",
  secondary: "#5b4bdb",
  accent: "#20b7a7",
  dark: "#17233f",
};

const INITIAL_FORM = {
  name: "",
  email: "",
  website: "",
  company_size: "1–10 employees",
  industry: "Technology",
  location: "",
};

function CompanyContent() {
  const navigate = useNavigate();
  const shouldReduceMotion = useReducedMotion();
  const token = localStorage.getItem("ventrixcarrosToken");

  const [company, setCompany] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [teamMembers, setTeamMembers] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [brandingSaving, setBrandingSaving] = useState(false);
  const [teamLoading, setTeamLoading] = useState(false);

  const [message, setMessage] = useState(null);
  const [logoPreview, setLogoPreview] = useState(null);

  const [brandColors, setBrandColors] = useState(DEFAULT_BRAND_COLORS);
  const [brandDraft, setBrandDraft] = useState(DEFAULT_BRAND_COLORS);
  const [showColorEditor, setShowColorEditor] = useState(false);

  const [showPreview, setShowPreview] = useState(false);
  const [hasCompany, setHasCompany] = useState(false);

  const logout = useCallback(() => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");
    navigate("/login", { replace: true });
  }, [navigate]);

  const showMessage = (text, type = "error") => {
    setMessage({ text, type });
  };

  const apiRequest = useCallback(
    async (path, options = {}) => {
      if (!API_BASE_URL) {
        throw new Error("VITE_API_BASE_URL is missing from the frontend environment.");
      }

      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        logout();
        throw new Error("Your session expired. Please log in again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "The request could not be completed.");
      }

      return data;
    },
    [token, logout],
  );

  // =========================================
  // FORM HANDLING
  // =========================================

  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // =========================================
  // BRAND COLORS
  // =========================================

  const applyBrandColors = useCallback((colors) => {
    document.documentElement.style.setProperty(
      "--electric-blue",
      colors.primary,
    );

    document.documentElement.style.setProperty(
      "--royal-blue",
      colors.secondary,
    );

    document.documentElement.style.setProperty("--vivid-blue", colors.accent);

    document.documentElement.style.setProperty("--deep-navy", colors.dark);
  }, []);

  const updateCompanyState = (companyData) => {
    setCompany(companyData || null);

    if (!companyData) return;

    setForm({
      name: companyData.name || "",
      email: companyData.email || "",
      website: companyData.website || "",
      company_size: companyData.company_size || "1–10 employees",
      industry: companyData.industry || "Technology",
      location: companyData.location || "",
    });

    setLogoPreview(companyData.logo_data || null);

    const colors = {
      ...DEFAULT_BRAND_COLORS,
      ...(companyData.brand_colors || {}),
    };

    setBrandColors(colors);
    setBrandDraft(colors);
    applyBrandColors(colors);
  };

  // =========================================
  // LOAD COMPANY PROFILE
  // =========================================

  const loadCompany = useCallback(async () => {
    try {
      const data = await apiRequest("/companies/mine");

      updateCompanyState(data.company || null);

      const linked = Boolean(data.company);
      setHasCompany(linked);

      return linked;
    } catch (error) {
      // A user without a linked company may accept an invitation.
      if (error.message === "Your account is not linked to a company.") {
        updateCompanyState(null);
        setHasCompany(false);
        return false;
      }

      throw error;
    }
  }, [apiRequest, applyBrandColors]);

  // =========================================
  // LOAD TEAM MEMBERS
  // =========================================

  const loadTeam = useCallback(
    async (linkedToCompany) => {
      if (!linkedToCompany) {
        setTeamMembers([]);
        return;
      }

      setTeamLoading(true);

      try {
        const data = await apiRequest("/companies/team");

        setTeamMembers(Array.isArray(data.members) ? data.members : []);
      } catch (error) {
        showMessage(error.message || "Could not load team members.");
      } finally {
        setTeamLoading(false);
      }
    },
    [apiRequest],
  );

  // =========================================
  // INITIALIZE PAGE
  // =========================================

  useEffect(() => {
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    let cancelled = false;

    async function initialize() {
      setLoading(true);

      try {
        const linked = await loadCompany();

        if (cancelled) return;

        setHasCompany(linked);
        await loadTeam(linked);
      } catch (error) {
        if (!cancelled) {
          console.error("Loading company profile failed:", error);
          showMessage(error.message || "Could not load company profile.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    initialize();

    return () => {
      cancelled = true;
    };
  }, [token, navigate, loadCompany, loadTeam]);

  // =========================================
  // SAVE COMPANY INFORMATION
  // =========================================

  const saveCompany = async (event) => {
    event.preventDefault();

    if (!event.currentTarget.reportValidity()) return;

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      website: form.website.trim(),
      company_size: form.company_size,
      industry: form.industry,
      location: form.location.trim(),
    };

    setSaving(true);
    setMessage(null);

    try {
      const data = await apiRequest("/companies/mine", {
        method: "PATCH",
        body: JSON.stringify(payload),
      });

      updateCompanyState(data.company);
      setHasCompany(true);

      if (sessionStorage.getItem("ventrixcarrosOnboardingStep") === "profile") {
        sessionStorage.setItem("ventrixcarrosOnboardingStep", "subscription");

        showMessage(
          "Company profile saved. Next, choose a subscription plan.",
          "success",
        );

        window.setTimeout(() => {
          navigate("/subscription#availablePlans");
        }, 1000);

        return;
      }

      showMessage(
        data.message || "Company details saved successfully.",
        "success",
      );

      await loadTeam(true);
    } catch (error) {
      console.error("Saving company profile failed:", error);
      showMessage(error.message || "Could not save company details.");
    } finally {
      setSaving(false);
    }
  };

  // =========================================
  // SAVE BRANDING
  // =========================================

  const saveBranding = async (logoData, colors) => {
    if (!company) {
      showMessage("Load your company profile before changing branding.");
      return false;
    }

    setBrandingSaving(true);

    try {
      const data = await apiRequest("/companies/mine", {
        method: "PATCH",
        body: JSON.stringify({
          name: company.name,
          email: company.email,
          website: company.website || "",
          location: company.location || "",
          industry: company.industry || "",
          company_size: company.company_size || "",
          logo_data: logoData,
          brand_colors: colors,
        }),
      });

      updateCompanyState(data.company);
      showMessage("Company branding saved successfully.", "success");

      return true;
    } catch (error) {
      console.error("Saving company branding failed:", error);
      showMessage(error.message || "Could not save company branding.");
      return false;
    } finally {
      setBrandingSaving(false);
    }
  };

  // =========================================
  // LOGO UPLOAD
  // =========================================

  const handleLogoUpload = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
      showMessage("Choose a PNG, JPG, or WebP logo image.");
      event.target.value = "";
      return;
    }

    if (file.size > 250 * 1024) {
      showMessage("Choose a logo image smaller than 250 KB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = async () => {
      const result = String(reader.result);

      await saveBranding(result, brandColors);
      event.target.value = "";
    };

    reader.onerror = () => {
      showMessage("Could not read that image file.");
      event.target.value = "";
    };

    reader.readAsDataURL(file);
  };

  const removeLogo = async () => {
    if (!company) {
      showMessage("Load your company profile first.");
      return;
    }

    await saveBranding(null, brandColors);
  };

  // =========================================
  // BRAND COLOR EDITOR
  // =========================================

  const openColorEditor = () => {
    setBrandDraft({ ...brandColors });
    setShowColorEditor(true);
  };

  const handleBrandColorChange = (event) => {
    const { name, value } = event.target;

    setBrandDraft((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const saveBrandColors = async () => {
    const saved = await saveBranding(company?.logo_data || null, brandDraft);

    if (saved) {
      setShowColorEditor(false);
    }
  };

  const cancelBrandColors = () => {
    setBrandDraft({ ...brandColors });
    setShowColorEditor(false);
  };

  const resetBranding = async () => {
    if (!company) {
      showMessage("Load your company profile first.");
      return;
    }

    await saveBranding(null, { ...DEFAULT_BRAND_COLORS });
  };

  const useDefaultTheme = async () => {
    if (!company) {
      showMessage("Load your company profile first.");
      return;
    }

    await saveBranding(company.logo_data || null, { ...DEFAULT_BRAND_COLORS });
  };

  // =========================================
  // INVITE TEAM MEMBER
  // =========================================

  const inviteMember = async () => {
    const email = window.prompt(
      "Enter the email of an existing recruiter account:",
    );

    if (!email?.trim()) return;

    try {
      const data = await apiRequest("/companies/invite", {
        method: "POST",
        body: JSON.stringify({
          email: email.trim(),
        }),
      });

      showMessage(data.message || "Invitation sent successfully.", "success");
    } catch (error) {
      showMessage(error.message || "Could not send the invitation.");
    }
  };

  // =========================================
  // ACCEPT INVITATION
  // =========================================

  const acceptInvitation = async () => {
    const code = window.prompt(
      "Enter the 6-digit invitation code from your email:",
    );

    if (!code?.trim()) return;

    try {
      const data = await apiRequest("/companies/invite/accept", {
        method: "POST",
        body: JSON.stringify({
          code: code.trim(),
        }),
      });

      showMessage(data.message || "Invitation accepted.", "success");

      const linked = await loadCompany();

      setHasCompany(linked);
      await loadTeam(linked);
    } catch (error) {
      showMessage(error.message || "Could not accept the invitation.");
    }
  };

  // =========================================
  // PROFILE PREVIEW
  // =========================================

  const openProfilePreview = () => {
    if (!company) {
      showMessage("Save or load your company profile before previewing it.");
      return;
    }

    setShowPreview(true);
  };

  const getValidWebsite = (value) => {
    if (!value) return "";

    try {
      const parsed = new URL(value);

      return ["http:", "https:"].includes(parsed.protocol) ? parsed.href : "";
    } catch {
      return "";
    }
  };

  // =========================================
  // RENDER
  // =========================================

  return (
    <motion.main
      className="page-wrap company-page"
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
            <h1 className="page-title-large">Company Profile</h1>

            <p className="page-sub">
              Manage your company information, branding, and team members.
            </p>
          </div>

          <div className="actions-right">
            <button
              className="btn btn-outline"
              type="button"
              onClick={openProfilePreview}
              disabled={!company}
            >
              <Eye aria-hidden="true" />
              Preview public profile
            </button>

            <button
              className="btn btn-primary"
              type="submit"
              form="companyForm"
              disabled={saving || loading}
            >
              {saving ? (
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

        {/* MESSAGE */}

        {message && (
          <div
            className={`company-message ${
              message.type === "success" ? "message-success" : "message-error"
            }`}
            role="status"
          >
            <span>
              {message.type === "success" ? (
                <Check aria-hidden="true" />
              ) : (
                <CircleAlert aria-hidden="true" />
              )}
            </span>
            <p>{message.text}</p>

            <button
              type="button"
              onClick={() => setMessage(null)}
              aria-label="Dismiss message"
            >
              <X aria-hidden="true" />
            </button>
          </div>
        )}

        {loading && (
          <div className="company-loading">
            <span className="company-spinner" />
            Loading company profile...
          </div>
        )}

        <div className="section-grid">
          {/* LEFT COLUMN */}

          <div>
            {/* COMPANY INFORMATION */}

            <section className="panel reveal-up delay-1">
              <div className="panel-head">
                <div>
                  <div className="panel-title">Company information</div>
                  <div className="panel-sub">
                    Basic details about your organization
                  </div>
                </div>
              </div>

              <form id="companyForm" onSubmit={saveCompany}>
                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="companyName">
                      Company name
                    </label>

                    <input
                      className="form-input"
                      type="text"
                      id="companyName"
                      name="name"
                      value={form.name}
                      onChange={handleFormChange}
                      placeholder="Enter company name"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="companyEmail">
                      Company email
                    </label>

                    <input
                      className="form-input"
                      type="email"
                      id="companyEmail"
                      name="email"
                      value={form.email}
                      onChange={handleFormChange}
                      placeholder="company@example.com"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="website">
                      Website
                    </label>

                    <input
                      className="form-input"
                      type="url"
                      id="website"
                      name="website"
                      value={form.website}
                      onChange={handleFormChange}
                      placeholder="https://yourcompany.com"
                    />
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="companySize">
                      Company size
                    </label>

                    <select
                      className="form-select"
                      id="companySize"
                      name="company_size"
                      value={form.company_size}
                      onChange={handleFormChange}
                    >
                      {[
                        "1–10 employees",
                        "11–50 employees",
                        "51–200 employees",
                        "201–500 employees",
                        "500+ employees",
                      ].map((size) => (
                        <option key={size} value={size}>
                          {size}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="industry">
                      Industry
                    </label>

                    <select
                      className="form-select"
                      id="industry"
                      name="industry"
                      value={form.industry}
                      onChange={handleFormChange}
                    >
                      {[
                        "Technology",
                        "Software / SaaS",
                        "Healthcare",
                        "Finance",
                        "E-commerce",
                        "Other",
                      ].map((industry) => (
                        <option key={industry} value={industry}>
                          {industry}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="location">
                      Headquarters location
                    </label>

                    <input
                      className="form-input"
                      type="text"
                      id="location"
                      name="location"
                      value={form.location}
                      onChange={handleFormChange}
                      placeholder="City, Country"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="founded">
                      Founded year
                    </label>

                    <input
                      className="form-input"
                      type="number"
                      id="founded"
                      placeholder="Not saved yet"
                      disabled
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="description">
                    Company description
                  </label>

                  <textarea
                    className="form-textarea"
                    id="description"
                    placeholder="This field is not saved by the backend yet"
                    disabled
                  />

                  <p className="panel-sub">
                    Founded year and description cannot be saved yet.
                  </p>
                </div>
              </form>
            </section>

            {/* BRANDING */}

            <section
              className="panel reveal-up delay-2"
              style={{ marginTop: "18px" }}
            >
              <div className="panel-head">
                <div>
                  <div className="panel-title">Branding</div>
                  <div className="panel-sub">Logo and brand colors</div>
                </div>

                <button
                  className="btn btn-outline btn-sm"
                  type="button"
                  onClick={resetBranding}
                  disabled={!company || brandingSaving}
                >
                  Reset to default
                </button>
              </div>

              {/* LOGO */}

              <div className="branding-row">
                <div className="logo-preview">
                  {logoPreview ? (
                    <img
                      src={logoPreview}
                      alt={`${company?.name || "Company"} logo`}
                    />
                  ) : (
                    "V"
                  )}
                </div>

                <div className="branding-info">
                  <div className="branding-heading">Company logo</div>

                  <div className="branding-actions">
                    <button
                      className="btn btn-outline btn-sm"
                      type="button"
                      onClick={() =>
                        document.getElementById("companyLogoInput")?.click()
                      }
                      disabled={!company || brandingSaving}
                    >
                      {brandingSaving ? "Saving..." : "Upload logo"}
                    </button>

                    <input
                      type="file"
                      id="companyLogoInput"
                      accept="image/png,image/jpeg,image/webp"
                      hidden
                      onChange={handleLogoUpload}
                    />

                    <button
                      className="btn btn-outline btn-sm"
                      type="button"
                      onClick={removeLogo}
                      disabled={!company || !logoPreview || brandingSaving}
                    >
                      Remove
                    </button>
                  </div>

                  <p className="panel-sub">
                    PNG, JPG, or WebP. Maximum file size: 250 KB.
                  </p>
                </div>
              </div>

              {/* BRAND COLORS */}

              <div className="brand-color-section">
                <div className="branding-heading">Brand colors</div>

                <div className="brand-colors">
                  {[
                    ["primary", "Primary"],
                    ["secondary", "Secondary"],
                    ["accent", "Accent"],
                    ["dark", "Dark"],
                  ].map(([key, label]) => (
                    <div className="brand-color-item" key={key}>
                      <div
                        className="color-swatch"
                        style={{ background: brandColors[key] }}
                        title={`${label}: ${brandColors[key]}`}
                      />
                      <span>{label}</span>
                    </div>
                  ))}
                </div>

                <div className="branding-actions">
                  <button
                    className="btn btn-outline btn-sm"
                    type="button"
                    onClick={openColorEditor}
                    disabled={!company || brandingSaving}
                  >
                    Edit colors
                  </button>

                  <button
                    className="btn btn-outline btn-sm"
                    type="button"
                    onClick={useDefaultTheme}
                    disabled={!company || brandingSaving}
                  >
                    Use default theme
                  </button>
                </div>

                {/* COLOR EDITOR */}

                {showColorEditor && (
                  <div className="brand-color-editor">
                    <div className="brand-color-editor-heading">
                      Customize brand colors
                      <span>Choose your company's color palette.</span>
                    </div>

                    <div className="brand-color-input-grid">
                      {[
                        ["primary", "Primary"],
                        ["secondary", "Secondary"],
                        ["accent", "Accent"],
                        ["dark", "Dark"],
                      ].map(([key, label]) => (
                        <label className="form-label" key={key}>
                          {label}

                          <div className="color-input-control">
                            <input
                              type="color"
                              name={key}
                              value={brandDraft[key]}
                              onChange={handleBrandColorChange}
                            />

                            <span>{brandDraft[key].toUpperCase()}</span>
                          </div>
                        </label>
                      ))}
                    </div>

                    <div className="branding-actions editor-actions">
                      <button
                        className="btn btn-primary btn-sm"
                        type="button"
                        onClick={saveBrandColors}
                        disabled={brandingSaving}
                      >
                        {brandingSaving ? "Saving..." : "Save colors"}
                      </button>

                      <button
                        className="btn btn-outline btn-sm"
                        type="button"
                        onClick={cancelBrandColors}
                        disabled={brandingSaving}
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* INFORMATION NOTICE */}

              <div className="ai-suggest">
                <div className="ai-icon">
                  <Info aria-hidden="true" />
                </div>

                <div className="ai-text">
                  <strong>Profile fields</strong>
                  <span>
                    Company name, email, website, size, industry, and location
                    are saved to your account.
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN */}

          <div>
            {/* TEAM MEMBERS */}

            <section className="panel reveal-up delay-2">
              <div className="panel-head">
                <div>
                  <div className="panel-title">Team members</div>
                  <div className="panel-sub">
                    People with access to this account
                  </div>
                </div>

                <div className="team-header-actions">
                  {!hasCompany ? (
                    <button
                      className="btn btn-outline btn-sm"
                      type="button"
                      onClick={acceptInvitation}
                    >
                      Accept invitation
                    </button>
                  ) : (
                    <button
                      className="btn btn-primary btn-sm"
                      type="button"
                      onClick={inviteMember}
                    >
                      ➕ Invite member
                    </button>
                  )}
                </div>
              </div>

              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Member</th>
                      <th>Role</th>
                      <th>Status</th>
                      <th />
                    </tr>
                  </thead>

                  <tbody>
                    {teamLoading || loading ? (
                      <tr>
                        <td colSpan={4} className="company-table-message">
                          Loading team members...
                        </td>
                      </tr>
                    ) : !hasCompany ? (
                      <tr>
                        <td colSpan={4} className="company-table-message">
                          Accept a company invitation to see its team members.
                        </td>
                      </tr>
                    ) : teamMembers.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="company-table-message">
                          No team members found.
                        </td>
                      </tr>
                    ) : (
                      teamMembers.map((member, index) => {
                        const memberName =
                          member.name || member.email || "Unknown";

                        const initials = memberName
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((part) => part[0] || "")
                          .join("")
                          .toUpperCase();

                        return (
                          <tr key={member.id || member.email || index}>
                            <td>
                              <div className="member-name">
                                <span className="member-avatar">
                                  {initials}
                                </span>

                                <span className="member-details">
                                  <strong>
                                    {member.name || "Unnamed member"}
                                  </strong>
                                  <span>{member.email || "—"}</span>
                                </span>
                              </div>
                            </td>

                            <td>{member.role || "Recruiter"}</td>

                            <td>
                              <span className="status-pill status-active">
                                Active
                              </span>
                            </td>

                            <td />
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              <div className="panel-sub team-note">
                Admins can manage billing, settings, and team members.
                Recruiters can manage jobs, candidates, and interviews.
              </div>
            </section>

            {/* SECURITY */}

            <section
              className="panel reveal-up delay-3"
              style={{ marginTop: "18px" }}
            >
              <div className="panel-head">
                <div>
                  <div className="panel-title">Security & access</div>
                  <div className="panel-sub">
                    Control how people access this account
                  </div>
                </div>
              </div>

              <div className="security-list">
                <div className="security-item">
                  <div>
                    <strong>Two-factor authentication</strong>
                    <span>Require 2FA for all admins</span>
                  </div>

                  <span className="security-value">
                    Login uses email verification codes.
                  </span>
                </div>

                <div className="security-item">
                  <div>
                    <strong>Session timeout</strong>
                    <span>Auto logout after inactivity</span>
                  </div>

                  <span className="security-value">Not configured</span>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {/* PUBLIC PROFILE PREVIEW MODAL */}

      {showPreview && company && (
        <div
          className="company-preview-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowPreview(false);
            }
          }}
          role="presentation"
        >
          <section
            className="company-preview-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="companyPreviewTitle"
            style={{
              borderTopColor: /^#[0-9a-f]{6}$/i.test(brandColors.primary)
                ? brandColors.primary
                : DEFAULT_BRAND_COLORS.primary,
            }}
          >
            <div className="preview-modal-header">
              <div>
                <span className="preview-eyebrow">PUBLIC PROFILE</span>
                <h2>Company profile preview</h2>
              </div>

              <button
                type="button"
                className="preview-close"
                onClick={() => setShowPreview(false)}
                aria-label="Close preview"
              >
                <X aria-hidden="true" />
              </button>
            </div>

            <div className="preview-company-brand">
              <div className="preview-company-logo">
                {company.logo_data ? (
                  <img
                    src={company.logo_data}
                    alt={`${company.name || "Company"} logo`}
                  />
                ) : (
                  (company.name || "V").slice(0, 1).toUpperCase()
                )}
              </div>

              <div>
                <h2 id="companyPreviewTitle">
                  {company.name || "Company profile"}
                </h2>

                <p>{company.industry || "Company"}</p>
              </div>
            </div>

            <div className="preview-details-grid">
              {[
                ["Location", company.location],
                ["Industry", company.industry],
                ["Company size", company.company_size],
              ].map(([label, value]) => (
                <div className="preview-detail-card" key={label}>
                  <span>{label}</span>
                  <strong>{value || "Not provided"}</strong>
                </div>
              ))}
            </div>

            {getValidWebsite(company.website) && (
              <a
                className="preview-website"
                href={getValidWebsite(company.website)}
                target="_blank"
                rel="noopener noreferrer"
              >
                Visit company website ↗
              </a>
            )}

            <p className="preview-disclaimer">
              Preview only. This shows the company details saved to your
              account.
            </p>

            <div className="preview-modal-footer">
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setShowPreview(false)}
              >
                Close preview
              </button>
            </div>
          </section>
        </div>
      )}
    </motion.main>
  );
}

export default CompanyContent;
