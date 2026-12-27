import { useEffect } from "react";
import { useNavigate } from "react-router-dom";

/* API helpers                                                         */
const getApiBase = () => {
  const baseUrl = import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL;

  if (typeof baseUrl !== "string" || !baseUrl.trim()) {
    throw new Error("VITE_API_BASE_URL is missing from the frontend environment.");
  }

  return baseUrl.trim().replace(/\/+$/, "");
};
const getToken = () => localStorage.getItem("ventrixcarrosToken");

async function readApiResponse(response) {
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const validationMessage = data.errors
      ?.map((item) => item.message)
      .join(" ");
    throw new Error(
      validationMessage ||
        data.message ||
        "The request could not be completed.",
    );
  }
  return data;
}

async function postAiRequest(path, body) {
  const response = await fetch(getApiBase() + "/ai/" + path, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + getToken(),
    },
    body: JSON.stringify(body || {}),
    signal: AbortSignal.timeout(path === "screen" ? 120000 : 40000),
  });
  return readApiResponse(response);
}

/* ------------------------------------------------------------------ */
/* Small DOM helpers                                                   */
/* ------------------------------------------------------------------ */

const $ = (id) => document.getElementById(id);

function addText(parent, text, style) {
  const el = document.createElement("div");
  el.textContent = text;
  el.style.cssText = style;
  parent.appendChild(el);
  return el;
}

function getCardOutput(card) {
  let output = card.querySelector(".ai-tool-output");
  if (!output) {
    output = document.createElement("div");
    output.className = "screening-results ai-tool-output";
    output.setAttribute("role", "status");
    output.setAttribute("aria-live", "polite");
    card.appendChild(output);
  }
  return output;
}

/* ------------------------------------------------------------------ */
/* Result renderers                                                    */
/* ------------------------------------------------------------------ */

function renderOptimizer(result, value) {
  result.style.cssText =
    "display:flex;flex-direction:column;gap:14px;overflow-wrap:anywhere;";

  const summaryBox = document.createElement("div");
  summaryBox.style.cssText =
    "padding:16px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;color:#1e3a8a;";
  addText(
    summaryBox,
    "Analysis Summary",
    "font-size:15px;font-weight:700;margin-bottom:8px;",
  );
  addText(
    summaryBox,
    value.summary || "No analysis summary available.",
    "font-size:14px;line-height:1.7;",
  );
  result.appendChild(summaryBox);

  addText(
    result,
    "AI Recommendations",
    "font-size:16px;font-weight:700;margin-top:4px;",
  );

  const priorityColors = {
    high: ["#fee2e2", "#b91c1c"],
    medium: ["#fef3c7", "#92400e"],
    low: ["#dcfce7", "#166534"],
  };

  value.insights.forEach((item, index) => {
    if (!item || typeof item !== "object") return;

    const insightCard = document.createElement("div");
    insightCard.style.cssText =
      "padding:16px;border:1px solid #dbe3ef;border-radius:12px;background:#ffffff;color:#1e293b;";

    const header = document.createElement("div");
    header.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px;";

    const title = document.createElement("div");
    title.style.cssText =
      "font-size:15px;font-weight:700;line-height:1.5;flex:1;";
    title.textContent = index + 1 + ". " + (item.title || "Recommendation");

    const priority = String(item.priority || "unspecified")
      .toLowerCase()
      .trim();
    const colors = priorityColors[priority] || ["#e2e8f0", "#475569"];
    const badge = document.createElement("span");
    badge.style.cssText =
      "padding:5px 10px;border-radius:20px;font-size:11px;font-weight:700;background:" +
      colors[0] +
      ";color:" +
      colors[1] +
      ";";
    badge.textContent = priority.toUpperCase();

    header.append(title, badge);
    insightCard.appendChild(header);

    const addSection = (label, content, background) => {
      const section = document.createElement("div");
      section.style.cssText =
        "padding:12px;margin-top:10px;border-radius:8px;background:" +
        background +
        ";";
      addText(
        section,
        label,
        "font-size:12px;font-weight:700;margin-bottom:6px;color:#475569;",
      );
      addText(
        section,
        content || "Not available.",
        "font-size:13px;line-height:1.7;color:#334155;",
      );
      insightCard.appendChild(section);
    };

    addSection("OBSERVATION", item.observation, "#f1f5f9");
    addSection("RECOMMENDATION", item.recommendation, "#eff6ff");
    result.appendChild(insightCard);
  });

  if (value.insights.length === 0) {
    const empty = document.createElement("p");
    empty.textContent = "No recommendations are currently available.";
    result.appendChild(empty);
  }
}

