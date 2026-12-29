import { useEffect, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  Activity,
  ArrowLeft,
  FileText,
  Mail,
  MessageSquareText,
  Scale,
  Sparkles,
  Target,
  UserCheck,
  X,
} from "lucide-react";
import "./ai-assistant.css";

const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ||
  window.APP_CONFIG?.API_BASE_URL ||
  ""
).replace(/\/+$/, "");

// Each tool uses an existing /api/ai endpoint.
const TOOLS = {
  workflow: {
    title: "Hiring pipeline insights",
    hint: "Spot where candidates are getting stuck across your jobs.",
    icon: Activity,
    endpoint: "time-to-hire",
    fields: [],
  },
  jobDescription: {
    title: "Write a job description",
    hint: "Turn a title and a few skills into a full job post.",
    icon: FileText,
    endpoint: "job-description",
    fields: ["title", "skills", "location"],
  },
  bias: {
    title: "Check a job post for bias",
    hint: "Find wording that could put good applicants off.",
    icon: Scale,
    endpoint: "bias-check",
    fields: ["job"],
  },
  questions: {
    title: "Interview questions",
    hint: "Get fair, job-related questions with what to listen for.",
    icon: MessageSquareText,
    endpoint: "interview-questions",
    fields: ["job"],
  },
  screen: {
    title: "AI screen applicants",
    hint: "Score every applicant for a job against its requirements.",
    icon: UserCheck,
    endpoint: "screen",
    fields: ["job"],
  },
  skillGap: {
    title: "Skill gap for an applicant",
    hint: "Compare one applicant's skills with the job.",
    icon: Target,
    endpoint: "skill-gap",
    fields: ["application"],
  },
  email: {
    title: "Draft an email",
    hint: "Write an email to a candidate in seconds.",
    icon: Mail,
    endpoint: "email-draft",
    fields: ["prompt", "optionalApplication"],
  },
};

// Which tools each sidebar page offers, most useful first.
const PAGES = [
  { match: "/dashboard", label: "Dashboard", tools: ["workflow", "screen", "jobDescription"] },
  {
    match: "/ai-recruitment",
    label: "AI Recruitment",
    tools: ["screen", "jobDescription", "questions", "skillGap", "bias", "email", "workflow"],
  },
  { match: "/airecruitment", label: "AI Recruitment", tools: ["screen", "jobDescription", "questions", "skillGap", "bias", "email", "workflow"] },
  { match: "/job-posting", label: "Post a job", tools: ["jobDescription", "bias"] },
  { match: "/job-details", label: "Job details", tools: ["bias", "questions", "screen"] },
  { match: "/jobs", label: "Jobs", tools: ["jobDescription", "bias", "questions"] },
  { match: "/candidates", label: "Candidates", tools: ["screen", "skillGap", "email"] },
  { match: "/applications", label: "Applications", tools: ["screen", "skillGap", "email"] },
  { match: "/shortlisted", label: "Shortlisted", tools: ["email", "questions", "skillGap"] },
  { match: "/interviews", label: "Interviews", tools: ["questions", "email"] },
  { match: "/analytics", label: "Analytics", tools: ["workflow"] },
  { match: "/subscription", label: "Subscription", tools: ["workflow", "jobDescription", "email"] },
  { match: "/company-profile", label: "Company profile", tools: ["jobDescription", "email", "workflow"] },
  { match: "/settings", label: "Settings", tools: ["workflow", "jobDescription", "email"] },
  { match: "/customer-support", label: "Customer support", tools: ["email", "workflow"] },
];

function pageFor(pathname) {
  return PAGES.find((page) => pathname === page.match || pathname.startsWith(page.match + "/"));
}

