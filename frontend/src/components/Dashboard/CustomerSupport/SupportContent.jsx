import { useState } from "react";
import ventrixLogo from "../../../assets/ventrix-logo-mark.png";

function SupportContent() {
  const [formData, setFormData] = useState({
    customer_name: "",
    phone_number: "",
    email: "",
    company_name: "",
    subject: "",
    priority: "medium",
    description: "",
  });

  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    const form = event.currentTarget;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    setMessage("");
    setMessageType("");

    if (!API_BASE_URL) {
      setMessage("API configuration is missing.");
      setMessageType("error");
      return;
    }

    setIsSubmitting(true);

    const queryData = {
      customer_name: formData.customer_name.trim(),
      phone_number: formData.phone_number.trim(),
      email: formData.email.trim(),
      company_name: formData.company_name.trim(),
      subject: formData.subject.trim(),
      priority: formData.priority,
      description: formData.description.trim(),
    };

    try {
      const response = await fetch(`${API_BASE_URL}/support`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(queryData),
      });

      const result = await response.json().catch(() => ({}));

      if (!response.ok) {
        const validationMessage = result.errors?.[0]?.message;

        throw new Error(
          validationMessage ||
            result.message ||
            "Unable to submit your support request.",
        );
      }

      setMessage(
        "Your enquiry has been submitted successfully. Our telecaller team will contact you.",
      );

      setMessageType("success");

      setFormData({
        customer_name: "",
        phone_number: "",
        email: "",
        company_name: "",
        subject: "",
        priority: "medium",
        description: "",
      });
    } catch (error) {
      setMessage(error.message || "Something went wrong. Please try again.");
      setMessageType("error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="page-wrap support-page">
      <div className="container">
        {/* Page Header */}
        <div className="page-head">
          <a href="/" aria-label="VentrixCarros home">
            <img
              src={ventrixLogo}
              alt="VentrixCarros Logo"
              className="support-logo"
            />
          </a>

          <h1 className="page-title-large">Customer Support</h1>

          <p className="page-sub">
            Submit your query and our support team will help you.
          </p>
        </div>

        {/* Support Layout */}
        <div className="support-layout">
          {/* Support Form */}
          <section className="support-form-card">
            <div className="support-card-heading">
              <div>
                <h2>Submit a support request</h2>
                <p>Tell us how we can help you.</p>
              </div>

              <span className="support-icon" aria-hidden="true">
                ?
              </span>
            </div>

            <form id="supportForm" onSubmit={handleSubmit}>
              {/* Customer Name */}
              <div className="support-field">
                <label htmlFor="customerName">Customer name *</label>

                <input
                  type="text"
                  id="customerName"
                  name="customer_name"
                  value={formData.customer_name}
                  onChange={handleChange}
                  maxLength={150}
                  placeholder="Enter your full name"
                  autoComplete="name"
                  required
                />
              </div>

              {/* Phone Number */}
              <div className="support-field">
                <label htmlFor="phoneNumber">Phone number *</label>

                <input
                  type="tel"
                  id="phoneNumber"
                  name="phone_number"
                  value={formData.phone_number}
                  onChange={handleChange}
                  maxLength={20}
                  placeholder="Enter your phone number"
                  autoComplete="tel"
                  required
                />
              </div>

              {/* Email Address */}
              <div className="support-field">
                <label htmlFor="customerEmail">Email address *</label>

                <input
                  type="email"
                  id="customerEmail"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  maxLength={255}
                  placeholder="Enter your email address"
                  autoComplete="email"
                  required
                />
              </div>

              {/* Company Name */}
              <div className="support-field">
                <label htmlFor="companyName">Company name *</label>

                <input
                  type="text"
                  id="companyName"
                  name="company_name"
                  value={formData.company_name}
                  onChange={handleChange}
                  maxLength={150}
                  placeholder="Enter your company name"
                  autoComplete="organization"
                  required
                />
              </div>

              {/* Subject */}
              <div className="support-field">
                <label htmlFor="subject">Subject *</label>

                <input
                  type="text"
                  id="subject"
                  name="subject"
                  value={formData.subject}
                  onChange={handleChange}
                  maxLength={200}
                  placeholder="Briefly describe your issue"
                  required
                />
              </div>

              {/* Priority */}
              <div className="support-field">
                <label htmlFor="priority">Priority *</label>

                <select
                  id="priority"
                  name="priority"
                  value={formData.priority}
                  onChange={handleChange}
                  required
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              {/* Description */}
              <div className="support-field">
                <label htmlFor="description">Description *</label>

                <textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  minLength={10}
                  maxLength={5000}
                  rows={6}
                  placeholder="Explain your issue in detail"
                  required
                />

                <span className="field-hint">
                  Enter between 10 and 5000 characters.
                </span>
              </div>

              {/* Form Message */}
              {message && (
                <div
                  className={`support-message ${messageType}`}
                  role="status"
                  aria-live="polite"
                >
                  {message}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                className="btn btn-primary support-submit"
                id="submitSupportButton"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Submitting..." : "Submit support request"}
              </button>
            </form>
          </section>

          {/* Support Information */}
          <aside className="support-info-card">
            <h2>How support works</h2>

            <div className="support-info-item">
              <span className="support-step">01</span>

              <div>
                <strong>Submit your request</strong>
                <p>Describe the issue you are experiencing.</p>
              </div>
            </div>

            <div className="support-info-item">
              <span className="support-step">02</span>

              <div>
                <strong>Ticket is created</strong>
                <p>Your request is saved in our support system.</p>
              </div>
            </div>

            <div className="support-info-item">
              <span className="support-step">03</span>

              <div>
                <strong>Support team reviews it</strong>
                <p>Our team can review and update your ticket status.</p>
              </div>
            </div>

            {/* Support Note */}
            <div className="support-note">
              <strong>Need help?</strong>

              <p>
                Please provide clear details so our team can understand your
                issue.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default SupportContent;
