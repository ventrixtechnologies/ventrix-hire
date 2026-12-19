import { useState } from "react";
import { useJobs, formatJobType } from "./hook/useJobs";
import { Link } from "react-router-dom";

function CompanyLogo({ logo, companyName }) {
  const [imageError, setImageError] = useState(false);

  const isValidLogo =
    typeof logo === "string" &&
    /^data:image\/(png|jpe?g|webp|gif|svg\+xml);base64,/i.test(logo);

  if (!isValidLogo || imageError) {
    return (
      <div className="company-logo-placeholder" aria-label="Company logo">
        <span>🏢</span>
      </div>
    );
  }

  return (
    <img
      src={logo}
      alt={`${companyName || "Company"} logo`}
      className="company-logo"
      onError={() => setImageError(true)}
    />
  );
}

function JobStatus({ status }) {
  const normalizedStatus = String(status || "draft").toLowerCase();

  return (
    <span className={`job-status status-${normalizedStatus}`}>
      <span className="status-dot" />
      {normalizedStatus.charAt(0).toUpperCase() + normalizedStatus.slice(1)}
    </span>
  );
}

function JobRow({ job, onChangeStatus, updatingJobId }) {
  const jobId = job._id || job.id;
  const isUpdating = updatingJobId === jobId;

  const currentStatus = String(job.status || "draft").toLowerCase();

  const nextStatus = currentStatus === "active" ? "closed" : "active";

  const companyName =
    job.company?.name || job.company_name || job.companyName || "Your Company";

  const skills = Array.isArray(job.skills) ? job.skills : [];

  const applicantCount =
    job.applicationCount ??
    job.applicantsCount ??
    job.applicants?.length ??
    job.application_count ??
    0;

  return (
    <tr>
      <td>
        <div className="job-title-cell">
          <div className="job-company-logo">
            <CompanyLogo
              logo={job.company?.logo_data || job.logo_data}
              companyName={companyName}
            />
          </div>

          <div className="job-info">
            <h3 className="job-title">
              {job.title || job.job_title || "Untitled Job"}
            </h3>

            <p className="job-company-name">{companyName}</p>

            <div className="job-meta">
              {job.experience && <span>{job.experience}</span>}

              {job.experience && skills.length > 0 && (
                <span className="meta-separator">•</span>
              )}

              {skills.length > 0 && (
                <span>
                  {skills.slice(0, 3).join(", ")}
                  {skills.length > 3 ? " +" : ""}
                </span>
              )}
            </div>
          </div>
        </div>
      </td>

      <td>
        <JobStatus status={currentStatus} />
      </td>

      <td>
        <div className="job-location">
          <span className="table-icon">📍</span>
          {job.location || "Not specified"}
        </div>
      </td>

      <td>
        <span className="job-type">
          {formatJobType(job.job_type || job.jobType)}
        </span>
      </td>

      <td>
        <div className="applicant-count">
          <span className="table-icon">👥</span>
          <strong>{applicantCount}</strong>
          <span>Applicants</span>
        </div>
      </td>

      <td>
        <div className="job-actions">
          <Link
            to={`/job-details/${encodeURIComponent(jobId || "")}`}
            className="action-btn view-btn"
            title="View job details"
          >
            View
          </Link>

          <button
            type="button"
            className={`action-btn status-action-btn ${
              currentStatus === "active" ? "close-job-btn" : "activate-job-btn"
            }`}
            disabled={isUpdating || !jobId}
            onClick={() => onChangeStatus(jobId, nextStatus)}
            title={
              currentStatus === "active"
                ? "Close this job"
                : "Activate this job"
            }
          >
            {isUpdating
              ? "Updating..."
              : currentStatus === "active"
                ? "Close"
                : "Activate"}
          </button>
        </div>
      </td>
    </tr>
  );
}

