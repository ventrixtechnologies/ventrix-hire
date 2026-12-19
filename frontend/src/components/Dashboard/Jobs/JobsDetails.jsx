import React, { useEffect, useState } from "react";

function JobsDetails() {
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");

  const [currentJob, setCurrentJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [editingJob, setEditingJob] = useState(false);

  const token = localStorage.getItem("ventrixcarrosToken");

  // Get job ID from URL
  const getJobId = () => {
    const params = new URLSearchParams(window.location.search);

    return params.get("id") || params.get("jobId") || params.get("job_id");
  };

  // Format date
  const formatDate = (value) => {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  // Convert text to title case
  const titleCase = (value) => {
    return String(value || "")
      .replaceAll("_", " ")
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  };

  // API request helper
  const apiRequest = async (path, options = {}) => {
    if (!API_BASE_URL) {
      throw new Error("VITE_API_BASE_URL is missing from the frontend environment.");
    }

    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: options.method || "GET",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(options.headers || {}),
      },
      body: options.body,
    });

    const data = await response.json().catch(() => ({}));

    if (response.status === 401) {
      localStorage.removeItem("ventrixcarrosToken");
      localStorage.removeItem("ventrixcarrosUser");
      window.location.href = "/login";
      throw new Error("Your session has expired. Please log in again.");
    }

    if (!response.ok) {
      throw new Error(data.message || "The request failed.");
    }

    return data;
  };

  // Load job details
  useEffect(() => {
    const loadJob = async () => {
      setLoading(true);
      setErrorMessage("");

      if (!token) {
        setErrorMessage("Please log in again. Your login token was not found.");
        setLoading(false);
        return;
      }

      const requestedId = getJobId();

      if (!requestedId) {
        setErrorMessage(
          "This page needs a job ID. Open it using the Details link from your jobs list.",
        );
        setLoading(false);
        return;
      }

      try {
        const data = await apiRequest("/jobs/mine");

        const jobs = Array.isArray(data.jobs) ? data.jobs : [];

        const job = jobs.find(
          (item) => String(item.id) === String(requestedId),
        );

        if (!job) {
          setErrorMessage("That job was not found in your company account.");
          return;
        }

        setCurrentJob(job);

        document.title = `${job.title || "Job Details"} — VentrixCarros`;
      } catch (error) {
        setErrorMessage(error.message || "Could not load the job.");
      } finally {
        setLoading(false);
      }
    };

    loadJob();
  }, []);

  // Save job status
  const saveStatus = async () => {
    if (!currentJob) return;

    setErrorMessage("");
    setSavingStatus(true);

    try {
      const status = document.getElementById("jobStatus").value;

      const data = await apiRequest(`/jobs/${currentJob.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      const updatedJob = {
        ...currentJob,
        ...(data.job || {}),
        status,
      };

      setCurrentJob(updatedJob);

      alert("Job status updated.");
    } catch (error) {
      setErrorMessage(error.message || "Could not update the job status.");
    } finally {
      setSavingStatus(false);
    }
  };

  // Edit job details
  const editJob = async () => {
    if (!currentJob || editingJob) return;

    const title = window.prompt("Job title:", currentJob.title || "");

    if (title === null) return;

    const description = window.prompt(
      "Job description:",
      currentJob.description || "",
    );

    if (description === null) return;

    const location = window.prompt("Location:", currentJob.location || "");

    if (location === null) return;

    const jobType = window.prompt(
      "Job type: full_time, part_time, contract, or internship",
      currentJob.job_type || "full_time",
    );

    if (jobType === null) return;

    const experience = window.prompt(
      "Experience required:",
      currentJob.experience_required || "",
    );

    if (experience === null) return;

    const salary = window.prompt(
      "Salary range:",
      currentJob.salary_range || "",
    );

    if (salary === null) return;

    const skillsText = window.prompt(
      "Skills, separated by commas:",
      Array.isArray(currentJob.skills) ? currentJob.skills.join(", ") : "",
    );

    if (skillsText === null) return;

    const cleanJobType = jobType.trim().toLowerCase();

    const validJobTypes = ["full_time", "part_time", "contract", "internship"];

    if (!validJobTypes.includes(cleanJobType)) {
      alert("Enter a valid job type.");
      return;
    }

    const cleanTitle = title.trim();
    const cleanDescription = description.trim();

    if (!cleanTitle || cleanDescription.length < 10) {
      alert("Enter a job title and a description of at least 10 characters.");
      return;
    }

    const skills = skillsText
      .split(",")
      .map((skill) => skill.trim())
      .filter(Boolean);

    setErrorMessage("");
    setEditingJob(true);

    try {
      const data = await apiRequest(`/jobs/${currentJob.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          title: cleanTitle,
          description: cleanDescription,
          location: location.trim(),
          job_type: cleanJobType,
          experience_required: experience.trim(),
          salary_range: salary.trim(),
          skills,
        }),
      });

      const updatedJob = {
        ...currentJob,
        ...(data.job || {}),
      };

      setCurrentJob(updatedJob);

      document.title = `${updatedJob.title || "Job Details"} — VentrixCarros`;

      alert("Job details updated.");
    } catch (error) {
      setErrorMessage(error.message || "Could not update the job.");
    } finally {
      setEditingJob(false);
    }
  };

  // Loading state
  if (loading) {
    return (
      <main className="page-wrap">
        <div className="container">
          <div className="panel">
            <p className="notice">Loading job details...</p>
          </div>
        </div>
      </main>
    );
  }

  // Error state
  if (!currentJob) {
    return (
      <main className="page-wrap">
        <div className="container">
          {errorMessage && (
            <div className="error" role="alert">
              {errorMessage}
            </div>
          )}
        </div>
      </main>
    );
  }

  const skills = Array.isArray(currentJob.skills) ? currentJob.skills : [];

  const applications = Array.isArray(currentJob.applications)
    ? currentJob.applications
    : [];

  const status = String(currentJob.status || "draft").toLowerCase();

  return (
    <main className="page-wrap job-details-page">
      <div className="container">
        {/* Error Message */}
        {errorMessage && (
          <div className="error" role="alert">
            {errorMessage}
          </div>
        )}

        {/* Page Header */}
        <section className="page-head">
          <div>
            <h1 className="page-heading">
              {currentJob.title || "Untitled job"}
            </h1>

            <p className="page-sub">
              {[
                titleCase(currentJob.job_type),
                currentJob.location || "Location not set",
                currentJob.experience_required || "Experience not specified",
                `Posted ${formatDate(
                  currentJob.created_at || currentJob.createdAt,
                )}`,
              ].join(" · ")}
            </p>
          </div>

          <div className="actions">
            <span className={`badge ${status}`}>{titleCase(status)}</span>

            <button
              className="btn"
              type="button"
              onClick={editJob}
              disabled={editingJob}
            >
              {editingJob ? "Updating..." : "Edit job"}
            </button>
          </div>
        </section>

        {/* Metrics */}
        <section className="metric-grid">
          <div className="card">
            <div className="metric-label">Applications</div>

            <div className="metric-value">
              {applications.length.toLocaleString("en-IN")}
            </div>
          </div>

          <div className="card">
            <div className="metric-label">Status</div>

            <div className="metric-value">{titleCase(status)}</div>
          </div>
        </section>

        {/* Main Content */}
        <div className="content-grid">
          <div>
            {/* Job Description */}
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Job description</h2>
                  <p className="panel-sub">Description saved for this job</p>
                </div>
              </div>

              <div className="description">
                {currentJob.description || "No description was provided."}
              </div>
            </section>

            {/* Required Skills */}
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Required skills</h2>
                  <p className="panel-sub">Skills saved for this job</p>
                </div>
              </div>

              <div className="tag-list">
                {skills.length > 0 ? (
                  skills.map((skill, index) => (
                    <span className="tag" key={`${skill}-${index}`}>
                      {skill}
                    </span>
                  ))
                ) : (
                  <span className="muted">No skills listed.</span>
                )}
              </div>
            </section>

            {/* Applications */}
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Applications</h2>
                  <p className="panel-sub">
                    Applications linked to this job in the company database
                  </p>
                </div>
              </div>

              <div className="notice">
                {applications.length === 0
                  ? "No applications are linked to this job yet. Candidate details will be available when the student website is connected."
                  : `${applications.length} application record(s) are linked to this job. Candidate profile details are not included in the company website yet.`}
              </div>
            </section>
          </div>

          {/* Sidebar */}
          <aside>
            {/* Job Settings */}
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Job settings</h2>
                  <p className="panel-sub">Change this job's status</p>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="jobStatus">
                  Job status
                </label>

                <select
                  className="form-select"
                  id="jobStatus"
                  value={status}
                  onChange={(event) => {
                    setCurrentJob((previous) => ({
                      ...previous,
                      status: event.target.value,
                    }));
                  }}
                >
                  <option value="draft">Draft</option>
                  <option value="active">Active</option>
                  <option value="closed">Closed</option>
                </select>
              </div>

              <button
                className="btn btn-primary"
                type="button"
                style={{ width: "100%" }}
                onClick={saveStatus}
                disabled={savingStatus}
              >
                {savingStatus ? "Saving..." : "Save status"}
              </button>
            </section>

            {/* Job Information */}
            <section className="panel">
              <div className="panel-head">
                <div>
                  <h2>Job information</h2>
                  <p className="panel-sub">Current saved details</p>
                </div>
              </div>

              <div className="notice job-information">
                <p>
                  <strong>Location:</strong> {currentJob.location || "Not set"}
                </p>

                <p>
                  <strong>Job type:</strong>{" "}
                  {titleCase(currentJob.job_type) || "Not specified"}
                </p>

                <p>
                  <strong>Experience:</strong>{" "}
                  {currentJob.experience_required || "Not specified"}
                </p>

                <p>
                  <strong>Salary range:</strong>{" "}
                  {currentJob.salary_range || "Not specified"}
                </p>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </main>
  );
}

export default JobsDetails;
