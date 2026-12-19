import { useEffect, useRef, useState } from "react";
import { Search } from "lucide-react";
import { useInterviews } from "./useInterviews";
import "./interview.css";

function InterviewContent() {
  const {
    interviews,
    shortlistedApplications,
    filteredInterviews,
    roles,
    stats,
    today,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    filters,
    setFilter,
    resetFilters,
    reload,
    scheduleInterview,
    isScheduling,
    generateEmailDraft,
    isGeneratingEmail,
    sendEmail,
    isSendingEmail,
  } = useInterviews();

  const [formMessage, setFormMessage] = useState("");
  const [formError, setFormError] = useState(false);
  const [emailDialogOpen, setEmailDialogOpen] = useState(false);
  const emailDialogRef = useRef(null);
  const [emailStatus, setEmailStatus] = useState("");
  const [emailError, setEmailError] = useState(false);

  const [formValues, setFormValues] = useState({
    applicationId: "",
    interviewer: "",
    date: "",
    time: "",
    mode: "",
    meetingLink: "",
  });

  const [emailValues, setEmailValues] = useState({
    applicationId: "",
    prompt: "",
    recipient: "",
    subject: "",
    body: "",
  });

  useEffect(() => {
    const dialog = emailDialogRef.current;

    if (emailDialogOpen && dialog && !dialog.open) {
      dialog.showModal();
    }
  }, [emailDialogOpen]);

  const updateForm = (name, value) => {
    setFormValues((current) => ({ ...current, [name]: value }));
  };

  const updateEmail = (name, value) => {
    setEmailValues((current) => ({ ...current, [name]: value }));
  };

  const getCandidate = (application) =>
    application?.candidate || application?.Candidate || {};

  const getJob = (application) => application?.job || application?.Job || {};

  const getInterviewCandidate = (interview) =>
    interview?.candidate || interview?.application?.candidate || {};

  const getInterviewJob = (interview) =>
    interview?.application?.job || interview?.job || {};

  const formatDate = (date) => {
    if (!date) return "Date not available";

    const parsed = new Date(`${String(date).slice(0, 10)}T00:00:00`);

    if (Number.isNaN(parsed.getTime())) return date;

    return parsed.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (time) => {
    if (!time) return "Time not available";

    const value = String(time).slice(0, 5);
    const [hours, minutes] = value.split(":");

    if (hours === undefined || minutes === undefined) return time;

    const parsed = new Date();
    parsed.setHours(Number(hours), Number(minutes), 0, 0);

    return parsed.toLocaleTimeString("en-IN", {
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getStatusLabel = (interview) => {
    const status = String(interview.status || "scheduled").toLowerCase();

    if (status === "completed") return "Completed";
    if (status === "cancelled") return "Cancelled";

    if (getInterviewDate(interview) === today) return "Today";
    if (getInterviewDate(interview) < today) return "Past due";

    return "Upcoming";
  };

  const getInterviewDate = (interview) =>
    String(interview.interview_date || "").slice(0, 10);

  const getStatusClass = (interview) => {
    const status = String(interview.status || "scheduled").toLowerCase();

    if (status === "completed") return "completed";
    if (status === "cancelled") return "cancelled";

    if (getInterviewDate(interview) === today) return "today";
    if (getInterviewDate(interview) < today) return "past";

    return "upcoming";
  };

  const handleSchedule = async (event) => {
    event.preventDefault();
    setFormMessage("");
    setFormError(false);

    if (
      formValues.mode === "online" &&
      formValues.meetingLink.trim() &&
      !/^https?:\/\/.+/i.test(formValues.meetingLink.trim())
    ) {
      setFormError(true);
      setFormMessage("Please enter a valid meeting URL.");
      return;
    }

    try {
      await scheduleInterview(formValues.applicationId, {
        interviewer: formValues.interviewer.trim(),
        interview_date: formValues.date,
        interview_time: formValues.time,
        mode: formValues.mode,
        meeting_link:
          formValues.mode === "online" ? formValues.meetingLink.trim() : "",
      });

      setFormMessage("Interview scheduled successfully.");
      setFormValues({
        applicationId: "",
        interviewer: "",
        date: "",
        time: "",
        mode: "",
        meetingLink: "",
      });
    } catch (err) {
      setFormError(true);
      setFormMessage(err.message || "Could not schedule the interview.");
    }
  };

  const handleGenerateEmail = async () => {
    setEmailStatus("");
    setEmailError(false);

    if (!emailValues.prompt.trim()) {
      setEmailError(true);
      setEmailStatus("Please describe the email you want to generate.");
      return;
    }

    try {
      const draft = await generateEmailDraft(
        emailValues.prompt.trim(),
        emailValues.applicationId,
      );

      if (typeof draft === "string") {
        setEmailValues((current) => ({
          ...current,
          body: draft,
        }));
      } else {
        setEmailValues((current) => ({
          ...current,
          subject: draft?.subject || current.subject,
          body: draft?.body || draft?.content || current.body,
        }));
      }

      setEmailStatus("Email draft generated. Review it before sending.");
    } catch (err) {
      setEmailError(true);
      setEmailStatus(err.message || "Could not generate the email.");
    }
  };

  const handleCopyEmail = async () => {
    const content = `Subject: ${emailValues.subject}\n\n${emailValues.body}`;

    try {
      await navigator.clipboard.writeText(content);
      setEmailError(false);
      setEmailStatus("Email copied to clipboard.");
    } catch {
      setEmailError(true);
      setEmailStatus("Unable to copy. Please copy the email manually.");
    }
  };

  const handleOpenGmail = () => {
    const params = new URLSearchParams({
      view: "cm",
      fs: "1",
      to: emailValues.recipient,
      su: emailValues.subject,
      body: emailValues.body,
    });

    window.open(
      `https://mail.google.com/mail/?${params.toString()}`,
      "_blank",
      "noopener,noreferrer",
    );
  };

  const handleSendEmail = async () => {
    setEmailStatus("");
    setEmailError(false);

    if (
      !emailValues.recipient.trim() ||
      !emailValues.subject.trim() ||
      !emailValues.body.trim()
    ) {
      setEmailError(true);
      setEmailStatus("Please enter the recipient, subject, and email body.");
      return;
    }

    try {
      await sendEmail(
        emailValues.recipient.trim(),
        emailValues.subject.trim(),
        emailValues.body.trim(),
        emailValues.applicationId,
      );

      setEmailStatus("Email sent successfully.");
    } catch (err) {
      setEmailError(true);
      setEmailStatus(err.message || "Could not send the email.");
    }
  };

  const handleExport = () => {
    if (!filteredInterviews.length) {
      setFormError(true);
      setFormMessage("There are no interviews to export.");
      return;
    }

    const escapeCSV = (value) => {
      const text = String(value ?? "");
      return `"${text.replace(/"/g, '""')}"`;
    };

    const rows = [
      [
        "Candidate",
        "Email",
        "Job",
        "Interviewer",
        "Date",
        "Time",
        "Mode",
        "Status",
      ],
      ...filteredInterviews.map((interview) => {
        const candidate = getInterviewCandidate(interview);
        const job = getInterviewJob(interview);

        return [
          candidate.name || "",
          candidate.email || "",
          job.title || "",
          interview.interviewer || "",
          getInterviewDate(interview),
          interview.interview_time || interview.time || "",
          interview.mode || "",
          getStatusLabel(interview),
        ];
      }),
    ];

    const csv =
      "\uFEFF" + rows.map((row) => row.map(escapeCSV).join(",")).join("\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ventrixcarros-interview-schedule.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  return (
    <main className="page-wrap interviews-content">
      <div className="container">
        <section className="page-head reveal-up">
          <div>
            <h1 className="page-heading">Interview management</h1>
            <p className="page-sub">
              Schedule, track, and manage candidate interviews.
            </p>
          </div>

          <div className="head-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setEmailDialogOpen(true);
                setEmailStatus("");
              }}
            >
              ✨ AI Email Generator
            </button>

            <button
              type="button"
              className="btn btn-outline"
              onClick={handleExport}
            >
              ↓ Export schedule
            </button>
          </div>
        </section>

        <section className="stats-grid">
          <div className="stat-card reveal-up delay-1">
            <div className="stat-label">Total interviews</div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-note">Scheduled for your company</div>
          </div>

          <div className="stat-card reveal-up delay-2">
            <div className="stat-label">Scheduled today</div>
            <div className="stat-value">{stats.today}</div>
            <div className="stat-note">Interviews on today's date</div>
          </div>

          <div className="stat-card reveal-up delay-3">
            <div className="stat-label">Upcoming</div>
            <div className="stat-value">{stats.upcoming}</div>
            <div className="stat-note">Scheduled for a future date</div>
          </div>

          <div className="stat-card reveal-up delay-3">
            <div className="stat-label">Completed</div>
            <div className="stat-value">{stats.completed}</div>
            <div className="stat-note">Marked completed</div>
          </div>
        </section>

        <section className="interview-toolbar reveal-up">
          <div className="interview-search">
            <Search className="search-icon" aria-hidden="true" size={18} />
            <input
              type="search"
              placeholder="Search candidate, job, or interviewer..."
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              aria-label="Search interviews"
            />
          </div>

          <div className="filters">
            <select
              className="filter-select"
              aria-label="Filter interviews by status"
              value={filters.status}
              onChange={(event) => setFilter("status", event.target.value)}
            >
              <option value="">All interviews</option>
              <option value="today">Today</option>
              <option value="upcoming">Upcoming</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
              <option value="past">Past due</option>
            </select>

            <select
              className="filter-select"
              aria-label="Filter interviews by role"
              value={filters.role}
              onChange={(event) => setFilter("role", event.target.value)}
            >
              <option value="">All roles</option>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.title}
                </option>
              ))}
            </select>

            <button
              type="button"
              className="btn btn-outline btn-sm filter-reset"
              onClick={resetFilters}
            >
              Reset filters
            </button>
          </div>
        </section>

        {error && (
          <div className="interview-alert error" role="alert">
            <span>{error}</span>
            <button type="button" onClick={reload}>
              Try again
            </button>
          </div>
        )}

        <section className="interview-list-section" aria-live="polite">
          <div className="section-heading-row">
            <div>
              <h2 className="section-title">Interview schedule</h2>
              <p className="section-description">
                Review your scheduled candidate meetings.
              </p>
            </div>

            <span className="result-count">
              {filteredInterviews.length} interviews
            </span>
          </div>

          {loading ? (
            <div className="empty-state">
              <div className="empty-state-icon">◷</div>
              <h3>Loading interviews</h3>
              <p>Please wait while we retrieve your schedule.</p>
            </div>
          ) : filteredInterviews.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state-icon">▣</div>
              <h3>No interviews found</h3>
              <p>
                No interviews match your current filters. Try changing your
                search or schedule a new interview.
              </p>
            </div>
          ) : (
            <div className="interview-grid">
              {filteredInterviews.map((interview) => {
                const candidate = getInterviewCandidate(interview);
                const job = getInterviewJob(interview);
                const status = getStatusLabel(interview);
                const statusClass = getStatusClass(interview);
                const initials = (candidate.name || "C")
                  .split(" ")
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0])
                  .join("")
                  .toUpperCase();

                return (
                  <article className="interview-card" key={interview.id}>
                    <div className="interview-card-top">
                      <div className="interview-candidate">
                        <div className="interview-avatar">{initials}</div>

                        <div className="interview-candidate-info">
                          <h3>{candidate.name || "Candidate"}</h3>
                          <p>{candidate.email || "No email provided"}</p>
                        </div>
                      </div>

                      <span className={`interview-status ${statusClass}`}>
                        {status}
                      </span>
                    </div>

                    <div className="interview-role">
                      <span className="detail-label">POSITION</span>
                      <strong>{job.title || "Job position"}</strong>
                    </div>

                    <div className="interview-details">
                      <div className="interview-detail">
                        <span className="detail-icon">▦</span>
                        <div>
                          <span className="detail-label">DATE</span>
                          <strong>
                            {formatDate(getInterviewDate(interview))}
                          </strong>
                        </div>
                      </div>

                      <div className="interview-detail">
                        <span className="detail-icon">◷</span>
                        <div>
                          <span className="detail-label">TIME</span>
                          <strong>
                            {formatTime(
                              interview.interview_time || interview.time,
                            )}
                          </strong>
                        </div>
                      </div>

                      <div className="interview-detail">
                        <span className="detail-icon">♙</span>
                        <div>
                          <span className="detail-label">INTERVIEWER</span>
                          <strong>
                            {interview.interviewer || "Not assigned"}
                          </strong>
                        </div>
                      </div>

                      <div className="interview-detail">
                        <span className="detail-icon">⌖</span>
                        <div>
                          <span className="detail-label">MODE</span>
                          <strong>
                            {String(interview.mode || "Not specified")
                              .replace("_", " ")
                              .replace(/\b\w/g, (letter) =>
                                letter.toUpperCase(),
                              )}
                          </strong>
                        </div>
                      </div>
                    </div>

                    {interview.meeting_link && (
                      <a
                        className="meeting-link"
                        href={interview.meeting_link}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Join meeting ↗
                      </a>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        <section className="panel schedule-panel" id="scheduleSection">
          <div className="panel-head">
            <div>
              <span className="page-eyebrow">NEW APPOINTMENT</span>
              <h2 className="panel-title">Schedule new interview</h2>
              <p className="panel-sub">
                Create an interview slot for a shortlisted candidate.
              </p>
            </div>

            <span className="pill pill-upcoming">Connected</span>
          </div>

          <form onSubmit={handleSchedule}>
            <div className="schedule-grid">
              <div className="field">
                <label htmlFor="applicationSelect">
                  Shortlisted candidate and job
                </label>

                <select
                  id="applicationSelect"
                  required
                  value={formValues.applicationId}
                  onChange={(event) =>
                    updateForm("applicationId", event.target.value)
                  }
                >
                  <option value="">Select candidate and job</option>
                  {shortlistedApplications.map((application) => {
                    const candidate = getCandidate(application);
                    const job = getJob(application);

                    return (
                      <option key={application.id} value={application.id}>
                        {candidate.name || "Candidate"} — {job.title || "Job"}
                      </option>
                    );
                  })}
                </select>
              </div>

              <div className="field">
                <label htmlFor="interviewerName">Interviewer</label>
                <input
                  id="interviewerName"
                  type="text"
                  placeholder="Enter interviewer name"
                  required
                  value={formValues.interviewer}
                  onChange={(event) =>
                    updateForm("interviewer", event.target.value)
                  }
                />
              </div>

              <div className="field">
                <label htmlFor="interviewDate">Date</label>
                <input
                  id="interviewDate"
                  type="date"
                  min={today}
                  required
                  value={formValues.date}
                  onChange={(event) => updateForm("date", event.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="interviewTime">Time</label>
                <input
                  id="interviewTime"
                  type="time"
                  required
                  value={formValues.time}
                  onChange={(event) => updateForm("time", event.target.value)}
                />
              </div>

              <div className="field">
                <label htmlFor="interviewMode">Mode</label>
                <select
                  id="interviewMode"
                  required
                  value={formValues.mode}
                  onChange={(event) => updateForm("mode", event.target.value)}
                >
                  <option value="">Select mode</option>
                  <option value="online">Online</option>
                  <option value="in_person">In person</option>
                  <option value="phone">Phone</option>
                </select>
              </div>

              <div className="field">
                <label htmlFor="meetingLink">Meeting link (online only)</label>
                <input
                  id="meetingLink"
                  type="url"
                  placeholder="https://..."
                  disabled={formValues.mode !== "online"}
                  required={formValues.mode === "online"}
                  value={formValues.meetingLink}
                  onChange={(event) =>
                    updateForm("meetingLink", event.target.value)
                  }
                />
              </div>
            </div>

            {formMessage && (
              <p
                className={`panel-message ${formError ? "error" : "success"}`}
                role="status"
              >
                {formMessage}
              </p>
            )}

            <button
              className="btn btn-primary schedule-submit"
              type="submit"
              disabled={
                isScheduling || loading || shortlistedApplications.length === 0
              }
            >
              {isScheduling ? "Scheduling..." : "Schedule interview"}
            </button>

            {shortlistedApplications.length === 0 && !loading && (
              <p className="form-hint">
                No shortlisted applications are available to schedule.
              </p>
            )}
          </form>
        </section>

        {emailDialogOpen && (
          <dialog
            ref={emailDialogRef}
            className="email-generator-dialog"
            aria-labelledby="emailGeneratorTitle"
            onCancel={(event) => {
              event.preventDefault();
              setEmailDialogOpen(false);
            }}
          >
            <section className="panel email-generator-panel">
              <div className="panel-head">
                <div>
                  <span className="page-eyebrow">AI-POWERED ASSISTANT</span>
                  <h2 className="panel-title" id="emailGeneratorTitle">
                    AI Email Generator
                  </h2>
                  <p className="panel-sub">
                    Generate, review, edit, and send candidate emails.
                  </p>
                </div>

                <button
                  className="btn btn-outline btn-sm"
                  type="button"
                  onClick={() => setEmailDialogOpen(false)}
                >
                  Close
                </button>
              </div>

              <div className="email-generator-grid">
                <div className="field field-wide">
                  <label htmlFor="emailApplicationSelect">
                    Candidate and job (optional)
                  </label>

                  <select
                    id="emailApplicationSelect"
                    value={emailValues.applicationId}
                    onChange={(event) =>
                      updateEmail("applicationId", event.target.value)
                    }
                  >
                    <option value="">Write without candidate context</option>
                    {shortlistedApplications.map((application) => {
                      const candidate = getCandidate(application);
                      const job = getJob(application);

                      return (
                        <option key={application.id} value={application.id}>
                          {candidate.name || "Candidate"} — {job.title || "Job"}
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div className="field field-wide">
                  <label htmlFor="emailPrompt">
                    Describe the email you want
                  </label>
                  <textarea
                    id="emailPrompt"
                    maxLength={2000}
                    rows={3}
                    placeholder="For example: Inform the candidate that they have been shortlisted for the Software Developer position."
                    value={emailValues.prompt}
                    onChange={(event) =>
                      updateEmail("prompt", event.target.value)
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor="emailRecipient">Recipient email</label>
                  <input
                    id="emailRecipient"
                    type="email"
                    maxLength={254}
                    autoComplete="email"
                    placeholder="candidate@example.com"
                    value={emailValues.recipient}
                    onChange={(event) =>
                      updateEmail("recipient", event.target.value)
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor="emailSubject">Email subject</label>
                  <input
                    id="emailSubject"
                    type="text"
                    maxLength={200}
                    placeholder="Generated subject"
                    value={emailValues.subject}
                    onChange={(event) =>
                      updateEmail("subject", event.target.value)
                    }
                  />
                </div>

                <div className="field field-wide">
                  <label htmlFor="emailBody">Email body</label>
                  <textarea
                    id="emailBody"
                    maxLength={12000}
                    rows={9}
                    placeholder="The generated email will appear here. You can edit it before sending."
                    value={emailValues.body}
                    onChange={(event) =>
                      updateEmail("body", event.target.value)
                    }
                  />
                </div>
              </div>

              {emailStatus && (
                <p
                  className={`panel-message ${emailError ? "error" : "success"}`}
                  role="status"
                  aria-live="polite"
                >
                  {emailStatus}
                </p>
              )}

              <div className="email-actions">
                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={handleGenerateEmail}
                  disabled={isGeneratingEmail}
                >
                  {isGeneratingEmail ? "Generating..." : "✨ Generate Email"}
                </button>

                <button
                  className="btn btn-outline"
                  type="button"
                  onClick={handleCopyEmail}
                  disabled={!emailValues.subject && !emailValues.body}
                >
                  Copy Email
                </button>

                <button
                  className="btn btn-outline gmail-btn"
                  type="button"
                  onClick={handleOpenGmail}
                  disabled={!emailValues.recipient || !emailValues.body}
                >
                  Open Gmail ↗
                </button>

                <button
                  className="btn btn-primary"
                  type="button"
                  onClick={handleSendEmail}
                  disabled={isSendingEmail}
                >
                  {isSendingEmail ? "Sending..." : "Send Email"}
                </button>
              </div>
            </section>
          </dialog>
        )}
      </div>
    </main>
  );
}

export default InterviewContent;
