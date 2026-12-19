import { useCallback, useEffect, useMemo, useState } from "react";

function ApplicationContent() {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");
  const token = localStorage.getItem("ventrixcarrosToken");

  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [jobFilter, setJobFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [scoreFilter, setScoreFilter] = useState("");

  // Logout
  const logOut = useCallback(() => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");
    window.location.href = "/login";
  }, []);

  // Format date
  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    return Number.isNaN(date.getTime())
      ? "—"
      : date.toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        });
  };

  // Application status presentation
  const statusPresentation = (status) => {
    const statusMap = {
      submitted: ["New", "pill-new"],
      reviewing: ["Reviewing", "pill-screened"],
      shortlisted: ["Shortlisted", "pill-interview"],
      rejected: ["Rejected", "pill-rejected"],
      hired: ["Hired", "pill-offer"],
      withdrawn: ["Withdrawn", "pill-rejected"],
    };

    return statusMap[status] || [status || "New", "pill-new"];
  };

  // AI score presentation
  const scorePresentation = (value) => {
    if (value === null || value === undefined || value === "") {
      return { label: "—", level: "none" };
    }

    const score = Number(value);

    if (!Number.isFinite(score)) {
      return { label: "—", level: "none" };
    }

    return {
      label: `${score}%`,
      level: score >= 85 ? "high" : score >= 70 ? "medium" : "low",
    };
  };

  // Load applications
  const loadApplications = useCallback(async () => {
    if (!token) {
      logOut();
      return;
    }

    if (!API_BASE_URL) {
      setError("API configuration is missing.");
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await fetch(`${API_BASE_URL}/applications`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        logOut();
        return;
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Could not load your company applications.",
        );
      }

      setApplications(
        Array.isArray(data.applications) ? data.applications : [],
      );
    } catch (err) {
      console.error("Loading applications failed:", err);
      setError(err.message || "Could not load applications.");
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL, token, logOut]);

  useEffect(() => {
    loadApplications();
  }, [loadApplications]);

  // Job filter options
  const jobOptions = useMemo(() => {
    const jobs = new Map();

    applications.forEach((application) => {
      const job = application.job;

      if (job?.id != null) {
        jobs.set(String(job.id), job.title || `Job ${job.id}`);
      }
    });

    return Array.from(jobs.entries());
  }, [applications]);

  // Application statistics
  const stats = useMemo(() => {
    return {
      total: applications.length,
      submitted: applications.filter((item) => item.status === "submitted")
        .length,
      reviewing: applications.filter((item) => item.status === "reviewing")
        .length,
      shortlisted: applications.filter((item) => item.status === "shortlisted")
        .length,
    };
  }, [applications]);

  // Filter applications
  const filteredApplications = useMemo(() => {
    return applications.filter((application) => {
      const job = application.job || {};
      const score = scorePresentation(application.ai_score);

      const matchesJob = !jobFilter || String(job.id) === jobFilter;

      const matchesStatus =
        !statusFilter || application.status === statusFilter;

      const matchesScore = !scoreFilter || score.level === scoreFilter;

      return matchesJob && matchesStatus && matchesScore;
    });
  }, [applications, jobFilter, statusFilter, scoreFilter]);

  // Reset filters
  const resetFilters = () => {
    setJobFilter("");
    setStatusFilter("");
    setScoreFilter("");
  };

  // Update application status
  const updateApplicationStatus = async (applicationId) => {
    const allowed = [
      "submitted",
      "reviewing",
      "shortlisted",
      "rejected",
      "hired",
    ];

    const entered = window.prompt(
      "Enter status: submitted, reviewing, shortlisted, rejected, or hired",
    );

    if (entered === null) return;

    const status = entered.trim().toLowerCase();

    if (!allowed.includes(status)) {
      window.alert("Please enter one of the listed status values exactly.");
      return;
    }

    try {
      if (status === "shortlisted") {
        const application = applications.find(
          (item) => Number(item.id) === Number(applicationId),
        );

        const candidateId = Number(
          application?.candidate?.id || application?.candidate_id,
        );

        const jobId = Number(application?.job?.id || application?.job_id);

        if (!candidateId || !jobId) {
          throw new Error(
            "This application is missing its candidate or job details.",
          );
        }

        if (
          !window.confirm(
            "Shortlist this candidate and send the congratulations email?",
          )
        ) {
          return;
        }

        const response = await fetch(
          `${API_BASE_URL}/shortlists/jobs/${jobId}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ candidateId }),
          },
        );

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
          logOut();
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "The candidate was not shortlisted.");
        }

        window.alert(
          data.message ||
            "Candidate shortlisted and congratulations email sent.",
        );

        await loadApplications();
        return;
      }

      const response = await fetch(
        `${API_BASE_URL}/applications/${applicationId}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        },
      );

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        logOut();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Could not update the application.");
      }

      await loadApplications();
    } catch (err) {
      window.alert(err.message || "Could not update the application status.");
    }
  };

  // Navigate to candidate details
  const viewCandidate = (candidateId) => {
    if (!candidateId) return;

    window.location.href = `candidate-detail.html?id=${encodeURIComponent(
      candidateId,
    )}`;
  };

  // Logout sidebar link
  useEffect(() => {
    const handleLogoutClick = (event) => {
      const logoutLink = event.target.closest(".nav-item");

      if (logoutLink && logoutLink.textContent.trim().includes("Logout")) {
        event.preventDefault();
        logOut();
      }
    };

    document.addEventListener("click", handleLogoutClick);

    return () => {
      document.removeEventListener("click", handleLogoutClick);
    };
  }, [logOut]);

  return (
    <main className="page-wrap">
      <div className="container">
        {/* Page Heading */}
        <section className="page-head reveal-up">
          <div>
            <h1 className="page-heading">Job applications</h1>
            <p className="page-sub">
              Track every application across your active hiring roles.
            </p>
          </div>
        </section>

        {/* Statistics */}
        <section className="stats-grid">
          <div className="stat-card reveal-up delay-1">
            <div className="stat-label">Total applications</div>
            <div className="stat-value">
              {stats.total.toLocaleString("en-IN")}
            </div>
            <div className="stat-note">Applications for your company</div>
          </div>

          <div className="stat-card reveal-up delay-2">
            <div className="stat-label">Submitted</div>
            <div className="stat-value">{stats.submitted}</div>
            <div className="stat-note">Waiting for review</div>
          </div>

          <div className="stat-card reveal-up delay-3">
            <div className="stat-label">Reviewing</div>
            <div className="stat-value">{stats.reviewing}</div>
            <div className="stat-note">Applications under review</div>
          </div>

          <div className="stat-card reveal-up delay-3">
            <div className="stat-label">Shortlisted</div>
            <div className="stat-value">{stats.shortlisted}</div>
            <div className="stat-note">Candidates shortlisted</div>
          </div>
        </section>

        {/* Filters */}
        <section className="filters reveal-up delay-2">
          <select
            id="jobFilter"
            className="filter-select"
            value={jobFilter}
            onChange={(event) => setJobFilter(event.target.value)}
          >
            <option value="">All jobs</option>

            {jobOptions.map(([id, title]) => (
              <option key={id} value={id}>
                {title}
              </option>
            ))}
          </select>

          <select
            id="statusFilter"
            className="filter-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">All statuses</option>
            <option value="submitted">New</option>
            <option value="reviewing">Reviewing</option>
            <option value="shortlisted">Shortlisted</option>
            <option value="rejected">Rejected</option>
            <option value="hired">Hired</option>
            <option value="withdrawn">Withdrawn</option>
          </select>

          <select
            id="scoreFilter"
            className="filter-select"
            value={scoreFilter}
            onChange={(event) => setScoreFilter(event.target.value)}
          >
            <option value="">All AI scores</option>
            <option value="high">High match (85%+)</option>
            <option value="medium">Medium match (70–84%)</option>
            <option value="low">Low match (under 70%)</option>
          </select>

          <button
            type="button"
            className="btn btn-outline btn-sm filter-reset"
            onClick={resetFilters}
          >
            Reset filters
          </button>
        </section>

        {/* Application Tracker */}
        <section className="panel reveal-up delay-3">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Application tracker</h2>
              <p className="panel-sub">
                Click a candidate to open their detailed profile
              </p>
            </div>

            <span className="ai-badge">
              <span className="live-dot"></span>
              Live applications
            </span>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Applied for</th>
                  <th>AI score</th>
                  <th>Status</th>
                  <th>Applied on</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {loading ? (
                  <tr>
                    <td colSpan="6" className="table-message">
                      Loading your company’s applications...
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan="6" className="table-error">
                      {error}
                    </td>
                  </tr>
                ) : filteredApplications.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="table-message">
                      {applications.length === 0
                        ? "No applications have been submitted to your company’s jobs yet."
                        : "No applications match your filters."}
                    </td>
                  </tr>
                ) : (
                  filteredApplications.map((application) => {
                    const candidate = application.candidate || {};
                    const job = application.job || {};

                    const name = candidate.name || "Candidate";

                    const initials = name
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0])
                      .join("")
                      .toUpperCase();

                    const [statusLabel, statusClass] = statusPresentation(
                      application.status,
                    );

                    const score = scorePresentation(application.ai_score);

                    const candidateId = candidate.id;

                    return (
                      <tr
                        key={application.id}
                        className="application-row"
                        onClick={() => viewCandidate(candidateId)}
                      >
                        <td>
                          <div className="candidate-cell">
                            <div className="candidate-avatar">
                              {initials || "C"}
                            </div>

                            <div className="candidate-info">
                              <span className="candidate-name">{name}</span>

                              <span className="candidate-sub">
                                {candidate.email || "Email not provided"}
                              </span>
                            </div>
                          </div>
                        </td>

                        <td>{job.title || "—"}</td>

                        <td>
                          <span className={`score-${score.level}`}>
                            {score.label}
                          </span>
                        </td>

                        <td>
                          <span className={`pill ${statusClass}`}>
                            {statusLabel}
                          </span>
                        </td>

                        <td>{formatDate(application.created_at)}</td>

                        <td>
                          <div className="row-actions">
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              disabled={!candidateId}
                              onClick={(event) => {
                                event.stopPropagation();
                                viewCandidate(candidateId);
                              }}
                            >
                              View
                            </button>

                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              onClick={(event) => {
                                event.stopPropagation();
                                updateApplicationStatus(application.id);
                              }}
                            >
                              Update
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {!loading &&
            !error &&
            applications.length > 0 &&
            filteredApplications.length === 0 && (
              <div className="empty-state">
                <div className="empty-state-icon">⌕</div>
                <h3>No matching applications</h3>
                <p>Try changing your filters to see more applications.</p>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={resetFilters}
                >
                  Clear filters
                </button>
              </div>
            )}
        </section>
      </div>
    </main>
  );
}

export default ApplicationContent;