function token() {
  return localStorage.getItem("ventrixcarrosToken");
}

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token()}`,
      ...(options.headers || {}),
    },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.success === false) {
    const firstFieldError = Array.isArray(data.errors) ? data.errors[0]?.message : "";
    throw new Error(firstFieldError || data.message || "The AI assistant could not finish that.");
  }
  return data;
}

function splitList(text) {
  return text
    .split(/[\n,]/)
    .map((item) => item.trim())
    .filter(Boolean)
    .slice(0, 30);
}

function priorityClass(priority) {
  return `ai-assist-pill ai-assist-pill-${priority || "low"}`;
}

function Result({ toolKey, data }) {
  if (toolKey === "workflow") {
    return (
      <>
        {data.summary && <p className="ai-assist-summary">{data.summary}</p>}
        {(data.insights || []).map((item, index) => (
          <div className="ai-assist-item" key={index}>
            <div className="ai-assist-item-head">
              <strong>{item.title}</strong>
              <span className={priorityClass(item.priority)}>{item.priority}</span>
            </div>
            <p>{item.observation}</p>
            <p className="ai-assist-advice">{item.recommendation}</p>
          </div>
        ))}
      </>
    );
  }

  if (toolKey === "jobDescription") {
    return <pre className="ai-assist-text">{data.result?.description || data.description}</pre>;
  }

  if (toolKey === "bias") {
    const review = data.review || {};
    return (
      <>
        {review.summary && <p className="ai-assist-summary">{review.summary}</p>}
        {(review.findings || []).length === 0 && <p>No concerning wording found.</p>}
        {(review.findings || []).map((item, index) => (
          <div className="ai-assist-item" key={index}>
            <strong><span className="hang-quote">“</span>{item.phrase}”</strong>
            <p>{item.concern}</p>
            <p className="ai-assist-advice">Try: {item.suggestedRewrite}</p>
          </div>
        ))}
      </>
    );
  }

  if (toolKey === "questions") {
    const questions = data.questions?.questions || data.questions || [];
    return (
      <ol className="ai-assist-list">
        {questions.map((item, index) => (
          <li key={index}>
            <span className="ai-assist-pill">{item.category}</span>
            <strong>{item.question}</strong>
            <p>{item.evaluationGuide}</p>
          </li>
        ))}
      </ol>
    );
  }

  if (toolKey === "screen") {
    const results = data.results || [];
    if (!results.length) return <p>There are no applicants to screen for this job yet.</p>;
    return (
      <>
        {results.map((item) => (
          <div className="ai-assist-item" key={item.applicationId}>
            <div className="ai-assist-item-head">
              <strong>{item.candidateName || "Candidate"}</strong>
              <span className="ai-assist-score">{Math.round(Number(item.score) || 0)}%</span>
            </div>
            {item.decision && <span className="ai-assist-pill">{String(item.decision).toLowerCase()}</span>}
            {item.decisionReason && <p>{item.decisionReason}</p>}
          </div>
        ))}
        <p className="ai-assist-note">Scores are saved. Refresh the Candidates page to see them there.</p>
      </>
    );
  }

  if (toolKey === "skillGap") {
    const analysis = data.analysis || {};
    const sections = Object.entries(analysis).filter(([, value]) => Array.isArray(value));
    return (
      <>
        {analysis.summary && <p className="ai-assist-summary">{analysis.summary}</p>}
        {sections.map(([key, items]) => (
          <div className="ai-assist-item" key={key}>
            <strong>{key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())}</strong>
            <ul className="ai-assist-bullets">
              {items.map((item, index) => (
                <li key={index}>{item}</li>
              ))}
            </ul>
          </div>
        ))}
      </>
    );
  }

  if (toolKey === "email") {
    const draft = data.draft || {};
    return (
      <>
        {draft.recipientEmail && <p className="ai-assist-note">To: {draft.recipientEmail}</p>}
        <p className="ai-assist-summary">
          <strong>Subject:</strong> {draft.subject}
        </p>
        <pre className="ai-assist-text">{draft.body}</pre>
      </>
    );
  }

  return null;
}

function resultText(toolKey, data) {
  if (toolKey === "jobDescription") return data.result?.description || data.description || "";
  if (toolKey === "email") return `Subject: ${data.draft?.subject || ""}\n\n${data.draft?.body || ""}`;
  return "";
}

function AiAssistant() {
  const { pathname } = useLocation();
  const page = pageFor(pathname);

  const [open, setOpen] = useState(false);
  // On phones the launcher shows "AI Assistant" for 2 seconds when a page
  // opens, then shrinks back to the round icon.
  const [intro, setIntro] = useState(true);

  useEffect(() => {
    setIntro(true);
    const timer = setTimeout(() => setIntro(false), 2000);
    return () => clearTimeout(timer);
  }, [pathname]);
  const [toolKey, setToolKey] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [form, setForm] = useState({ title: "", skills: "", location: "", jobId: "", applicationId: "", prompt: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  const tool = toolKey ? TOOLS[toolKey] : null;
  const needsJobs = tool?.fields.includes("job");
  const needsApplications =
    tool?.fields.includes("application") || tool?.fields.includes("optionalApplication");

  // Start fresh on every page.
  useEffect(() => {
    setOpen(false);
    setToolKey(null);
    setResult(null);
    setError("");
  }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (event) => event.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!needsJobs || jobs.length) return;
    request("/jobs/mine")
      .then((data) => setJobs(data.jobs || []))
      .catch((loadError) => setError(loadError.message));
  }, [needsJobs, jobs.length]);

  useEffect(() => {
    if (!needsApplications || applications.length) return;
    request("/applications")
      .then((data) => setApplications(data.applications || []))
      .catch((loadError) => setError(loadError.message));
  }, [needsApplications, applications.length]);

  const selectedApplication = useMemo(
    () => applications.find((item) => String(item.id) === String(form.applicationId)),
    [applications, form.applicationId]
  );

  if (!page || !token()) return null;

  function chooseTool(key) {
    setToolKey(key);
    setResult(null);
    setError("");
    setCopied(false);
  }

  function update(field) {
    return (event) => setForm((current) => ({ ...current, [field]: event.target.value }));
  }

  async function run(event) {
    event.preventDefault();
    if (busy) return;

    let body = {};
    if (toolKey === "jobDescription") {
      if (!form.title.trim()) return setError("Enter a job title.");
      body = { title: form.title.trim(), skills: splitList(form.skills) };
      if (form.location.trim()) body.location = form.location.trim();
    } else if (["bias", "questions", "screen"].includes(toolKey)) {
      if (!form.jobId) return setError("Choose a job.");
      body = { jobId: Number(form.jobId) };
      if (toolKey === "questions") body.questionCount = 8;
    } else if (toolKey === "skillGap") {
      if (!selectedApplication) return setError("Choose an applicant.");
      body = { jobId: selectedApplication.job_id, candidateId: selectedApplication.candidate_id };
    } else if (toolKey === "email") {
      if (!form.prompt.trim()) return setError("Describe the email you want.");
      body = { prompt: form.prompt.trim() };
      if (form.applicationId) body.applicationId = Number(form.applicationId);
    }

    setBusy(true);
    setError("");
    setResult(null);
    setCopied(false);
    try {
      const data = await request(`/ai/${tool.endpoint}`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      setResult(data);
    } catch (runError) {
      setError(runError.message);
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(resultText(toolKey, result));
      setCopied(true);
    } catch {
      setError("Could not copy. Select the text and copy it instead.");
    }
  }

  return (
    <>
      <button
        type="button"
        className={`ai-assist-fab${open ? " is-open" : ""}${intro ? " is-intro" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="aiAssistantPanel"
        aria-label="AI Assistant"
      >
        <Sparkles aria-hidden="true" size={18} />
        <span className="ai-assist-fab-label">
          <span className="ai-assist-fab-text">AI Assistant</span>
        </span>
      </button>

      {open && <div className="ai-assist-backdrop" onClick={() => setOpen(false)} />}

      <aside
        id="aiAssistantPanel"
        className={`ai-assist-panel${open ? " is-open" : ""}`}
        aria-hidden={!open}
        aria-label="AI assistant"
      >
        <header className="ai-assist-head">
          {tool ? (
            <button type="button" className="ai-assist-icon-btn" onClick={() => chooseTool(null)} aria-label="Back to tools">
              <ArrowLeft size={18} aria-hidden="true" />
            </button>
          ) : (
            <span className="ai-assist-badge">
              <Sparkles size={16} aria-hidden="true" />
            </span>
          )}
          <div className="ai-assist-head-text">
            <strong>{tool ? tool.title : "AI Assistant"}</strong>
            <span>{tool ? tool.hint : `Helpful for ${page.label}`}</span>
          </div>
          <button type="button" className="ai-assist-icon-btn" onClick={() => setOpen(false)} aria-label="Close AI assistant">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="ai-assist-body">
          {!tool && (
            <div className="ai-assist-tools">
              {page.tools.map((key) => {
                const Icon = TOOLS[key].icon;
                return (
                  <button type="button" key={key} className="ai-assist-tool" onClick={() => chooseTool(key)}>
                    <span className="ai-assist-tool-icon">
                      <Icon size={18} aria-hidden="true" />
                    </span>
                    <span>
                      <strong>{TOOLS[key].title}</strong>
                      <small>{TOOLS[key].hint}</small>
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {tool && (
            <form className="ai-assist-form" onSubmit={run} noValidate>
              {tool.fields.includes("title") && (
                <>
                  <label htmlFor="aiTitle">Job title</label>
                  <input id="aiTitle" value={form.title} onChange={update("title")} maxLength={150} placeholder="e.g. Frontend Developer" />
                  <label htmlFor="aiSkills">Key skills</label>
                  <input id="aiSkills" value={form.skills} onChange={update("skills")} placeholder="React, TypeScript, testing" />
                  <label htmlFor="aiLocation">Location (optional)</label>
                  <input id="aiLocation" value={form.location} onChange={update("location")} maxLength={150} placeholder="e.g. Chennai or Remote" />
                </>
              )}

              {tool.fields.includes("job") && (
                <>
                  <label htmlFor="aiJob">Job</label>
                  <select id="aiJob" value={form.jobId} onChange={update("jobId")}>
                    <option value="">Choose a job</option>
                    {jobs.map((job) => (
                      <option key={job.id} value={job.id}>
                        {job.title}
                        {job.status && job.status !== "active" ? ` (${job.status})` : ""}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {(tool.fields.includes("application") || tool.fields.includes("optionalApplication")) && (
                <>
                  <label htmlFor="aiApplication">
                    {tool.fields.includes("application") ? "Applicant" : "Candidate (optional)"}
                  </label>
                  <select id="aiApplication" value={form.applicationId} onChange={update("applicationId")}>
                    <option value="">
                      {tool.fields.includes("application") ? "Choose an applicant" : "No specific candidate"}
                    </option>
                    {applications.map((application) => (
                      <option key={application.id} value={application.id}>
                        {application.candidate?.name || "Candidate"} · {application.job?.title || "Job"}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {tool.fields.includes("prompt") && (
                <>
                  <label htmlFor="aiPrompt">What should the email say?</label>
                  <textarea
                    id="aiPrompt"
                    rows={4}
                    maxLength={2000}
                    value={form.prompt}
                    onChange={update("prompt")}
                    placeholder="e.g. Invite them to a 30 minute video interview next week"
                  />
                </>
              )}

              {error && (
                <div className="ai-assist-error" role="alert">
                  {error}
                </div>
              )}

              <button type="submit" className="ai-assist-run" disabled={busy}>
                <Sparkles size={16} aria-hidden="true" />
                {busy ? "Working…" : result ? "Run again" : "Run"}
              </button>
            </form>
          )}

          {tool && result && (
            <section className="ai-assist-result" aria-live="polite">
              <Result toolKey={toolKey} data={result} />
              {resultText(toolKey, result) && (
                <button type="button" className="ai-assist-copy" onClick={copy}>
                  {copied ? "Copied" : "Copy text"}
                </button>
              )}
            </section>
          )}
        </div>
      </aside>
    </>
  );
}

export default AiAssistant;