function renderQuestions(result, questions) {
  questions.forEach((item, index) => {
    const questionCard = document.createElement("div");
    questionCard.style.cssText =
      "padding:16px;margin-bottom:12px;border:1px solid #dbe3ef;border-radius:12px;background:#ffffff;color:#1e293b;";

    addText(
      questionCard,
      "QUESTION " + (index + 1) + " - " + (item.category || "General"),
      "font-size:12px;font-weight:700;color:#2563eb;margin-bottom:10px;",
    );
    addText(
      questionCard,
      item.question || "",
      "font-size:15px;font-weight:600;line-height:1.6;margin-bottom:12px;",
    );

    const guide = document.createElement("div");
    guide.style.cssText =
      "padding:12px;background:#f1f5f9;border-radius:8px;font-size:13px;line-height:1.7;color:#475569;";
    const guideTitle = document.createElement("strong");
    guideTitle.textContent = "Evaluation Guide";
    const guideText = document.createElement("div");
    guideText.textContent = item.evaluationGuide || "";
    guide.append(guideTitle, guideText);

    questionCard.appendChild(guide);
    result.appendChild(questionCard);
  });
}

function renderBias(result, value) {
  const summary = document.createElement("div");
  summary.style.cssText =
    "padding:16px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;margin-bottom:14px;";
  addText(
    summary,
    "Analysis Summary",
    "font-size:15px;font-weight:700;color:#1e40af;margin-bottom:8px;",
  );
  addText(
    summary,
    value.summary || "",
    "font-size:14px;line-height:1.7;color:#334155;",
  );
  result.appendChild(summary);

  addText(
    result,
    value.findings.length + " suggested improvements",
    "font-size:13px;font-weight:600;color:#64748b;margin-bottom:12px;",
  );

  const label =
    "font-size:12px;font-weight:600;color:#64748b;margin-bottom:5px;";

  value.findings.forEach((item, index) => {
    const finding = document.createElement("div");
    finding.style.cssText =
      "padding:16px;margin-bottom:12px;border:1px solid #dbe3ef;border-radius:12px;background:#ffffff;overflow-wrap:anywhere;";

    addText(
      finding,
      "FINDING " + (index + 1),
      "font-size:12px;font-weight:700;color:#2563eb;margin-bottom:12px;",
    );
    addText(finding, "Identified Phrase", label);
    addText(
      finding,
      item.phrase || "",
      "padding:10px;background:#fef2f2;color:#b91c1c;border-radius:8px;margin-bottom:12px;font-weight:600;",
    );
    addText(finding, "Potential Concern", label);
    addText(
      finding,
      item.concern || "",
      "font-size:14px;color:#334155;line-height:1.7;margin-bottom:12px;",
    );
    addText(finding, "Suggested Alternative", label);
    addText(
      finding,
      item.suggestedRewrite || "",
      "padding:10px;background:#f0fdf4;color:#15803d;border-radius:8px;font-weight:600;",
    );
    result.appendChild(finding);
  });

  if (!value.findings.length) {
    addText(
      result,
      "No potential bias findings were returned.",
      "padding:12px;color:#15803d;background:#f0fdf4;border-radius:8px;",
    );
  }

  addText(
    result,
    "AI-generated feedback is advisory and should be reviewed by the recruiter.",
    "font-size:12px;color:#64748b;line-height:1.6;margin-top:12px;",
  );
}

