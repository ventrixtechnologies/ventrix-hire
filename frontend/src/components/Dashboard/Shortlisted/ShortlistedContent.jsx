import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";

function ShortlistedContent() {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");

  const token = localStorage.getItem("ventrixcarrosToken");
  const navigate = useNavigate();

  const [shortlistEntries, setShortlistEntries] = useState([]);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [search, setSearch] = useState("");
  const [jobFilter, setJobFilter] = useState("");
  const [scoreFilter, setScoreFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  // Logout
  const logOut = useCallback(() => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");
    navigate("/login", { replace: true });
  }, [navigate]);

  // Candidate details
  const getCandidate = (entry) => entry.candidate || entry.Candidate || {};

  // Job details
  const getJob = (entry) => entry.job || entry.Job || {};

  // Find related application
  const getApplication = useCallback(
    (entry) => {
      const candidate = getCandidate(entry);
      const job = getJob(entry);

      const candidateId = entry.candidate_id || candidate.id;
      const jobId = entry.job_id || job.id;

      return (
        applications.find(
          (application) =>
            Number(application.candidate_id || application.candidate?.id) ===
              Number(candidateId) &&
            Number(application.job_id || application.job?.id) === Number(jobId),
        ) || {}
      );
    },
    [applications],
  );

  // Get AI score
  const getScore = useCallback(
    (entry) => {
      const application = getApplication(entry);
      const candidate = getCandidate(entry);

      const raw = application.ai_score ?? candidate.ai_score;

      if (raw === null || raw === undefined || raw === "") {
        return null;
      }

      const score = Number(raw);

      return Number.isFinite(score) ? score : null;
    },
    [getApplication],
  );

  // Candidate initials
  const getInitials = (name) => {
    return (
      String(name || "Candidate")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part.charAt(0).toUpperCase())
        .join("") || "C"
    );
  };

  // AI score category
  const scoreCategory = (score) => {
    if (score === null) return "unscored";
    if (score >= 85) return "high";
    if (score >= 70) return "medium";
    return "low";
  };

  // Application status labels
  const statusLabels = {
    submitted: "Submitted",
    reviewing: "Reviewing",
    shortlisted: "Shortlisted",
    rejected: "Rejected",
    hired: "Hired",
    withdrawn: "Withdrawn",
  };

  // Load shortlist and applications
  const loadShortlist = useCallback(async () => {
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

      const headers = {
        Authorization: `Bearer ${token}`,
      };

      const [shortlistResponse, applicationResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/shortlists`, { headers }),
        fetch(`${API_BASE_URL}/applications`, { headers }),
      ]);

      const shortlistData = await shortlistResponse.json().catch(() => ({}));

      const applicationData = await applicationResponse
        .json()
        .catch(() => ({}));

      if (
        shortlistResponse.status === 401 ||
        applicationResponse.status === 401
      ) {
        logOut();
        return;
      }

      if (!shortlistResponse.ok) {
        throw new Error(
          shortlistData.message || "Could not load your shortlist.",
        );
      }

      if (!applicationResponse.ok) {
        throw new Error(
          applicationData.message || "Could not load application details.",
        );
      }

      const entries = Array.isArray(shortlistData.entries)
        ? shortlistData.entries
        : Array.isArray(shortlistData.shortlists)
          ? shortlistData.shortlists
          : [];

      setShortlistEntries(entries);

      setApplications(
        Array.isArray(applicationData.applications)
          ? applicationData.applications
          : [],
      );
    } catch (err) {
      console.error("Loading shortlist failed:", err);

      setError(
        err.message ||
          "Could not load your shortlist. Please refresh the page.",
      );
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL, token, logOut]);

  useEffect(() => {
    loadShortlist();
  }, [loadShortlist]);

  // Job filter options
  const jobOptions = useMemo(() => {
    const jobs = new Map();

    shortlistEntries.forEach((entry) => {
      const job = getJob(entry);
      const jobId = Number(entry.job_id || job.id);

      if (jobId) {
        jobs.set(String(jobId), job.title || `Job ${jobId}`);
      }
    });

    return Array.from(jobs.entries());
  }, [shortlistEntries]);

  // Application status filter options
  const statusOptions = useMemo(() => {
    const statuses = new Set();

    shortlistEntries.forEach((entry) => {
      const application = getApplication(entry);

      if (application.status) {
        statuses.add(application.status);
      }
    });

    return Array.from(statuses).sort();
  }, [shortlistEntries, getApplication]);

  // Statistics
  const stats = useMemo(() => {
    const scores = shortlistEntries.map((entry) => getScore(entry));

    const jobIds = shortlistEntries
      .map((entry) => {
        const job = getJob(entry);
        return Number(entry.job_id || job.id);
      })
      .filter(Boolean);

    return {
      total: shortlistEntries.length,

      highMatch: scores.filter((score) => score !== null && score >= 85).length,

      jobsRepresented: new Set(jobIds).size,

      missingScore: scores.filter((score) => score === null).length,
    };
  }, [shortlistEntries, getScore]);

  // Filter shortlisted candidates
  const filteredEntries = useMemo(() => {
    const searchValue = search.trim().toLowerCase();

    return shortlistEntries.filter((entry) => {
      const candidate = getCandidate(entry);
      const job = getJob(entry);
      const application = getApplication(entry);
      const score = getScore(entry);

      const searchable = [
        candidate.name,
        candidate.email,
        candidate.current_role,
        candidate.location,
        job.title,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesSearch = !searchValue || searchable.includes(searchValue);

      const matchesJob =
        !jobFilter || String(entry.job_id || job.id) === jobFilter;

      const matchesScore = !scoreFilter || scoreCategory(score) === scoreFilter;

      const matchesStatus =
        !statusFilter || application.status === statusFilter;

      return matchesSearch && matchesJob && matchesScore && matchesStatus;
    });
  }, [
    shortlistEntries,
    search,
    jobFilter,
    scoreFilter,
    statusFilter,
    getApplication,
    getScore,
  ]);

  // Reset filters
  const resetFilters = () => {
    setSearch("");
    setJobFilter("");
    setScoreFilter("");
    setStatusFilter("");
  };

  // Navigate to candidate details
  const viewCandidate = (applicationId) => {
    if (!applicationId) return;

    window.location.href = `candidate-detail.html?applicationId=${encodeURIComponent(
      applicationId,
    )}`;
  };

  // CSV cell formatting
  const csvCell = (value) => {
    let text = String(value ?? "");

    // Prevent spreadsheet formulas from executing.
    if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) {
      text = "'" + text;
    }

    return `"${text.replace(/"/g, '""')}"`;
  };

  // Export filtered candidates
  const exportCSV = () => {
    const rows = filteredEntries.map((entry) => {
      const candidate = getCandidate(entry);
      const job = getJob(entry);
      const application = getApplication(entry);

      return [
        candidate.name,
        candidate.email,
        candidate.current_role,
        candidate.location,
        job.title,
        getScore(entry) ?? "",
        application.status || "",
      ];
    });

    if (!rows.length) {
      window.alert("There are no shortlisted candidates to export.");
      return;
    }

    const csvRows = [
      [
        "Name",
        "Email",
        "Current role",
        "Location",
        "Job",
        "AI score",
        "Application status",
      ],
      ...rows,
    ];

    const csv =
      "\uFEFF" + csvRows.map((row) => row.map(csvCell).join(",")).join("\r\n");

    const blob = new Blob([csv], {
      type: "text/csv;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ventrixcarros-shortlist.csv";

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <main className="page-wrap">
      <div className="container">
        {/* Page Heading */}
        <section className="page-head reveal-up">
          <div>
            <h1 className="page-heading">Shortlisted candidates</h1>

            <p className="page-sub">
              Candidates marked as strong fits and ready for the next hiring
              stage.
            </p>
          </div>

          <div className="head-actions">
            <Link to="/interviews" className="btn btn-primary">
              🎤 Schedule interviews
            </Link>

            <button
              type="button"
              className="btn btn-outline"
              onClick={exportCSV}
              disabled={loading || filteredEntries.length === 0}
            >
              ⬇ Export list
            </button>
          </div>
        </section>

        {/* Statistics */}
        <section className="stats-grid">
          <div className="stat-card reveal-up delay-1">
            <div className="stat-label">Total shortlisted</div>
            <div className="stat-value">{stats.total}</div>
            <div className="stat-note">Candidates saved for your jobs</div>
          </div>

          <div className="stat-card reveal-up delay-2">
            <div className="stat-label">High AI match</div>
            <div className="stat-value">{stats.highMatch}</div>
            <div className="stat-note">Score of 85% or above</div>
          </div>

          <div className="stat-card reveal-up delay-3">
            <div className="stat-label">Jobs represented</div>
            <div className="stat-value">{stats.jobsRepresented}</div>
            <div className="stat-note">Jobs with shortlisted candidates</div>
          </div>

          <div className="stat-card reveal-up delay-3">
            <div className="stat-label">AI score unavailable</div>
            <div className="stat-value">{stats.missingScore}</div>
            <div className="stat-note">Applications not scored yet</div>
          </div>
        </section>

        {/* Filters */}
        <section className="filters reveal-up delay-2">
          <div className="search-wrap shortlist-search">
            <Search className="search-icon" aria-hidden="true" size={18} />

            <input
              type="search"
              id="shortlistSearch"
              className="search-input"
              placeholder="Search candidates, skills or jobs..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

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
            id="scoreFilter"
            className="filter-select"
            value={scoreFilter}
            onChange={(event) => setScoreFilter(event.target.value)}
          >
            <option value="">All AI scores</option>
            <option value="high">High match (85%+)</option>
            <option value="medium">Medium match (70–84%)</option>
            <option value="low">Low match (under 70%)</option>
            <option value="unscored">Not scored</option>
          </select>

          <select
            id="statusFilter"
            className="filter-select"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
          >
            <option value="">All application statuses</option>

            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {statusLabels[status] || status}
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
        </section>

        {/* Candidate Grid */}
        {loading ? (
          <div className="empty-state" role="status">
            <div className="empty-state-icon">◌</div>
            <h3>Loading shortlisted candidates</h3>
            <p>Please wait while we retrieve your shortlist.</p>
          </div>
        ) : error ? (
          <div className="empty-state shortlist-error" role="alert">
            <div className="empty-state-icon">!</div>
            <h3>Unable to load shortlist</h3>
            <p>{error}</p>

            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={loadShortlist}
            >
              Try again
            </button>
          </div>
        ) : filteredEntries.length === 0 ? (
          <div className="empty-state" role="status">
            <div className="empty-state-icon">⌕</div>

            <h3>
              {shortlistEntries.length === 0
                ? "No shortlisted candidates yet"
                : "No matching candidates"}
            </h3>

            <p>
              {shortlistEntries.length === 0
                ? "Open Candidates and choose Shortlist on an applicant to add them here."
                : "Try adjusting your search or filters to find candidates."}
            </p>

            {shortlistEntries.length > 0 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={resetFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <section
            id="candidateGrid"
            className="candidate-grid"
            aria-live="polite"
          >
            {filteredEntries.map((entry, index) => {
              const candidate = getCandidate(entry);
              const job = getJob(entry);
              const application = getApplication(entry);
              const score = getScore(entry);

              const scoreLabel =
                score === null ? "Not scored" : `${Math.round(score)}%`;

              const scoreClass =
                score === null
                  ? "score-unknown"
                  : score >= 85
                    ? "score-high"
                    : score >= 70
                      ? "score-medium"
                      : "score-low";

              const statusLabel = application.status
                ? statusLabels[application.status] || application.status
                : "Not available";

              const skills = Array.isArray(candidate.skills)
                ? candidate.skills
                : [];

              const applicationId = application.id;

              return (
                <article
                  key={`${entry.id || candidate.id}-${job.id || entry.job_id}-${index}`}
                  className="candidate-card reveal-up"
                  style={{
                    animationDelay: `${Math.min(index * 0.04, 0.4)}s`,
                  }}
                >
                  <div className="candidate-top">
                    <div className="candidate-avatar">
                      {getInitials(candidate.name)}
                    </div>

                    <div className="candidate-summary">
                      <div className="candidate-title-row">
                        <h3 className="candidate-name">
                          {candidate.name || "Candidate"}
                        </h3>
                        <span className="star-badge">★ Shortlisted</span>
                      </div>

                      <p className="candidate-role">
                        {candidate.current_role ||
                          (job.title
                            ? `Applied for ${job.title}`
                            : "Candidate profile")}
                      </p>
                    </div>
                  </div>

                  <div className="candidate-meta">
                    <div className="meta-row">
                      <span>AI match</span>
                      <strong className={scoreClass}>{scoreLabel}</strong>
                    </div>

                    <div className="meta-row">
                      <span>Location</span>
                      <strong>{candidate.location || "Not provided"}</strong>
                    </div>

                    <div className="meta-row">
                      <span>Application</span>
                      <strong>{statusLabel}</strong>
                    </div>

                    <div className="meta-row">
                      <span>Job</span>
                      <strong>{job.title || "Not available"}</strong>
                    </div>
                  </div>

                  <div className="skills">
                    {skills.length > 0 ? (
                      skills.map((skill, skillIndex) => (
                        <span
                          className="skill-tag"
                          key={`${
                            typeof skill === "string" ? skill : skill.name
                          }-${skillIndex}`}
                        >
                          {typeof skill === "string"
                            ? skill
                            : skill.name || "Skill"}
                        </span>
                      ))
                    ) : (
                      <span className="stat-note">No skills listed</span>
                    )}
                  </div>

                  <div className="card-actions">
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      disabled={!applicationId}
                      onClick={() => viewCandidate(applicationId)}
                    >
                      View profile
                    </button>

                    <Link to="/interviews" className="btn btn-primary btn-sm">
                      Interview
                    </Link>
                  </div>
                </article>
              );
            })}
          </section>
        )}
      </div>
    </main>
  );
}

export default ShortlistedContent;
