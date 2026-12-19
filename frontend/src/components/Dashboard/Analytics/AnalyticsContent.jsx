import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";

const COLORS = [
  "#2c83f8",
  "#274cdc",
  "#7c3aed",
  "#059669",
  "#d97706",
  "#dc2626",
];

const STATUSES = [
  "submitted",
  "reviewing",
  "shortlisted",
  "interview",
  "hired",
  "closed",
];

const STATUS_LABELS = {
  submitted: "New",
  reviewing: "Reviewing",
  shortlisted: "Shortlisted",
  interview: "Interview",
  hired: "Hired",
  closed: "Closed",
};

function getAppDate(app) {
  const value = app.created_at || app.createdAt;
  return value ? new Date(value) : null;
}

function getJobTitle(app) {
  const job = app.job || app.Job || {};
  return job.title || "Untitled job";
}

function getCandidate(app) {
  return app.candidate || app.Candidate || {};
}

function getShortlistKey(entry) {
  const candidateId =
    entry.candidate_id || (entry.candidate || entry.Candidate || {}).id;

  const jobId = entry.job_id || (entry.job || entry.Job || {}).id;

  return `${Number(candidateId)}:${Number(jobId)}`;
}

function getApplicationKey(app) {
  return `${Number(app.candidate_id)}:${Number(app.job_id)}`;
}