// Skill gap result: summary, matched and missing skills as chips, then suggestions.
function renderSkillGap(result, value) {
  result.style.cssText =
    "display:flex;flex-direction:column;gap:14px;overflow-wrap:anywhere;";

  const summaryBox = document.createElement("div");
  summaryBox.style.cssText =
    "padding:16px;background:#eff6ff;border:1px solid #bfdbfe;border-radius:12px;color:#1e3a8a;";
  addText(summaryBox, "Analysis Summary", "font-size:15px;font-weight:700;margin-bottom:8px;");
  addText(summaryBox, value.summary || "No summary available.", "font-size:14px;line-height:1.7;");
  result.appendChild(summaryBox);

  const addChips = (label, items, background, color, emptyText) => {
    const section = document.createElement("div");
    addText(section, label, "font-size:13px;font-weight:700;color:#475569;margin-bottom:8px;");
    const list = document.createElement("div");
    list.style.cssText = "display:flex;flex-wrap:wrap;gap:8px;";
    (Array.isArray(items) ? items : []).forEach((item) => {
      const chip = document.createElement("span");
      chip.style.cssText =
        "padding:6px 12px;border-radius:20px;font-size:13px;font-weight:600;background:" +
        background + ";color:" + color + ";";
      chip.textContent = String(item);
      list.appendChild(chip);
    });
    if (!list.children.length) {
      addText(list, emptyText, "font-size:13px;color:#64748b;");
    }
    section.appendChild(list);
    result.appendChild(section);
  };

  addChips("Matched skills", value.matchedSkills, "#dcfce7", "#166534", "No matched skills found.");
  addChips("Missing skills", value.missingSkills, "#fee2e2", "#b91c1c", "No missing skills. Great match!");

  const recs = Array.isArray(value.recommendations) ? value.recommendations : [];
  if (recs.length) {
    const box = document.createElement("div");
    box.style.cssText = "padding:14px;border:1px solid #dbe3ef;border-radius:12px;background:#ffffff;";
    addText(box, "Suggestions", "font-size:13px;font-weight:700;color:#475569;margin-bottom:6px;");
    recs.forEach((item) => addText(box, "• " + item, "font-size:14px;line-height:1.7;color:#334155;"));
    result.appendChild(box);
  }
}

function renderScreeningResults(container, results) {
  container.replaceChildren();
  container.hidden = false;

  if (!results.length) {
    container.textContent = "No applications were found for this job yet.";
    return;
  }

  results.forEach((result) => {
    const card = document.createElement("div");
    card.className = "screening-result";

    const p = (text) => {
      const el = document.createElement("p");
      el.textContent = text;
      return el;
    };

    const name = document.createElement("strong");
    name.textContent = result.candidateName || "Candidate";

    const score = document.createElement("span");
    score.className = "screening-score";
    score.textContent = (Number(result.score) || 0) + "% match";

    const email = p(
      result.decision === "SELECTED"
        ? "Shortlist email: " +
            (result.emailStatus || (result.emailSent ? "sent" : "not sent"))
        : "Shortlist email: not applicable",
    );

    const viewProfile = document.createElement("button");
    viewProfile.type = "button";
    viewProfile.className = "btn btn-outline";
    viewProfile.textContent = "Open candidate profile";
    viewProfile.addEventListener("click", () => {
      window.location.href =
        "candidate-detail.html?applicationId=" +
        encodeURIComponent(result.applicationId);
    });

    card.append(
      name,
      score,
      p("AI recommendation: " + (result.decision || "REVIEW REQUIRED")),
      p(result.decisionReason || "Recruiter review is required."),
      p(result.summary || "No screening summary was returned."),
      p(
        "Matched skills: " +
          ((result.matchedSkills || []).join(", ") || "None listed"),
      ),
      p(
        "Skills not listed: " +
          ((result.missingSkills || []).join(", ") || "None"),
      ),
      email,
      viewProfile,
    );
    container.appendChild(card);
  });
}

/* ------------------------------------------------------------------ */
/* The hook                                                            */
/* ------------------------------------------------------------------ */

const JOB_SECTION_LABELS = {
  overview: "Job Overview",
  scope: "Job Scope",
  responsibilities: "Roles and Responsibilities",
  requiredTechnicalSkills: "Required Technical Skills",
  preferredSkills: "Preferred Skills",
  educationalQualifications: "Educational Qualifications",
  experienceRequirements: "Experience Requirements",
  keyCompetencies: "Key Competencies",
};
const JOB_SECTION_KEYS = Object.keys(JOB_SECTION_LABELS);

const JOB_TEMPLATE = {
  overview: "[Describe the purpose and expected outcomes of this role.]",
  scope:
    "[Describe the products, services, systems, or team scope this role supports.]",
  responsibilities:
    "- [Add a role-specific responsibility]\n- [Add another responsibility]",
  requiredTechnicalSkills:
    "- [Add a required technical skill]\n- [Add another required skill]",
  preferredSkills: "- [Add a preferred skill or tool]",
  educationalQualifications:
    "[Add relevant qualifications or equivalent experience.]",
  experienceRequirements: "[Add role-relevant experience expectations.]",
  keyCompetencies: "- [Add a competency relevant to success in this role]",
};

