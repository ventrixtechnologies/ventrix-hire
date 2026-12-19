import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./CreateJob.css";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");

const GENERATED_JOB_DRAFT_KEY = "ventrixcarros.generatedJobDraft";

const initialForm = {
  title: "",
  department: "",
  location: "",
  job_type: "full_time",
  experience_required: "",
  salary_range: "",
  number_of_vacancies: "1",
  skills: "",
  qualification: "",
  select_threshold: "",
  reject_threshold: "",
  mandatory_skills: "",
  mandatory_qualifications: "",
  description: "",
};

function CreateJob() {
  const navigate = useNavigate();

  const [formData, setFormData] = useState(initialForm);
  const [notice, setNotice] = useState({
    message: "",
    type: "",
    showJobsLink: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const token = localStorage.getItem("ventrixcarrosToken");

  // Restore AI-generated job details
  useEffect(() => {
    try {
      const serializedDraft = sessionStorage.getItem(GENERATED_JOB_DRAFT_KEY);

      if (!serializedDraft) return;

      const draft = JSON.parse(serializedDraft);

      if (
        !draft ||
        typeof draft !== "object" ||
        typeof draft.title !== "string"
      ) {
        setNotice({
          message:
            "The transferred job details are incomplete. Return to the AI generator and try again.",
          type: "error",
          showJobsLink: false,
        });
        return;
      }

      const sections =
        draft.sections && typeof draft.sections === "object"
          ? draft.sections
          : {};

      const technicalSkills = String(sections.requiredTechnicalSkills || "");

      const skillsForPosting = technicalSkills
        .split(/[,\n]/)
        .map((skill) => skill.trim().replace(/^[-*•]\s*/, ""))
        .filter(Boolean)
        .join("\n");

      const generatedExperience =
        String(sections.experienceRequirements || "")
          .split(/\r?\n/)
          .map((line) => line.trim().replace(/^[-*•]\s*/, ""))
          .find(Boolean) || "";

      const experienceLevel = String(draft.experienceLevel || "").trim();

      const validEmploymentTypes = [
        "full_time",
        "part_time",
        "contract",
        "internship",
      ];

      setFormData((previous) => ({
        ...previous,
        title: draft.title,
        department: String(draft.department || ""),
        location: String(draft.location || ""),
        job_type: validEmploymentTypes.includes(draft.employmentType)
          ? draft.employmentType
          : "full_time",
        experience_required:
          experienceLevel ||
          (generatedExperience.length <= 100 ? generatedExperience : ""),
        skills: skillsForPosting,
        qualification: String(sections.educationalQualifications || ""),
        description:
          typeof draft.description === "string" ? draft.description : "",
      }));

      setNotice({
        message:
          "AI job details loaded. Review the generated content and complete any required posting fields.",
        type: "success",
        showJobsLink: false,
      });
    } catch (error) {
      console.error("Could not restore generated job draft:", error);

      setNotice({
        message:
          "Could not load generated job details from this browser session.",
        type: "error",
        showJobsLink: false,
      });
    }
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const showNotice = (message, type, showJobsLink = false) => {
    setNotice({
      message,
      type,
      showJobsLink,
    });
  };

  const splitValues = (value) =>
    String(value || "")
      .split(/[,\n]/)
      .map((item) => item.trim())
      .filter(Boolean);

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (!token) {
      navigate("/login");
      return;
    }

    const form = event.currentTarget;

    if (!form.reportValidity()) return;

    const activeButton = event.nativeEvent.submitter;
    const status = activeButton?.value === "active" ? "active" : "draft";

    const skills = splitValues(formData.skills);
    const mandatorySkills = splitValues(formData.mandatory_skills);
    const mandatoryQualifications = splitValues(
      formData.mandatory_qualifications,
    );

    if (!skills.length) {
      showNotice("Enter at least one required skill.", "error");
      return;
    }

    const selectThreshold = formData.select_threshold.trim();
    const rejectThreshold = formData.reject_threshold.trim();

    const payload = {
      title: formData.title.trim(),
      department: formData.department.trim(),
      location: formData.location.trim(),
      job_type: formData.job_type,
      experience_required: formData.experience_required.trim(),
      salary_range: formData.salary_range.trim(),
      number_of_vacancies: Number(formData.number_of_vacancies),
      skills,
      qualification: formData.qualification.trim(),
      description: formData.description.trim(),
      status,
    };

    if (
      selectThreshold ||
      rejectThreshold ||
      mandatorySkills.length ||
      mandatoryQualifications.length
    ) {
      payload.screening_criteria = {
        ...(selectThreshold
          ? { selectThreshold: Number(selectThreshold) }
          : {}),
        ...(rejectThreshold
          ? { rejectThreshold: Number(rejectThreshold) }
          : {}),
        mandatorySkills,
        mandatoryQualifications,
      };
    }

    setIsSubmitting(true);
    setNotice({
      message: "",
      type: "",
      showJobsLink: false,
    });

    try {
      if (!API_BASE_URL) {
        throw new Error("VITE_API_BASE_URL is missing from the frontend environment.");
      }

      const response = await fetch(`${API_BASE_URL}/jobs`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        localStorage.removeItem("ventrixcarrosToken");
        localStorage.removeItem("ventrixcarrosUser");
        navigate("/login");
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Could not save this job posting.");
      }

      const job = data.job;

      if (!job || job.id == null) {
        throw new Error(
          "The server response did not include the created job ID.",
        );
      }

      const postedStatus = job.status === "active";

      showNotice(
        postedStatus
          ? `Job #${job.id} was posted successfully.`
          : `Job #${job.id} was saved as a draft.`,
        "success",
        true,
      );

      try {
        sessionStorage.removeItem(GENERATED_JOB_DRAFT_KEY);
      } catch (error) {
        console.error("Could not clear the generated job draft:", error);
      }

      setFormData(initialForm);
    } catch (error) {
      showNotice(
        error.message || "Could not save this job posting. Please try again.",
        "error",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="job-posting-page">
      <header className="job-posting-topbar">
        <Link to="/dashboard" className="job-posting-brand">
          VentrixHire
        </Link>

        <Link to="/jobs" className="job-posting-back">
          <span aria-hidden="true">←</span>
          Back to Jobs
        </Link>
      </header>

      <main className="job-posting-main">
        <div className="job-posting-heading">
          <p className="job-posting-eyebrow">Recruiting workspace</p>

          <h1>Create a job posting</h1>

          <p className="job-posting-subtitle">
            Enter the role details below. You can save a draft or publish it
            when it’s ready.
          </p>
        </div>

        <section
          className="job-posting-card"
          aria-labelledby="jobDetailsHeading"
        >
          <div className="job-posting-card-heading">
            <div>
              <h2 id="jobDetailsHeading">Job details</h2>
              <p>
                Fields marked <span className="required">*</span> are required.
              </p>
            </div>

            <div className="job-posting-card-icon">
              <span aria-hidden="true">✦</span>
            </div>
          </div>

          {notice.message && (
            <div
              className={`job-posting-notice ${notice.type}`}
              role="status"
              aria-live="polite"
            >
              <span>{notice.message}</span>

              {notice.showJobsLink && (
                <Link to="/jobs" className="job-posting-notice-link">
                  View jobs
                </Link>
              )}
            </div>
          )}

          <form id="jobPostingForm" onSubmit={handleSubmit}>
            <div className="job-posting-form-grid">
              <div className="job-field job-field-wide">
                <label htmlFor="title">
                  Job title <span className="required">*</span>
                </label>

                <input
                  id="title"
                  name="title"
                  type="text"
                  maxLength={150}
                  required
                  autoComplete="off"
                  placeholder="e.g. Senior Product Designer"
                  value={formData.title}
                  onChange={handleChange}
                />
              </div>

              <div className="job-field">
                <label htmlFor="department">
                  Department <span className="required">*</span>
                </label>

                <input
                  id="department"
                  name="department"
                  type="text"
                  maxLength={100}
                  required
                  placeholder="e.g. Product & Design"
                  value={formData.department}
                  onChange={handleChange}
                />
              </div>

              <div className="job-field">
                <label htmlFor="location">
                  Location <span className="required">*</span>
                </label>

                <input
                  id="location"
                  name="location"
                  type="text"
                  maxLength={150}
                  required
                  placeholder="e.g. Bengaluru, India"
                  value={formData.location}
                  onChange={handleChange}
                />
              </div>

              <div className="job-field">
                <label htmlFor="jobType">
                  Employment type <span className="required">*</span>
                </label>

                <select
                  id="jobType"
                  name="job_type"
                  required
                  value={formData.job_type}
                  onChange={handleChange}
                >
                  <option value="full_time">Full-time</option>
                  <option value="part_time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                </select>
              </div>

              <div className="job-field">
                <label htmlFor="experience">
                  Experience <span className="required">*</span>
                </label>

                <input
                  id="experience"
                  name="experience_required"
                  type="text"
                  maxLength={100}
                  required
                  placeholder="e.g. 3–5 years"
                  value={formData.experience_required}
                  onChange={handleChange}
                />
              </div>

              <div className="job-field">
                <label htmlFor="salary">Salary range</label>

                <input
                  id="salary"
                  name="salary_range"
                  type="text"
                  maxLength={100}
                  placeholder="e.g. ₹12–18 LPA"
                  value={formData.salary_range}
                  onChange={handleChange}
                />
              </div>

              <div className="job-field">
                <label htmlFor="vacancies">
                  Number of vacancies <span className="required">*</span>
                </label>

                <input
                  id="vacancies"
                  name="number_of_vacancies"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={formData.number_of_vacancies}
                  onChange={handleChange}
                />
              </div>

              <div className="job-field job-field-wide">
                <label htmlFor="skills">
                  Required skills <span className="required">*</span>
                </label>

                <textarea
                  id="skills"
                  name="skills"
                  required
                  placeholder="Enter one skill per line, or separate skills with commas"
                  value={formData.skills}
                  onChange={handleChange}
                />

                <p className="job-field-hint">
                  Each skill is stored separately so it can be searched and
                  displayed.
                </p>
              </div>

              <div className="job-field job-field-wide">
                <label htmlFor="qualification">
                  Qualification <span className="required">*</span>
                </label>

                <textarea
                  id="qualification"
                  name="qualification"
                  maxLength={5000}
                  required
                  placeholder="Describe the education, certifications, or equivalent experience required."
                  value={formData.qualification}
                  onChange={handleChange}
                />
              </div>

              <div className="job-field">
                <label htmlFor="selectThreshold">AI selection threshold</label>

                <input
                  id="selectThreshold"
                  name="select_threshold"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  placeholder="Use system default"
                  value={formData.select_threshold}
                  onChange={handleChange}
                />
              </div>

              <div className="job-field">
                <label htmlFor="rejectThreshold">AI rejection threshold</label>

                <input
                  id="rejectThreshold"
                  name="reject_threshold"
                  type="number"
                  min="0"
                  max="100"
                  step="1"
                  placeholder="Use system default"
                  value={formData.reject_threshold}
                  onChange={handleChange}
                />
              </div>

              <div className="job-field job-field-wide">
                <label htmlFor="mandatorySkills">
                  Mandatory skills (optional)
                </label>

                <textarea
                  id="mandatorySkills"
                  name="mandatory_skills"
                  placeholder="Enter only non-negotiable skills, one per line"
                  value={formData.mandatory_skills}
                  onChange={handleChange}
                />
              </div>

              <div className="job-field job-field-wide">
                <label htmlFor="mandatoryQualifications">
                  Mandatory qualifications (optional)
                </label>

                <textarea
                  id="mandatoryQualifications"
                  name="mandatory_qualifications"
                  placeholder="Enter only non-negotiable qualifications or certifications, one per line"
                  value={formData.mandatory_qualifications}
                  onChange={handleChange}
                />

                <p className="job-field-hint">
                  A missing mandatory item can reject only when the AI finds
                  complete evidence. Incomplete evidence is sent for recruiter
                  review.
                </p>
              </div>

              <div className="job-field job-field-wide">
                <label htmlFor="description">
                  Job description <span className="required">*</span>
                </label>

                <textarea
                  id="description"
                  name="description"
                  minLength={10}
                  maxLength={10000}
                  required
                  placeholder="Describe the role, responsibilities, and what success looks like."
                  value={formData.description}
                  onChange={handleChange}
                />

                <p className="job-field-hint">10–10,000 characters.</p>
              </div>
            </div>

            <div className="job-posting-actions">
              <button
                className="job-posting-btn job-posting-btn-secondary"
                type="submit"
                value="draft"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Saving…" : "Save as Draft"}
              </button>

              <button
                className="job-posting-btn job-posting-btn-primary"
                type="submit"
                value="active"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Publishing…" : "Post Job"}
                <span aria-hidden="true"> →</span>
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}

export default CreateJob;
