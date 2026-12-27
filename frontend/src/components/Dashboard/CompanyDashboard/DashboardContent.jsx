import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import "./dashboardHome.css";

const PENDING_STATUSES = ["submitted", "reviewing", "pending"];

const STATUS_LABELS = {
  submitted: "New",
  reviewing: "In review",
  shortlisted: "Shortlisted",
  hired: "Selected",
  rejected: "Rejected",
  interview: "Interview",
};

function greeting(date) {
  const hour = date.getHours();

  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";

  return "Good evening";
}

function timeAgo(value) {
  const time = new Date(value).getTime();

  if (!Number.isFinite(time)) return "";

  const minutes = Math.max(0, Math.round((Date.now() - time) / 60000));

  if (minutes < 60) return minutes <= 1 ? "just now" : `${minutes} min ago`;

  const hours = Math.round(minutes / 60);

  if (hours < 24) return `${hours} h ago`;

  const days = Math.round(hours / 24);

  if (days < 7) return days === 1 ? "yesterday" : `${days} days ago`;

  return new Date(time).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
  });
}

function getName(candidate) {
  return (
    candidate.name ||
    candidate.fullName ||
    candidate.user?.name ||
    candidate.candidate?.name ||
    "Candidate"
  );
}

function getRole(candidate) {
  return (
    candidate.jobTitle ||
    candidate.job?.title ||
    candidate.position ||
    "Not specified"
  );
}

function getScore(candidate) {
  const score = candidate.aiScore ?? candidate.matchScore ?? candidate.score;

  return score === undefined || score === null ? null : Math.round(Number(score));
}

function getStatus(candidate) {
  return String(candidate.status || candidate.applicationStatus || "submitted").toLowerCase();
}

function scoreTone(score) {
  if (score === null) return "";
  if (score >= 75) return "is-strong";
  if (score >= 50) return "is-fair";

  return "is-weak";
}

function candidateLink(candidate) {
  const id = candidate.applicationId || candidate._id || candidate.id;

  return id ? `/candidates?applicationId=${id}` : "/candidates";
}