function JobsContent() {
  const {
    jobs = [],
    filteredJobs = [],
    loading,
    error,
    filters,
    setFilter,
    changeJobStatus,
    exportJobs,
    reload,
  } = useJobs();

  const [updatingJobId, setUpdatingJobId] = useState(null);

  const handleStatusChange = async (jobId, status) => {
    if (!jobId || updatingJobId) return;

    try {
      setUpdatingJobId(jobId);
      await changeJobStatus(jobId, status);
    } catch (err) {
      console.error("Unable to update job status:", err);
    } finally {
      setUpdatingJobId(null);
    }
  };

  const handleFilterChange = (event) => {
    const { name, value } = event.target;
    setFilter(name, value);
  };

  const clearFilters = () => {
    setFilter("status", "all");
    setFilter("location", "all");
    setFilter("type", "all");
  };

  const hasActiveFilters =
    (filters?.status && filters.status !== "all") ||
    (filters?.location && filters.location !== "all") ||
    (filters?.type && filters.type !== "all");

  const activeJobs = jobs.filter(
    (job) => String(job.status || "").toLowerCase() === "active",
  ).length;

  const draftJobs = jobs.filter(
    (job) => String(job.status || "").toLowerCase() === "draft",
  ).length;

  const totalApplicants = jobs.reduce(
    (total, job) =>
      total +
      Number(
        job.applicationCount ??
          job.applicantsCount ??
          job.applicants?.length ??
          job.application_count ??
          0,
      ),
    0,
  );

  return (
    <main className="page-wrap jobs-page">
      <div className="container">
        {/* Page Header */}
        <section className="page-head">
          <div className="page-heading-content">
            <span className="page-eyebrow" />

            <h1 className="page-heading">Manage Jobs</h1>

            <p className="page-sub">
              Create, manage, and track your job postings. Find the right talent
              for your company.
            </p>
          </div>

          <div className="page-head-actions">
            <button
              type="button"
              className="btn btn-outline"
              onClick={reload}
              disabled={loading}
            >
              <span>↻</span>
              Refresh
            </button>

            <Link to={"/job-posting"} className="btn btn-primary">
              <span>＋</span>
              Post New Job
            </Link>
          </div>
        </section>

        {/* Statistics */}
        <section className="jobs-stats-grid">
          <article className="jobs-stat-card">
            <div className="jobs-stat-icon total-icon">💼</div>
            <div>
              <p>Total Jobs</p>
              <h2>{jobs.length}</h2>
              <span>All job postings</span>
            </div>
          </article>

          <article className="jobs-stat-card">
            <div className="jobs-stat-icon active-icon">✓</div>
            <div>
              <p>Active Jobs</p>
              <h2>{activeJobs}</h2>
              <span>Currently published</span>
            </div>
          </article>

          <article className="jobs-stat-card">
            <div className="jobs-stat-icon draft-icon">📝</div>
            <div>
              <p>Draft Jobs</p>
              <h2>{draftJobs}</h2>
              <span>Waiting to be published</span>
            </div>
          </article>

          <article className="jobs-stat-card">
            <div className="jobs-stat-icon applicant-icon">👥</div>
            <div>
              <p>Total Applicants</p>
              <h2>{totalApplicants}</h2>
              <span>Applications received</span>
            </div>
          </article>
        </section>

        {/* Jobs Section */}
        <section className="jobs-section">
          <div className="jobs-section-header">
            <div>
              <h2>All Job Postings</h2>
              <p>Manage your company's recruitment opportunities.</p>
            </div>

            <button
              type="button"
              className="btn btn-outline export-btn"
              onClick={exportJobs}
              disabled={!jobs.length}
            >
              <span>↓</span>
              Export CSV
            </button>
          </div>

          {/* Filters */}
          <div className="jobs-filter-bar">
            <div className="filter-group">
              <label htmlFor="jobStatusFilter">Job Status</label>
              <select
                id="jobStatusFilter"
                name="status"
                value={filters?.status || "all"}
                onChange={handleFilterChange}
              >
                <option value="all">All Status</option>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="jobLocationFilter">Location</label>
              <select
                id="jobLocationFilter"
                name="location"
                value={filters?.location || "all"}
                onChange={handleFilterChange}
              >
                <option value="all">All Locations</option>
                <option value="Remote">Remote</option>
                <option value="Chennai">Chennai</option>
                <option value="Bangalore">Bangalore</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi</option>
              </select>
            </div>

            <div className="filter-group">
              <label htmlFor="jobTypeFilter">Employment Type</label>
              <select
                id="jobTypeFilter"
                name="type"
                value={filters?.type || "all"}
                onChange={handleFilterChange}
              >
                <option value="all">All Types</option>
                <option value="full_time">Full-time</option>
                <option value="part_time">Part-time</option>
                <option value="contract">Contract</option>
                <option value="internship">Internship</option>
              </select>
            </div>

            {hasActiveFilters && (
              <button
                type="button"
                className="clear-filters-btn"
                onClick={clearFilters}
              >
                Clear Filters
              </button>
            )}
          </div>

          {/* Loading */}
          {loading ? (
            <div className="jobs-state">
              <div className="jobs-loader" />
              <h3>Loading your jobs...</h3>
              <p>Please wait while we fetch your job postings.</p>
            </div>
          ) : error ? (
            /* Error */
            <div className="jobs-state jobs-error-state">
              <div className="jobs-state-icon">!</div>
              <h3>Unable to load jobs</h3>
              <p>{error}</p>

              <button
                type="button"
                className="btn btn-primary"
                onClick={reload}
              >
                Try Again
              </button>
            </div>
          ) : filteredJobs.length === 0 ? (
            /* Empty */
            <div className="jobs-state">
              <div className="jobs-state-icon">💼</div>

              <h3>
                {hasActiveFilters
                  ? "No matching jobs found"
                  : "No jobs posted yet"}
              </h3>

              <p>
                {hasActiveFilters
                  ? "Try changing your filters to see more results."
                  : "Start building your team by publishing your first job opportunity."}
              </p>

              {hasActiveFilters ? (
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={clearFilters}
                >
                  Clear Filters
                </button>
              ) : (
                <Link to={"/job-posting"} className="btn btn-primary">
                  + Post Your First Job
                </Link>
              )}
            </div>
          ) : (
            /* Jobs Table */
            <div className="jobs-table-wrapper">
              <table className="jobs-table">
                <thead>
                  <tr>
                    <th>Job Details</th>
                    <th>Status</th>
                    <th>Location</th>
                    <th>Job Type</th>
                    <th>Applicants</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredJobs.map((job) => (
                    <JobRow
                      key={job._id || job.id}
                      job={job}
                      onChangeStatus={handleStatusChange}
                      updatingJobId={updatingJobId}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Table Footer */}
          {!loading && !error && filteredJobs.length > 0 && (
            <div className="jobs-table-footer">
              <p>
                Showing <strong>{filteredJobs.length}</strong> of{" "}
                <strong>{jobs.length}</strong> jobs
              </p>

              <span>Updated job listings</span>
            </div>
          )}
        </section>

        {/* AI Recruitment CTA */}
        <section className="jobs-ai-banner">
          <div className="jobs-ai-banner-content">
            <span className="jobs-ai-label">AI POWERED RECRUITMENT</span>

            <h2>Make smarter hiring decisions with AI</h2>

            <p>
              Generate job descriptions, screen candidates, and streamline your
              recruitment process.
            </p>

            <Link
              to="/ai-recruitment#job-description-generator"
              className="btn btn-ai"
            >
              Explore AI Recruitment
              <span>→</span>
            </Link>
          </div>

          <div className="jobs-ai-banner-visual" aria-hidden="true">
            <div className="ai-visual-circle">
              <span>✦</span>
            </div>
            <div className="ai-visual-orbit orbit-one" />
            <div className="ai-visual-orbit orbit-two" />
          </div>
        </section>
      </div>
    </main>
  );
}

export default JobsContent;
