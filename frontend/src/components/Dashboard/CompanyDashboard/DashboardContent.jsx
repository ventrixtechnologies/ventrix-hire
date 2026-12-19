import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CalendarCheck2,
  Check,
  Eye,
  FileText,
  Mail,
  ShieldCheck,
  Sparkles,
  Star,
  UserRoundCheck,
  UsersRound,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";

function DashboardContent({
  stats = {},
  recentCandidates = [],
  jobs = [],
  metrics = {},
  selectedJob = "",
  setSelectedJob,
  workflowLoading = false,
  workflowError = "",
}) {
  const shouldReduceMotion = useReducedMotion();

  const totalApplications = Number(metrics.totalApplications) || 0;
  const aiScreened = Number(metrics.aiScreened) || 0;
  const awaitingReview = Number(metrics.awaitingReview) || 0;
  const shortlisted = Number(metrics.shortlisted) || 0;
  const selected = Number(metrics.selected) || 0;
  const rejected = Number(metrics.rejected) || 0;
  const interviewCount = Number(stats.interviews) || 0;
  const shortlistedCount = Number(stats.shortlisted) || 0;

  const screeningPercentage =
    totalApplications > 0
      ? Math.min(100, Math.round((aiScreened / totalApplications) * 100))
      : 0;

  const kpiCards = [
    {
      label: "Active Jobs",
      value: stats.activeJobs ?? 0,
      description: "Currently active for your company",
      icon: BriefcaseBusiness,
      className: "kpi-blue",
    },
    {
      label: "Applications",
      value: stats.applications ?? 0,
      description: "All applications received",
      icon: UsersRound,
      className: "kpi-purple",
    },
    {
      label: "Shortlisted",
      value: stats.shortlisted ?? 0,
      description: "Total candidates shortlisted",
      icon: UserRoundCheck,
      className: "kpi-green",
    },
    {
      label: "Interviews",
      value: stats.interviews ?? 0,
      description: "Scheduled interviews",
      icon: CalendarCheck2,
      className: "kpi-orange",
    },
  ];

  const workflowCards = [
    {
      label: "Total Applications",
      value: totalApplications,
      icon: FileText,
      className: "workflow-metric--applications",
    },
    {
      label: "AI Screened",
      value: aiScreened,
      icon: Sparkles,
      className: "workflow-metric--screened",
    },
    {
      label: "Awaiting Review",
      value: awaitingReview,
      icon: Eye,
      className: "workflow-metric--review",
    },
    {
      label: "Shortlisted",
      value: shortlisted,
      icon: Star,
      className: "workflow-metric--shortlisted",
    },
    {
      label: "Selected",
      value: selected,
      icon: Check,
      className: "workflow-metric--selected",
    },
    {
      label: "Rejected",
      value: rejected,
      icon: X,
      className: "workflow-metric--rejected",
    },
  ];

  const getCandidateName = (candidate) =>
    candidate.name ||
    candidate.fullName ||
    candidate.user?.name ||
    candidate.user?.fullName ||
    candidate.candidate?.name ||
    "Unknown Candidate";

  const getCandidateRole = (candidate) =>
    candidate.job?.title ||
    candidate.jobTitle ||
    candidate.position ||
    candidate.job?.role ||
    "Not specified";

  const getCandidateScore = (candidate) => {
    const score = candidate.aiScore ?? candidate.matchScore ?? candidate.score;

    return score !== undefined && score !== null ? `${score}%` : "N/A";
  };

  const getCandidateStatus = (candidate) =>
    candidate.status || candidate.applicationStatus || "Pending";

  const getStatusClass = (status) => {
    const normalized = String(status).toLowerCase();

    if (normalized.includes("shortlist")) return "status-shortlisted";
    if (normalized.includes("select") || normalized.includes("hired"))
      return "status-selected";
    if (normalized.includes("reject")) return "status-rejected";
    if (normalized.includes("interview")) return "status-interview";

    return "status-pending";
  };

  return (
    <motion.main
      className="dashboard-wrap"
      initial={{
        opacity: 0,
        y: shouldReduceMotion ? 0 : 8,
      }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: shouldReduceMotion ? 0 : 0.3,
        ease: "easeOut",
      }}
    >
      <div className="container">
        {/* Dashboard Heading */}
        <div className="dashboard-head">
          <div>
            <h1 className="dashboard-title">Overview</h1>
            <p className="dashboard-sub">
              Manage jobs, candidates, and AI-powered hiring workflows.
            </p>
          </div>

          <div className="quick-actions">
            <Link to="/analytics" className="btn btn-outline">
              <BarChart3 aria-hidden="true" size={16} />
              Analytics
            </Link>
          </div>
        </div>

        {/* KPI Cards */}
        <section className="kpi-grid" aria-label="Dashboard statistics">
          {kpiCards.map(({ label, value, description, icon: Icon, className }) => (
            <div className={`kpi-card ${className}`} key={label}>
              <div className="kpi-card-top">
                <span className="kpi-label">{label}</span>
                <span className="kpi-icon" aria-hidden="true">
                  <Icon size={20} strokeWidth={2} />
                </span>
              </div>

              <div className="kpi-value">
                {Number(value).toLocaleString()}
              </div>

              <div className="kpi-delta">{description}</div>
            </div>
          ))}
        </section>

        {/* Recruitment Pipeline */}
        <div className="overview-workflow-grid">
        <section className="panel workflow-panel">
          <div className="panel-head workflow-head">
            <div>
              <span className="section-eyebrow">HIRING PERFORMANCE</span>

              <h2 className="panel-title">Recruitment Pipeline</h2>

              <p className="panel-sub workflow-subtitle">
                Track and manage your hiring progress in one place.
              </p>
            </div>

            <div className="workflow-job-filter">
              <label htmlFor="workflowJobFilter">Filter by job</label>

              <select
                id="workflowJobFilter"
                value={selectedJob}
                onChange={(event) => setSelectedJob?.(event.target.value)}
              >
                <option value="">All jobs</option>

                {jobs.map((job) => (
                  <option key={job._id || job.id} value={job._id || job.id}>
                    {job.title || job.jobTitle || "Untitled Job"}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Workflow Loading */}
          {workflowLoading ? (
            <div className="workflow-loading" role="status">
              <span className="loading-spinner" />
              <p>Loading recruitment pipeline...</p>
            </div>
          ) : (
            <>
              {/* Workflow Metrics */}
              <div className="workflow-metrics">
                {workflowCards.map((metric) => (
                  <div
                    className={`workflow-metric ${metric.className}`}
                    key={metric.label}
                  >
                    <span className="workflow-icon" aria-hidden="true">
                      <metric.icon size={18} strokeWidth={2} />
                    </span>

                    <div className="workflow-metric-copy">
                      <strong>{metric.value.toLocaleString()}</strong>

                      <span>{metric.label}</span>
                    </div>
                  </div>
                ))}
              </div>

              {/* Screening Progress */}
              <section className="screening-progress">
                <div className="screening-progress-head">
                  <div>
                    <h3 className="screening-progress-title">
                      Screening Progress
                    </h3>

                    <span className="screening-progress-summary">
                      {totalApplications > 0
                        ? `${aiScreened} of ${totalApplications} applications AI screened`
                        : "No applications available yet"}
                    </span>
                  </div>

                  <strong className="screening-progress-percent">
                    {screeningPercentage}%
                  </strong>
                </div>

                <div
                  className="screening-progress-track"
                  role="progressbar"
                  aria-label="AI screening completion"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={screeningPercentage}
                >
                  <div
                    className="screening-progress-fill"
                    style={{
                      width: `${screeningPercentage}%`,
                    }}
                  />
                </div>
              </section>

              {/* Recruiter Review */}
              <div className="pipeline-review">
                <div className="pipeline-review-copy">
                  <span className="workflow-icon" aria-hidden="true">
                    <Eye size={18} aria-hidden="true" />
                  </span>

                  <div>
                    <strong>
                      {awaitingReview} candidates awaiting recruiter review
                    </strong>

                    <p>
                      Review AI recommendations and make informed hiring
                      decisions.
                    </p>
                  </div>
                </div>

                <Link
                  className="btn btn-primary"
                  to="/candidates?status=pending"
                >
                  Review Candidates
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </>
          )}

          {workflowError && !workflowLoading && (
            <p className="workflow-message" role="status">
              {workflowError}
            </p>
          )}
        </section>
        <aside className="next-up-panel">
          <h2>Next up</h2>

          <Link to="/interviews" className="next-up-item">
            <span className="next-up-dot next-up-dot-orange" />
            <span className="next-up-copy">
              <strong>
                {interviewCount} interview{interviewCount === 1 ? "" : "s"}{" "}
                scheduled
              </strong>
              <span>
                {interviewCount > 0
                  ? "Review details and prepare"
                  : "Your interview calendar is clear"}
              </span>
            </span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>

          <Link to="/shortlisted" className="next-up-item">
            <span className="next-up-dot next-up-dot-green" />
            <span className="next-up-copy">
              <strong>
                {shortlistedCount} shortlisted candidate
                {shortlistedCount === 1 ? "" : "s"}
              </strong>
              <span>
                {shortlistedCount > 0
                  ? "Ready to progress to interviews"
                  : "Shortlist candidates for the next stage"}
              </span>
            </span>
            <ArrowRight size={15} aria-hidden="true" />
          </Link>

          <Link to="/ai-recruitment" className="next-up-action">
            Open AI Recruitment
            <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </aside>
        </div>

        {/* Bottom Dashboard Grid */}
        <div className="main-grid">
          {/* Workflow Reminders */}
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">Workflow Reminders</h2>

                <p className="panel-sub">
                  Important controls in the recruitment process.
                </p>
              </div>
            </div>

            <div className="insights-list">
              <div className="insight-card">
                <div className="insight-icon">
                  <ShieldCheck aria-hidden="true" />
                </div>

                <div className="insight-text">
                  <strong>Recruiter approval stays in control</strong>

                  <span>
                    AI screening is advisory. Application decisions are recorded
                    only after a recruiter acts.
                  </span>
                </div>
              </div>

              <div className="insight-card">
                <div className="insight-icon">
                  <FileText aria-hidden="true" />
                </div>

                <div className="insight-text">
                  <strong>Resume gaps need manual review</strong>

                  <span>
                    Applications with missing or unprocessed resume evidence
                    remain visible for review.
                  </span>
                </div>
              </div>

              <div className="insight-card">
                <div className="insight-icon">
                  <Mail aria-hidden="true" />
                </div>

                <div className="insight-text">
                  <strong>Email delivery is consent-gated</strong>

                  <span>
                    Decision notifications require candidate consent and a
                    matching account email.
                  </span>
                </div>
              </div>
            </div>
          </section>

          {/* Recent Candidates */}
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2 className="panel-title">Recent Candidates</h2>

                <p className="panel-sub">
                  Latest applications with AI match scores.
                </p>
              </div>

              <Link
                to="/candidates"
                className="btn btn-outline"
                style={{
                  padding: "7px 12px",
                  fontSize: "12px",
                }}
              >
                View all →
              </Link>
            </div>

            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Candidate</th>
                    <th>Role</th>
                    <th>AI Score</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {recentCandidates.length > 0 ? (
                    recentCandidates.map((candidate, index) => {
                      const status = getCandidateStatus(candidate);

                      return (
                        <tr key={candidate._id || candidate.id || index}>
                          <td>
                            <div className="candidate-name">
                              {getCandidateName(candidate)}
                            </div>
                          </td>

                          <td>{getCandidateRole(candidate)}</td>

                          <td>
                            <span className="candidate-score">
                              {getCandidateScore(candidate)}
                            </span>
                          </td>

                          <td>
                            <span
                              className={`candidate-status ${getStatusClass(status)}`}
                            >
                              {status}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={4} className="empty-table">
                        No recent applications found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </div>
    </motion.main>
  );
}

export default DashboardContent;