/**
 * Wires up the AI Recruitment page (job loading, screening, JD generator,
 * interview questions, skill gap, bias check, time-to-hire optimizer, search).
 * Call it once inside <AiRecruitmentContent />.
 */
export default function useAiRecruitment() {
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    const cleanups = [];
    const on = (el, type, handler) => {
      if (!el) return;
      el.addEventListener(type, handler);
      cleanups.push(() => el.removeEventListener(type, handler));
    };

    /* ---------- elements ---------- */
    const jobSelect = $("screenJobSelect");
    const screeningStatus = $("screeningStatus");
    const screeningProgress = $("screeningProgress");
    const screeningResults = $("screeningResults");
    const runScreeningButton = $("runScreeningButton");

    const featureCards = Array.from(document.querySelectorAll(".feature-card"));
    const cardByTitle = (title) =>
      featureCards.find((card) =>
        card.querySelector(".feature-title")?.textContent.includes(title),
      );

    const cards = {
      jobDescription: cardByTitle("AI Job Description Generator"),
      interview: cardByTitle("AI Interview Question Generator"),
      skillGap: cardByTitle("AI Skill Gap Analysis"),
      bias: cardByTitle("AI Diversity & Bias Check"),
      optimizer: cardByTitle("AI Time-to-Hire Optimizer"),
    };

    const savedToolOutputs = new WeakMap();
    let latestScreeningResults = [];

    const setScreeningStatus = (message) => {
      screeningStatus.textContent = message;
    };

    /* ---------- generic card output ---------- */
    function showCardOutput(card, value) {
      const output = getCardOutput(card);
      output.replaceChildren();
      output.hidden = false;

      const result = document.createElement("div");
      result.className = "screening-result";

      const questions = Array.isArray(value) ? value : value?.questions;

      if (
        card === cards.optimizer &&
        value &&
        typeof value === "object" &&
        Array.isArray(value.insights)
      ) {
        renderOptimizer(result, value);
      } else if (card === cards.interview && Array.isArray(questions)) {
        renderQuestions(result, questions);
      } else if (
        card === cards.skillGap &&
        value &&
        typeof value === "object" &&
        (Array.isArray(value.matchedSkills) || Array.isArray(value.missingSkills))
      ) {
        renderSkillGap(result, value);
      } else if (
        card === cards.bias &&
        value &&
        Array.isArray(value.findings)
      ) {
        renderBias(result, value);
      } else {
        const text = document.createElement("pre");
        text.style.whiteSpace = "pre-wrap";
        text.style.overflowWrap = "anywhere";
        text.style.font = "inherit";
        text.style.color = "inherit";
        text.textContent =
          typeof value === "string" ? value : JSON.stringify(value, null, 2);
        result.appendChild(text);
      }

      output.appendChild(result);
      savedToolOutputs.set(card, value);
    }

    async function runCardTool(button, card, loadingText, action) {
      const originalText = button.textContent;
      button.disabled = true;
      button.textContent = loadingText;
      getCardOutput(card).hidden = true;
      savedToolOutputs.delete(card);

      try {
        showCardOutput(card, await action());
      } catch (error) {
        showCardOutput(
          card,
          "Could not complete this request: " + error.message,
        );
      } finally {
        button.disabled = false;
        button.textContent = originalText;
      }
    }

    function requireJob() {
      const jobId = Number(jobSelect.value);
      if (!jobId) {
        setScreeningStatus("Choose one of your active jobs first.");
        jobSelect.focus();
        return null;
      }
      return jobId;
    }

    /* ---------- load company jobs ---------- */
    function addOption(label, value = "") {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = label;
      jobSelect.appendChild(option);
    }

    async function loadCompanyJobs() {
      const token = getToken();
      if (!token) {
        window.location.href = "/login";
        return;
      }

      try {
        const headers = { Authorization: "Bearer " + token };
        const base = getApiBase();
        const [companyRes, jobsRes, appsRes] = await Promise.all([
          fetch(base + "/companies/mine", { headers }),
          fetch(base + "/jobs", { headers }),
          fetch(base + "/applications", { headers }).catch(() => null),
        ]);
        const companyData = await readApiResponse(companyRes);
        const jobsData = await readApiResponse(jobsRes);
        const appsData = appsRes
          ? await readApiResponse(appsRes).catch(() => ({ applications: [] }))
          : { applications: [] };
        if (cancelled) return;

        window.screeningApplications = Array.isArray(appsData.applications)
          ? appsData.applications
          : [];

        const companyId = Number(companyData.company && companyData.company.id);
        const companyJobs = (jobsData.jobs || []).filter(
          (job) =>
            Number(job.company_id || (job.company && job.company.id)) ===
            companyId,
        );

        jobSelect.replaceChildren();
        if (!companyJobs.length) {
          addOption("No active jobs found", "");
          setScreeningStatus(
            "Create and activate a job before using job-based tools.",
          );
          runScreeningButton.disabled = true;
          return;
        }

        addOption("Select a job", "");
        runScreeningButton.disabled = false;
        companyJobs.forEach((job) => {
          addOption(
            job.location ? job.title + " — " + job.location : job.title,
            job.id,
          );
        });
        setScreeningStatus(
          "Choose a job to screen applicants or review its description.",
        );
      } catch (error) {
        if (cancelled) return;
        jobSelect.replaceChildren();
        addOption("Could not load jobs", "");
        runScreeningButton.disabled = true;
        setScreeningStatus(
          error.message ||
            "Could not load your jobs. Check that the backend is running.",
        );
      }
    }

    /* ---------- candidate screening ---------- */
    on(runScreeningButton, "click", async () => {
      const jobId = Number(jobSelect.value);
      if (!jobId) {
        setScreeningStatus("Choose one of your active jobs first.");
        return;
      }

      runScreeningButton.disabled = true;
      screeningProgress.hidden = false;
      screeningProgress.removeAttribute("value");

      const eligibleCount = (window.screeningApplications || []).filter(
        (a) =>
          Number(a.job?.id || a.job_id) === jobId &&
          ["submitted", "reviewing"].includes(a.status) &&
          !a.screening_details?.decision,
      ).length;

      setScreeningStatus(
        eligibleCount
          ? `Screening ${eligibleCount} eligible application${eligibleCount === 1 ? "" : "s"} against the selected job…`
          : "Checking saved screening results for the selected job…",
      );
      screeningResults.hidden = true;

      try {
        const data = await postAiRequest("screen", { jobId });
        latestScreeningResults = data.results || [];
        renderScreeningResults(screeningResults, latestScreeningResults);

        if (!latestScreeningResults.length) {
          setScreeningStatus(
            "No eligible applications found. Check for submitted or reviewing applications.",
          );
          screeningProgress.hidden = true;
          return;
        }

        const count = (d) =>
          latestScreeningResults.filter((i) => i.decision === d).length;
        const summary = {
          jobId,
          screened: latestScreeningResults.length,
          selected: count("SELECTED"),
          rejected: count("REJECTED"),
          reviewRequired: count("REVIEW REQUIRED"),
          completedAt: new Date().toISOString(),
        };
        try {
          sessionStorage.setItem(
            "ventrixcarros.screeningSummary",
            JSON.stringify(summary),
          );
        } catch {
          setScreeningStatus(
            "Screening completed; opening the filtered Candidates page.",
          );
        }
        setScreeningStatus(
          `Screening complete: ${summary.screened} application${summary.screened === 1 ? "" : "s"}. Opening Candidates…`,
        );
        screeningProgress.hidden = true;
        navigate(`/candidates?jobId=${encodeURIComponent(jobId)}`);
      } catch (error) {
        setScreeningStatus(
          error.message || "Screening failed. Please try again.",
        );
        screeningProgress.hidden = true;
      } finally {
        runScreeningButton.disabled = false;
      }
    });

    /* ---------- job description generator ---------- */
    const jdFields = Array.from(
      cards.jobDescription.querySelectorAll("[data-job-section]"),
    );
    const jdTitleInput = $("jobDescriptionTitle");
    const jdStatus = $("jobDescriptionStatus");
    const jdOutput = $("jobDescriptionOutput");
    const generateBtn = $("generateJobDescriptionButton");
    const templateBtn = $("useJobDescriptionTemplateButton");
    const continueBtn = $("continueToPostJobButton");
    let lastAppliedSections = null;
    let lastAppliedSource = null;

    const collectSections = () =>
      Object.fromEntries(jdFields.map((f) => [f.dataset.jobSection, f.value]));

    const hasEditedSections = () => {
      if (!lastAppliedSections) return false;
      const current = collectSections();
      return JOB_SECTION_KEYS.some(
        (k) => current[k] !== lastAppliedSections[k],
      );
    };

    const confirmReplacement = () =>
      !hasEditedSections() ||
      window.confirm(
        "You have edited the current sections. Replace those edits with new content?",
      );

    function applySections(sections, source) {
      jdFields.forEach((f) => {
        f.value = sections[f.dataset.jobSection];
      });
      jdOutput.hidden = false;
      continueBtn.disabled = false;
      lastAppliedSections = collectSections();
      lastAppliedSource = source;
      generateBtn.textContent =
        source === "ai" ? "Regenerate with AI" : "Generate with AI";
    }

    const buildDescription = () => {
      const sections = collectSections();
      return JOB_SECTION_KEYS.map(
        (k) => `${JOB_SECTION_LABELS[k]}\n${sections[k].trim()}`,
      ).join("\n\n");
    };

    on(templateBtn, "click", () => {
      if (!confirmReplacement()) return;
      applySections(JOB_TEMPLATE, "template");
      jdStatus.textContent =
        "Template loaded (not AI-generated). Replace every bracketed prompt before continuing.";
    });

    on(generateBtn, "click", async () => {
      if (!jdTitleInput.reportValidity()) return;
      if (!confirmReplacement()) return;

      const originalLabel = generateBtn.textContent;
      generateBtn.disabled = true;
      templateBtn.disabled = true;
      continueBtn.disabled = true;
      generateBtn.textContent = "Generating…";
      jdStatus.textContent = "Generating job description with AI…";

      const skills = $("jobDescriptionSkills")
        .value.split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean);

      try {
        const data = await postAiRequest("job-description", {
          title: jdTitleInput.value.trim(),
          department: $("jobDescriptionDepartment").value.trim(),
          seniority: $("jobDescriptionExperience").value.trim(),
          employmentType: $("jobDescriptionEmploymentType").value,
          location: $("jobDescriptionLocation").value.trim(),
          skills,
          extraDetails: $("jobDescriptionDetails").value.trim(),
        });

        if (
          !data.sections ||
          JOB_SECTION_KEYS.some(
            (k) =>
              typeof data.sections[k] !== "string" || !data.sections[k].trim(),
          )
        ) {
          throw new Error(
            "The AI response did not contain all required job description sections.",
          );
        }

        applySections(data.sections, "ai");
        jdStatus.textContent =
          "AI draft generated. Review and edit every section before continuing.";
      } catch (error) {
        jdStatus.textContent =
          "AI generation failed: " + (error.message || "Please try again.");
      } finally {
        generateBtn.disabled = false;
        templateBtn.disabled = false;
        continueBtn.disabled = !lastAppliedSections;
        generateBtn.textContent =
          lastAppliedSource === "ai" ? "Regenerate with AI" : originalLabel;
      }
    });

    on(continueBtn, "click", () => {
      if (!jdTitleInput.reportValidity()) return;
      const sections = collectSections();

      if (JOB_SECTION_KEYS.some((k) => !sections[k].trim())) {
        jdStatus.textContent = "Complete all eight sections before continuing.";
        return;
      }
      if (
        lastAppliedSource === "template" &&
        Object.values(sections).some((v) => /\[[^\]]+\]/.test(v))
      ) {
        jdStatus.textContent =
          "Replace all bracketed template prompts before continuing.";
        return;
      }

      const description = buildDescription();
      if (description.length > 10000) {
        jdStatus.textContent =
          "The combined description exceeds the 10,000-character posting limit. Shorten the sections before continuing.";
        return;
      }

      const draft = {
        title: jdTitleInput.value.trim(),
        department: $("jobDescriptionDepartment").value.trim(),
        experienceLevel: $("jobDescriptionExperience").value.trim(),
        employmentType: $("jobDescriptionEmploymentType").value,
        location: $("jobDescriptionLocation").value.trim(),
        sections,
        description,
      };

      try {
        sessionStorage.setItem(
          "ventrixcarros.generatedJobDraft",
          JSON.stringify(draft),
        );
        window.location.href = "/job-posting";
      } catch (error) {
        console.error("Could not transfer the generated job details:", error);
        jdStatus.textContent =
          "Could not transfer the job details to the posting form. Check that browser session storage is available.";
      }
    });

    /* ---------- interview questions ---------- */
    const [interviewGen, interviewBank] = cards.interview.querySelectorAll(
      ".feature-actions .btn",
    );

    on(interviewGen, "click", () => {
      const jobId = requireJob();
      if (!jobId) return;
      const entered = window.prompt(
        "How many interview questions? Enter a number from 3 to 12:",
        "8",
      );
      if (entered === null) return;
      const questionCount = Number(entered);
      if (
        !Number.isInteger(questionCount) ||
        questionCount < 3 ||
        questionCount > 12
      ) {
        showCardOutput(cards.interview, "Enter a whole number from 3 to 12.");
        return;
      }
      runCardTool(interviewGen, cards.interview, "Generating…", async () => {
        const data = await postAiRequest("interview-questions", {
          jobId,
          questionCount,
        });
        return data.questions ?? data;
      });
    });

    on(interviewBank, "click", () => {
      showCardOutput(
        cards.interview,
        savedToolOutputs.get(cards.interview) ||
          "Generate interview questions for a job first. The generated questions will appear here.",
      );
    });

    /* ---------- skill gap ---------- */
    const [skillAnalyze, skillView] = cards.skillGap.querySelectorAll(
      ".feature-actions .btn",
    );

    on(skillAnalyze, "click", () => {
      const jobId = requireJob();
      if (!jobId) return;
      const text = window.prompt(
        "Enter the candidate ID for an applicant to this job. You can find candidate IDs on the Candidates page:",
      );
      if (text === null) return;
      const candidateId = Number(text);
      if (!Number.isInteger(candidateId) || candidateId <= 0) {
        showCardOutput(cards.skillGap, "Enter a valid positive candidate ID.");
        return;
      }
      runCardTool(skillAnalyze, cards.skillGap, "Analyzing…", async () => {
        const data = await postAiRequest("skill-gap", { jobId, candidateId });
        return data.analysis ?? data;
      });
    });

    on(skillView, "click", () => {
      showCardOutput(
        cards.skillGap,
        savedToolOutputs.get(cards.skillGap) ||
          "Run a skill gap analysis for an applicant first. The result will appear here.",
      );
    });

    /* ---------- bias check ---------- */
    const [biasCheck, biasGuidelines] = cards.bias.querySelectorAll(
      ".feature-actions .btn",
    );

    on(biasCheck, "click", () => {
      const jobId = requireJob();
      if (!jobId) return;
      runCardTool(biasCheck, cards.bias, "Checking…", async () => {
        const data = await postAiRequest("bias-check", { jobId });
        return data.review ?? data;
      });
    });

    on(biasGuidelines, "click", () => {
      showCardOutput(
        cards.bias,
        "Guidelines: use job-related skills and qualifications; avoid wording that favors or excludes people based on protected or personal traits; keep requirements genuinely necessary for the role. AI feedback is advisory and is not a legal assessment.",
      );
    });

    /* ---------- time-to-hire optimizer ---------- */
    const [optimizeBtn, optimizeInsights] = cards.optimizer.querySelectorAll(
      ".feature-actions .btn",
    );

    on(optimizeBtn, "click", () => {
      runCardTool(optimizeBtn, cards.optimizer, "Analyzing…", async () => {
        const data = await postAiRequest("time-to-hire", {});
        return { summary: data.summary, insights: data.insights };
      });
    });

    on(optimizeInsights, "click", () => {
      showCardOutput(
        cards.optimizer,
        savedToolOutputs.get(cards.optimizer) ||
          "Run the optimizer first. Its hiring workflow recommendations will appear here.",
      );
    });

    /* ---------- search (input lives outside this component) ---------- */
    const aiSearch = $("aiSearch");
    on(aiSearch, "input", () => {
      const term = aiSearch.value.toLowerCase().trim();
      featureCards.forEach((card) => {
        const title = card
          .querySelector(".feature-title")
          .textContent.toLowerCase();
        const desc = card
          .querySelector(".feature-text")
          .textContent.toLowerCase();
        card.style.display =
          title.includes(term) || desc.includes(term) ? "" : "none";
      });
    });

    /* ---------- init ---------- */
    loadCompanyJobs();

    return () => {
      cancelled = true;
      cleanups.forEach((fn) => fn());
    };
  }, [navigate]);
}
