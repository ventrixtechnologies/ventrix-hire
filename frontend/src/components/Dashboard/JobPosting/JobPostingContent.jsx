import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL || "";

const DRAFT_KEY = "ventrixcarros.generatedJobDraft";
const JOB_TYPES = [
  { value: "full_time", label: "Full-time" },
  { value: "part_time", label: "Part-time" },
  { value: "contract", label: "Contract" },
  { value: "internship", label: "Internship" },
];

const EMPTY_FORM = {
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

function splitList(value) {
  return String(value || "")
    .split(/[,\n]/)
    .map((item) => item.trim().replace(/^[-*•]\s*/, ""))
    .filter(Boolean);
}

// Fill the form from a job the AI Recruitment page generated, if there is one
function readGeneratedDraft() {
  let draft;
  try {
    draft = JSON.parse(sessionStorage.getItem(DRAFT_KEY) || "null");
  } catch {
    return null;
  }
  if (!draft || typeof draft !== "object" || typeof draft.title !== "string") {
    return null;
  }

  const sections =
    draft.sections && typeof draft.sections === "object" ? draft.sections : {};
  const generatedExperience =
    String(sections.experienceRequirements || "")
      .split(/\r?\n/)
      .map((line) => line.trim().replace(/^[-*•]\s*/, ""))
      .find(Boolean) || "";
  const experienceLevel = String(draft.experienceLevel || "").trim();

  return {
    ...EMPTY_FORM,
    title: draft.title,
    department: String(draft.department || ""),
    location: String(draft.location || ""),
    job_type: JOB_TYPES.some((type) => type.value === draft.employmentType)
      ? draft.employmentType
      : "full_time",
    experience_required:
      experienceLevel ||
      (generatedExperience.length <= 100 ? generatedExperience : ""),
    skills: splitList(sections.requiredTechnicalSkills).join("\n"),
    qualification: String(sections.educationalQualifications || ""),
    description: typeof draft.description === "string" ? draft.description : "",
  };
}

function JobPostingContent() {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => readGeneratedDraft() || EMPTY_FORM);
  const [notice, setNotice] = useState(() =>
    readGeneratedDraft()
      ? {
          type: "success",
          message:
            "AI job details loaded. Review them and complete any required fields.",
        }
      : null,
  );
  const [saving, setSaving] = useState(null); // "active" | "draft" | null

  const token = localStorage.getItem("ventrixcarrosToken");

  useEffect(() => {
    if (!token) navigate("/login", { replace: true });
  }, [token, navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (saving) return;

    const status =
      event.nativeEvent.submitter?.value === "draft" ? "draft" : "active";
    const skills = splitList(form.skills);

    if (!skills.length) {
      setNotice({ type: "error", message: "Enter at least one required skill." });
      return;
    }

    const payload = {
      title: form.title.trim(),
      department: form.department.trim(),
      location: form.location.trim(),
      job_type: form.job_type,
      experience_required: form.experience_required.trim(),
      salary_range: form.salary_range.trim(),
      number_of_vacancies: Number(form.number_of_vacancies),
      skills,
      qualification: form.qualification.trim(),
      description: form.description.trim(),
      status,
    };

    const mandatorySkills = splitList(form.mandatory_skills);
    const mandatoryQualifications = splitList(form.mandatory_qualifications);
    const selectThreshold = form.select_threshold.trim();
    const rejectThreshold = form.reject_threshold.trim();

    if (
      selectThreshold ||
      rejectThreshold ||
      mandatorySkills.length ||
      mandatoryQualifications.length
    ) {
      payload.screening_criteria = {
        ...(selectThreshold ? { selectThreshold: Number(selectThreshold) } : {}),
        ...(rejectThreshold ? { rejectThreshold: Number(rejectThreshold) } : {}),
        mandatorySkills,
        mandatoryQualifications,
      };
    }

    setSaving(status);
    setNotice(null);

    try {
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
        navigate("/login", { replace: true });
        return;
      }

      if (!response.ok) {
        const detail = Array.isArray(data.errors)
          ? data.errors.map((error) => error.message).join(" ")
          : "";
        throw new Error(
          [data.message || "Could not save this job posting.", detail]
            .filter(Boolean)
            .join(" "),
        );
      }

      const job = data.job || {};
      setNotice({
        type: "success",
        jobLink: true,
        message:
          job.status === "active"
            ? `Job #${job.id} was posted successfully.`
            : `Job #${job.id} was saved as a draft.`,
      });
      sessionStorage.removeItem(DRAFT_KEY);
      setForm(EMPTY_FORM);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setNotice({
        type: "error",
        message:
          error.message || "Could not save this job posting. Please try again.",
      });
    } finally {
      setSaving(null);
    }
  };

  return (
    <main className="job-posting-page">
      <div className="container">
        <div className="job-posting-head">
          <div>
            <h1>Create a job posting</h1>
            <p>
              Active jobs appear on the VentrixCarros job portal within a
              minute.
            </p>
          </div>
          <Link to="/jobs" className="btn btn-outline">
            View jobs
          </Link>
        </div>

        {notice && (
          <div className={`job-posting-notice ${notice.type}`} role="status">
            {notice.message}
            {notice.jobLink && (
              <Link to="/jobs" className="job-posting-notice-link">
                View jobs
              </Link>
            )}
          </div>
        )}

        <form className="job-posting-card" onSubmit={handleSubmit}>
          <h2>Job details</h2>

          <div className="job-posting-grid">
            <label className="field">
              <span>
                Job title <b>*</b>
              </span>
              <input name="title" value={form.title} onChange={handleChange} maxLength={150} required autoComplete="off" placeholder="e.g. Senior Product Designer" />
            </label>

            <label className="field">
              <span>
                Department <b>*</b>
              </span>
              <input name="department" value={form.department} onChange={handleChange} maxLength={100} required placeholder="e.g. Product & Design" />
            </label>

            <label className="field">
              <span>
                Location <b>*</b>
              </span>
              <input name="location" value={form.location} onChange={handleChange} maxLength={150} required placeholder="e.g. Bengaluru, India" />
            </label>

            <label className="field">
              <span>
                Employment type <b>*</b>
              </span>
              <select name="job_type" value={form.job_type} onChange={handleChange} required>
                {JOB_TYPES.map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="field">
              <span>
                Experience <b>*</b>
              </span>
              <input name="experience_required" value={form.experience_required} onChange={handleChange} maxLength={100} required placeholder="e.g. 3–5 years" />
            </label>

            <label className="field">
              <span>Salary range</span>
              <input name="salary_range" value={form.salary_range} onChange={handleChange} maxLength={100} placeholder="e.g. ₹12–18 LPA" />
            </label>

            <label className="field">
              <span>
                Number of vacancies <b>*</b>
              </span>
              <input name="number_of_vacancies" type="number" min="1" step="1" value={form.number_of_vacancies} onChange={handleChange} required />
            </label>

            <label className="field field-full">
              <span>
                Required skills <b>*</b>
              </span>
              <textarea name="skills" value={form.skills} onChange={handleChange} required placeholder="One skill per line, or separate skills with commas" />
            </label>

            <label className="field field-full">
              <span>
                Qualification <b>*</b>
              </span>
              <textarea name="qualification" value={form.qualification} onChange={handleChange} maxLength={5000} required placeholder="Education, certifications, or equivalent experience required" />
            </label>

            <label className="field field-full">
              <span>
                Job description <b>*</b>
              </span>
              <textarea className="tall" name="description" value={form.description} onChange={handleChange} minLength={10} maxLength={10000} required placeholder="The role, responsibilities, and what success looks like" />
            </label>
          </div>

          <details className="job-posting-advanced">
            <summary>AI screening settings (optional)</summary>
            <div className="job-posting-grid">
              <label className="field">
                <span>AI selection threshold</span>
                <input name="select_threshold" type="number" min="0" max="100" step="1" value={form.select_threshold} onChange={handleChange} placeholder="Use system default" />
              </label>
              <label className="field">
                <span>AI rejection threshold</span>
                <input name="reject_threshold" type="number" min="0" max="100" step="1" value={form.reject_threshold} onChange={handleChange} placeholder="Use system default" />
              </label>
              <label className="field field-full">
                <span>Mandatory skills</span>
                <textarea name="mandatory_skills" value={form.mandatory_skills} onChange={handleChange} placeholder="Only non-negotiable skills, one per line" />
              </label>
              <label className="field field-full">
                <span>Mandatory qualifications</span>
                <textarea name="mandatory_qualifications" value={form.mandatory_qualifications} onChange={handleChange} placeholder="Only non-negotiable qualifications, one per line" />
              </label>
            </div>
          </details>

          <div className="job-posting-actions">
            <button className="btn btn-outline" type="submit" value="draft" disabled={Boolean(saving)}>
              {saving === "draft" ? "Saving…" : "Save as Draft"}
            </button>
            <button className="btn btn-primary" type="submit" value="active" disabled={Boolean(saving)}>
              {saving === "active" ? "Posting…" : "Post Job"}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}

export default JobPostingContent;