function DashboardContent({
  profile = null,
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
  const now = new Date();

  const firstName = String(profile?.name || profile?.fullName || "").trim().split(/\s+/)[0];

  const total = Number(metrics.totalApplications) || 0;
  const screened = Number(metrics.aiScreened) || 0;
  const awaitingReview = Number(metrics.awaitingReview) || 0;
  const shortlisted = Number(metrics.shortlisted) || 0;
  const selected = Number(metrics.selected) || 0;
  const rejected = Number(metrics.rejected) || 0;
  const interviews = Number(stats.interviews) || 0;

  const numbers = [
    { label: "Active jobs", value: stats.activeJobs, to: "/jobs" },
    { label: "Applications", value: stats.applications, to: "/applications" },
    { label: "Shortlisted", value: stats.shortlisted, to: "/shortlisted" },
    { label: "Interviews", value: stats.interviews, to: "/interviews" },
  ];

  const stages = [
    { label: "Applied", value: total },
    { label: "AI screened", value: screened },
    { label: "Shortlisted", value: shortlisted },
    { label: "Selected", value: selected },
  ];

  const waiting = recentCandidates.filter((candidate) =>
    PENDING_STATUSES.includes(getStatus(candidate)),
  );

  return (
    <motion.main
      className="dashboard-wrap dash-home"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: shouldReduceMotion ? 0 : 0.25, ease: "easeOut" }}
    >
      <div className="container">
        <header className="dh-head">
          <div>
            <p className="dh-date">
              {now.toLocaleDateString("en-IN", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </p>
            <h1 className="dh-title">
              {greeting(now)}
              {firstName ? `, ${firstName}` : ""}
            </h1>
          </div>

          <div className="dh-actions">
            <Link to="/analytics" className="dh-link">
              Analytics
            </Link>
            <Link to="/job-posting" className="btn btn-primary dh-post">
              <Plus size={16} aria-hidden="true" />
              Post a job
            </Link>
          </div>
        </header>

        <nav className="dh-numbers" aria-label="Hiring numbers">
          {numbers.map((item) => (
            <Link to={item.to} className="dh-number" key={item.label}>
              <strong>{(Number(item.value) || 0).toLocaleString("en-IN")}</strong>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <section className="dh-card dh-pipeline" aria-labelledby="dhPipelineTitle">
          <div className="dh-card-head">
            <h2 id="dhPipelineTitle">Pipeline</h2>

            <label className="dh-filter">
              <span className="sr-only">Filter by job</span>
              <select
                id="workflowJobFilter"
                value={selectedJob}
                onChange={(event) => setSelectedJob?.(event.target.value)}
              >
                <option value="">All jobs</option>
                {jobs.map((job) => (
                  <option key={job._id || job.id} value={job._id || job.id}>
                    {job.title || job.jobTitle || "Untitled job"}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {workflowLoading ? (
            <p className="dh-muted" role="status">
              Loading…
            </p>
          ) : total === 0 ? (
            <p className="dh-muted" role="status">
              {workflowError || "No applications yet. They will show here as soon as someone applies."}
            </p>
          ) : (
            <>
              <ol className="dh-stages">
                {stages.map((stage) => {
                  const share = total > 0 ? Math.round((stage.value / total) * 100) : 0;

                  return (
                    <li className="dh-stage" key={stage.label}>
                      <div className="dh-stage-top">
                        <strong>{stage.value.toLocaleString("en-IN")}</strong>
                        <span>{stage.label}</span>
                      </div>
                      <div
                        className="dh-bar"
                        role="img"
                        aria-label={`${stage.label}: ${share}% of applications`}
                      >
                        <span style={{ width: `${Math.max(share, stage.value > 0 ? 3 : 0)}%` }} />
                      </div>
                    </li>
                  );
                })}
              </ol>

              <p className="dh-pipeline-foot">
                {rejected > 0 && <span>{rejected} rejected</span>}
                {awaitingReview > 0 ? (
                  <Link to="/candidates" className="dh-inline-link">
                    {awaitingReview} waiting for your review
                    <ArrowRight size={14} aria-hidden="true" />
                  </Link>
                ) : (
                  <span>Everyone has been reviewed</span>
                )}
              </p>
            </>
          )}
        </section>

        <div className="dh-grid">
          <section className="dh-card" aria-labelledby="dhTodayTitle">
            <div className="dh-card-head">
              <h2 id="dhTodayTitle">Needs you today</h2>
              {waiting.length > 0 && <span className="dh-count">{waiting.length}</span>}
            </div>

            {waiting.length === 0 && interviews === 0 ? (
              <p className="dh-muted">Nothing is waiting on you right now.</p>
            ) : (
              <ul className="dh-list">
                {waiting.map((candidate, index) => {
                  const score = getScore(candidate);

                  return (
                    <li key={candidate.applicationId || candidate.id || index}>
                      <div className="dh-person">
                        <strong>{getName(candidate)}</strong>
                        <span>
                          {getRole(candidate)}
                          {score !== null && (
                            <>
                              {" · "}
                              <b className={`dh-score ${scoreTone(score)}`}>AI score {score}%</b>
                            </>
                          )}
                        </span>
                      </div>
                      <Link to={candidateLink(candidate)} className="dh-row-btn">
                        Review
                      </Link>
                    </li>
                  );
                })}

                {interviews > 0 && (
                  <li>
                    <div className="dh-person">
                      <strong>
                        {interviews} interview{interviews === 1 ? "" : "s"} coming up
                      </strong>
                      <span>Check the times and send any reminders</span>
                    </div>
                    <Link to="/interviews" className="dh-row-btn">
                      Open
                    </Link>
                  </li>
                )}
              </ul>
            )}
          </section>

          <section className="dh-card" aria-labelledby="dhRecentTitle">
            <div className="dh-card-head">
              <h2 id="dhRecentTitle">Latest applications</h2>
              <Link to="/candidates" className="dh-inline-link">
                See all
                <ArrowRight size={14} aria-hidden="true" />
              </Link>
            </div>

            {recentCandidates.length === 0 ? (
              <p className="dh-muted">No applications yet.</p>
            ) : (
              <ul className="dh-list">
                {recentCandidates.map((candidate, index) => {
                  const status = getStatus(candidate);
                  const score = getScore(candidate);

                  return (
                    <li key={candidate.applicationId || candidate.id || index}>
                      <Link to={candidateLink(candidate)} className="dh-person dh-person-link">
                        <strong>{getName(candidate)}</strong>
                        <span>
                          {getRole(candidate)}
                          {candidate.appliedAt ? ` · ${timeAgo(candidate.appliedAt)}` : ""}
                        </span>
                      </Link>
                      <div className="dh-meta">
                        {score !== null && (
                          <span className={`dh-score ${scoreTone(score)}`}>{score}%</span>
                        )}
                        <span className={`dh-status dh-status--${status}`}>
                          {STATUS_LABELS[status] || status}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </motion.main>
  );
}

export default DashboardContent;