function AnalyticsContent() {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");

  const token = localStorage.getItem("ventrixcarrosToken");

  const [period, setPeriod] = useState("30");

  const [allApplications, setAllApplications] = useState([]);
  const [allShortlists, setAllShortlists] = useState([]);
  const [allInterviews, setAllInterviews] = useState([]);

  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");

  // -----------------------------------------
  // API HELPERS
  // -----------------------------------------

  const logout = () => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");
    window.location.href = "/login";
  };

  const readJSON = async (response) => {
    return response.json().catch(() => ({}));
  };

  // -----------------------------------------
  // LOAD ANALYTICS
  // -----------------------------------------

  useEffect(() => {
    let cancelled = false;

    const loadAnalytics = async () => {
      if (!token) {
        logout();
        return;
      }

      if (!API_BASE_URL) {
        setErrorMessage("API configuration is missing.");
        setLoading(false);
        return;
      }

      setLoading(true);
      setErrorMessage("");

      try {
        const headers = {
          Authorization: `Bearer ${token}`,
        };

        const [applicationResponse, shortlistResponse, interviewResponse] =
          await Promise.all([
            fetch(`${API_BASE_URL}/applications`, { headers }),
            fetch(`${API_BASE_URL}/shortlists`, { headers }),
            fetch(`${API_BASE_URL}/interviews`, { headers }),
          ]);

        const [applicationData, shortlistData, interviewData] =
          await Promise.all([
            readJSON(applicationResponse),
            readJSON(shortlistResponse),
            readJSON(interviewResponse),
          ]);

        if (cancelled) return;

        const responses = [
          applicationResponse,
          shortlistResponse,
          interviewResponse,
        ];

        if (responses.some((response) => response.status === 401)) {
          logout();
          return;
        }

        if (!applicationResponse.ok) {
          throw new Error(
            applicationData.message || "Could not load application analytics.",
          );
        }

        if (!shortlistResponse.ok) {
          throw new Error(
            shortlistData.message || "Could not load shortlist analytics.",
          );
        }

        if (!interviewResponse.ok) {
          throw new Error(
            interviewData.message || "Could not load interview analytics.",
          );
        }

        setAllApplications(
          Array.isArray(applicationData.applications)
            ? applicationData.applications
            : [],
        );

        setAllShortlists(
          Array.isArray(shortlistData.entries) ? shortlistData.entries : [],
        );

        setAllInterviews(
          Array.isArray(interviewData.interviews)
            ? interviewData.interviews
            : [],
        );
      } catch (error) {
        if (!cancelled) {
          console.error("Could not load analytics:", error);

          setErrorMessage(
            error.message ||
              "Could not load analytics. Make sure the backend is running, then refresh.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadAnalytics();

    return () => {
      cancelled = true;
    };
  }, []);

  // -----------------------------------------
  // FILTER APPLICATIONS BY PERIOD
  // -----------------------------------------

  const applications = useMemo(() => {
    const days = Number(period) || 30;
    const cutoff = Date.now() - days * 86400000;

    return allApplications.filter((app) => {
      const date = getAppDate(app);

      return !date || Number.isNaN(date.getTime()) || date.getTime() >= cutoff;
    });
  }, [allApplications, period]);

  // -----------------------------------------
  // SHORTLIST HELPERS
  // -----------------------------------------

  const shortlistKeys = useMemo(() => {
    return new Set(allShortlists.map(getShortlistKey));
  }, [allShortlists]);

  const isShortlisted = (app) => {
    return (
      app.status === "shortlisted" || shortlistKeys.has(getApplicationKey(app))
    );
  };

  // -----------------------------------------
  // INTERVIEW HELPERS
  // -----------------------------------------

  const applicationIds = useMemo(() => {
    return new Set(allInterviews.map((item) => Number(item.application_id)));
  }, [allInterviews]);

  // -----------------------------------------
  // KPI CALCULATIONS
  // -----------------------------------------

  const totalApplications = applications.length;

  const shortlistedCount = applications.filter(isShortlisted).length;

  const interviewedCount = applications.filter((app) =>
    applicationIds.has(Number(app.id)),
  ).length;

  const hiredCount = applications.filter(
    (app) => app.status === "hired",
  ).length;

  const shortlistRate = totalApplications
    ? ((shortlistedCount / totalApplications) * 100).toFixed(1)
    : "0";

  const interviewRate = totalApplications
    ? ((interviewedCount / totalApplications) * 100).toFixed(1)
    : "0";

  // -----------------------------------------
  // APPLICATION CHART
  // -----------------------------------------

  const chartData = useMemo(() => {
    const days = Number(period) || 30;
    const bins = 6;
    const interval = days / bins;
    const counts = Array(bins).fill(0);
    const now = Date.now();

    applications.forEach((app) => {
      const date = getAppDate(app);

      if (!date || Number.isNaN(date.getTime())) return;

      const age = (now - date.getTime()) / 86400000;

      const index = bins - 1 - Math.floor(age / interval);

      if (index >= 0 && index < bins) {
        counts[index]++;
      }
    });

    const max = Math.max(...counts, 1);

    return counts.map((count, index) => ({
      count,
      height: count ? Math.max(8, (count / max) * 100) : 3,
      label: days <= 7 ? `Day ${index + 1}` : `Period ${index + 1}`,
    }));
  }, [applications, period]);

  // -----------------------------------------
  // PIPELINE CALCULATIONS
  // -----------------------------------------

  const pipelineCounts = useMemo(() => {
    const counts = {
      submitted: 0,
      reviewing: 0,
      shortlisted: 0,
      interview: 0,
      hired: 0,
      closed: 0,
    };

    applications.forEach((app) => {
      if (app.status === "hired") {
        counts.hired++;
      } else if (app.status === "rejected" || app.status === "withdrawn") {
        counts.closed++;
      } else if (applicationIds.has(Number(app.id))) {
        counts.interview++;
      } else if (isShortlisted(app)) {
        counts.shortlisted++;
      } else if (app.status === "reviewing") {
        counts.reviewing++;
      } else {
        counts.submitted++;
      }
    });

    return counts;
  }, [applications, applicationIds, shortlistKeys]);

  const pipelineTotal = applications.length;

  const donutBackground = useMemo(() => {
    if (!pipelineTotal) {
      return "radial-gradient(circle at center, var(--white) 57%, transparent 58%), conic-gradient(var(--light-blue) 0 100%)";
    }

    let cursor = 0;

    const segments = STATUSES.map((status, index) => {
      const start = (cursor / pipelineTotal) * 100;

      cursor += pipelineCounts[status];

      const end = (cursor / pipelineTotal) * 100;

      return `${COLORS[index]} ${start}% ${end}%`;
    });

    return `radial-gradient(circle at center, var(--white) 57%, transparent 58%), conic-gradient(${segments.join(",")})`;
  }, [pipelineCounts, pipelineTotal]);

  // -----------------------------------------
  // AI SCORE COVERAGE
  // -----------------------------------------

  const scoredCount = applications.filter(
    (app) =>
      app.ai_score !== null &&
      app.ai_score !== undefined &&
      app.ai_score !== "",
  ).length;

  const missingScoreCount = totalApplications - scoredCount;

  const scoredPercent = totalApplications
    ? (scoredCount / totalApplications) * 100
    : 0;

  const missingPercent = totalApplications
    ? (missingScoreCount / totalApplications) * 100
    : 0;

  // -----------------------------------------
  // AI INSIGHTS
  // -----------------------------------------

  const newApplications = applications.filter(
    (app) => app.status === "submitted",
  ).length;

  const insightOneTitle = newApplications
    ? `${newApplications} application${newApplications === 1 ? "" : "s"} waiting for review`
    : "No new applications waiting";

  const insightOneText = newApplications
    ? "Review these applications from the Applications page."
    : "There are no submitted applications in this period.";

  const insightTwoTitle = totalApplications
    ? `${scoredCount} of ${totalApplications} applications have an AI score`
    : "No application data for this period";

  const insightTwoText =
    totalApplications && scoredCount < totalApplications
      ? "AI scores are only shown when they have been saved on an application."
      : "These summaries are calculated from records stored in your backend.";

  // -----------------------------------------
  // ROLE PERFORMANCE
  // -----------------------------------------

  const roleRows = useMemo(() => {
    const rows = new Map();

    applications.forEach((app) => {
      const title = getJobTitle(app);

      if (!rows.has(title)) {
        rows.set(title, {
          total: 0,
          shortlisted: 0,
          interviews: 0,
        });
      }

      const row = rows.get(title);

      row.total++;

      if (isShortlisted(app)) {
        row.shortlisted++;
      }

      if (applicationIds.has(Number(app.id))) {
        row.interviews++;
      }
    });

    return [...rows.entries()].sort((a, b) => b[1].total - a[1].total);
  }, [applications, shortlistKeys, applicationIds]);

  // -----------------------------------------
  // CSV EXPORT
  // -----------------------------------------

  const exportReport = () => {
    if (!applications.length) {
      alert("There is no application data to export for this period.");
      return;
    }

    const rows = applications.map((app) => {
      const candidate = getCandidate(app);

      const status =
        isShortlisted(app) && app.status !== "hired"
          ? "shortlisted"
          : app.status;

      return [
        candidate.name || "",
        candidate.email || "",
        getJobTitle(app),
        status || "",
        app.ai_score ?? "",
        app.created_at || app.createdAt || "",
      ];
    });

    const csvData = [
      ["Candidate", "Email", "Job", "Status", "AI score", "Applied at"],
      ...rows,
    ];

    const csv = csvData
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `ventrixcarros-analytics-${period}-days.csv`;

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  // -----------------------------------------
  // RENDER
  // -----------------------------------------

  return (
    <main className="page-wrap analytics-page">
      <div className="container">
        {/* Error Message */}
        {errorMessage && (
          <div className="analytics-error" role="alert">
            <strong>Unable to load analytics</strong>
            <span>{errorMessage}</span>
            <button type="button" onClick={() => window.location.reload()}>
              Try again
            </button>
          </div>
        )}

        {/* Page Header */}
        <section className="page-head reveal-up">
          <div className="page-analytics-title">
            <h1 className="page-heading">Hiring analytics</h1>

            <p className="page-sub">
              Understand application trends, pipeline performance, and AI
              impact.
            </p>
          </div>

          <div className="head-actions">
            <select
              id="periodFilter"
              className="filter-select"
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
              disabled={loading}
            >
              <option value="7">Last 7 days</option>
              <option value="30">Last 30 days</option>
              <option value="90">Last 90 days</option>
            </select>

            <button
              id="exportButton"
              className="btn btn-outline"
              type="button"
              onClick={exportReport}
              disabled={loading || !!errorMessage}
            >
              ⬇ Export report
            </button>

            <Link to="/dashboard" className="btn btn-primary">
              Open dashboard
            </Link>
          </div>
        </section>

        {/* KPI Cards */}
        <section className="kpi-grid">
          <div className="kpi-card reveal-up delay-1">
            <div className="kpi-label">Total applications</div>

            <div className="kpi-value">
              {loading ? "—" : errorMessage ? "—" : totalApplications}
            </div>

            <div className="kpi-note">In the selected period</div>
          </div>

          <div className="kpi-card reveal-up delay-2">
            <div className="kpi-label">Shortlist rate</div>

            <div className="kpi-value">
              {loading || errorMessage ? "—" : `${shortlistRate}%`}
            </div>

            <div className="kpi-note">Applications shortlisted</div>
          </div>

          <div className="kpi-card reveal-up delay-3">
            <div className="kpi-label">Interview rate</div>

            <div className="kpi-value">
              {loading || errorMessage ? "—" : `${interviewRate}%`}
            </div>

            <div className="kpi-note">Applications with an interview</div>
          </div>

          <div className="kpi-card reveal-up delay-3">
            <div className="kpi-label">Hired</div>

            <div className="kpi-value">
              {loading || errorMessage ? "—" : hiredCount}
            </div>

            <div className="kpi-note">Applications marked hired</div>
          </div>
        </section>

        {/* Applications and Pipeline */}
        <section className="analytics-grid">
          {/* Applications Chart */}
          <div className="panel reveal-up delay-2">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">Applications over time</h2>

                <p className="panel-sub">
                  Application volume within the selected period
                </p>
              </div>

              <span className="ai-badge">● Live data</span>
            </div>

            <div className="bar-chart" id="applicationChart" aria-live="polite">
              {loading ? (
                <div className="chart-empty">Loading application data...</div>
              ) : errorMessage ? (
                <div className="chart-empty">Chart data unavailable.</div>
              ) : (
                chartData.map((item, index) => (
                  <div className="bar-column" key={index}>
                    <div className="bar-area">
                      <div
                        className="bar"
                        title={`${item.count} applications`}
                        style={{
                          height: `${item.height}%`,
                          animationDelay: `${index * 0.05}s`,
                        }}
                      />
                    </div>

                    <div>
                      <div className="bar-value">{item.count}</div>

                      <div className="bar-label">{item.label}</div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Pipeline Donut */}
          <div className="panel reveal-up delay-3">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">Pipeline mix</h2>

                <p className="panel-sub">Current candidate distribution</p>
              </div>
            </div>

            <div className="donut-wrap">
              <div
                className="donut"
                id="pipelineDonut"
                style={{
                  background: donutBackground,
                }}
              >
                <div className="donut-center">
                  <strong>
                    {loading || errorMessage ? "—" : pipelineTotal}
                  </strong>

                  <span>Applications</span>
                </div>
              </div>

              <div className="legend" id="pipelineLegend">
                {STATUSES.map((status, index) => (
                  <div className="legend-item" key={status}>
                    <div className="legend-left">
                      <span
                        className="legend-dot"
                        style={{
                          background: COLORS[index],
                        }}
                      />

                      {STATUS_LABELS[status]}
                    </div>

                    <span className="legend-value">
                      {loading || errorMessage ? "—" : pipelineCounts[status]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* AI Insights */}
        <section className="analytics-grid analytics-insights-grid">
          {/* AI Score Coverage */}
          <div className="panel reveal-up delay-2">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">AI score coverage</h2>

                <p className="panel-sub">
                  Based on scores stored with applications
                </p>
              </div>
            </div>

            <div className="source-list" id="scoreCoverage">
              {[
                {
                  label: "With AI score",
                  count: scoredCount,
                  percent: scoredPercent,
                  color: COLORS[0],
                },
                {
                  label: "Without score",
                  count: missingScoreCount,
                  percent: missingPercent,
                  color: "#dbe3f3",
                },
              ].map((item) => (
                <div className="source-row" key={item.label}>
                  <span>{item.label}</span>

                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{
                        width: `${loading || errorMessage ? 0 : item.percent}%`,
                        background: item.color,
                      }}
                    />
                  </div>

                  <span className="source-value">
                    {loading || errorMessage ? "—" : item.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* AI Insight */}
          <div className="panel reveal-up delay-3">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">AI insight</h2>

                <p className="panel-sub">Recommended optimization</p>
              </div>

              <span className="ai-badge">Data insights</span>
            </div>

            <div className="insight-card" id="insightOne">
              <div className="insight-icon">📊</div>

              <div className="insight-copy">
                <strong>
                  {loading ? "Loading analytics" : insightOneTitle}
                </strong>

                <span>
                  {loading
                    ? "Insights will be based on your application data."
                    : insightOneText}
                </span>
              </div>
            </div>

            <div
              className="insight-card"
              id="insightTwo"
              style={{ marginTop: "12px" }}
            >
              <div className="insight-icon">⚡</div>

              <div className="insight-copy">
                <strong>
                  {loading ? "Loading analytics" : insightTwoTitle}
                </strong>

                <span>
                  {loading
                    ? "Insights will be based on your application data."
                    : insightTwoText}
                </span>
              </div>
            </div>

            <div className="insight-copy analytics-static-insight">
              <strong>AI screening and hiring efficiency</strong>

              <span>
                Compare AI-ranked candidates with your interview outcomes to
                understand how effectively AI screening supports your hiring
                process.
              </span>
            </div>
          </div>
        </section>

        {/* Role Performance */}
        <section className="panel reveal-up delay-3">
          <div className="panel-head">
            <div>
              <h2 className="panel-title">Role performance</h2>

              <p className="panel-sub">
                Application and conversion performance by job role
              </p>
            </div>

            <span className="ai-badge" id="rolePeriodLabel">
              Last {period} days
            </span>
          </div>

          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Applications</th>
                  <th>Shortlisted</th>
                  <th>Interviews</th>
                  <th>Conversion</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody id="roleTableBody">
                {loading ? (
                  <tr>
                    <td colSpan={6}>Loading role performance...</td>
                  </tr>
                ) : errorMessage ? (
                  <tr>
                    <td colSpan={6}>Could not load role performance.</td>
                  </tr>
                ) : roleRows.length === 0 ? (
                  <tr>
                    <td colSpan={6}>No application data for this period.</td>
                  </tr>
                ) : (
                  roleRows.map(([title, row]) => {
                    const conversion = row.total
                      ? (row.shortlisted / row.total) * 100
                      : 0;

                    const hasShortlist = row.shortlisted > 0;

                    return (
                      <tr key={title}>
                        <td className="role-name">{title}</td>

                        <td>{row.total}</td>

                        <td>{row.shortlisted}</td>

                        <td>{row.interviews}</td>

                        <td>{conversion.toFixed(1)}%</td>

                        <td>
                          <span
                            className={`pill ${
                              hasShortlist ? "pill-good" : "pill-medium"
                            }`}
                          >
                            {hasShortlist ? "Shortlisted" : "No shortlist"}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </main>
  );
}

export default AnalyticsContent;
