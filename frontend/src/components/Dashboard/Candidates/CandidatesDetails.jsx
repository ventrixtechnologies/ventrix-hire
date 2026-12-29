import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import CandidateMessagesDialog from "./CandidateMessagesDialog";

function CondidatesDetailes() {
  const navigate = useNavigate();
  const [messagesOpen, setMessagesOpen] = useState(false);
  const [messageCandidate, setMessageCandidate] = useState(null);

  useEffect(() => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL || "").replace(/\/+$/, "");

    const authToken = localStorage.getItem("ventrixcarrosToken");

    const params = new URLSearchParams(window.location.search);

    const applicationParam = params.get("applicationId");
    const candidateParam = params.get("id");

    const requestedApplicationId = applicationParam
      ? Number(applicationParam)
      : null;

    const requestedCandidateId = candidateParam ? Number(candidateParam) : null;

    let currentApplication = null;
    let isMounted = true;

    const controller = new AbortController();
    const { signal } = controller;

    const statusBox = document.getElementById("pageStatus");
    const candidateContent = document.getElementById("candidateContent");

    if (!statusBox || !candidateContent) return;

    statusBox.className = "candidate-page-status";

    function showMessage(message) {
      if (!isMounted) return;

      statusBox.textContent = message;
      statusBox.hidden = !message;
    }

    async function apiRequest(path, options = {}) {
      if (!API_BASE_URL) {
        throw new Error("API address is missing. Check your configuration.");
      }

      if (!authToken) {
        navigate("/login", { replace: true });
        throw new Error("Authentication required.");
      }

      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          Authorization: `Bearer ${authToken}`,
          ...options.headers,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        localStorage.removeItem("ventrixcarrosToken");
        localStorage.removeItem("ventrixcarrosUser");
        navigate("/login", { replace: true });

        throw new Error("Your session has expired. Please log in again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "The request could not be completed.");
      }

      return data;
    }

    function setDetailValue(label, value) {
      document.querySelectorAll(".detail-item").forEach((item) => {
        const itemLabel = item
          .querySelector(".detail-label")
          ?.textContent.trim()
          .toLowerCase();

        if (itemLabel === label.toLowerCase()) {
          const valueElement = item.querySelector(".detail-value");

          if (valueElement) {
            valueElement.textContent =
              value !== null && value !== undefined && value !== ""
                ? String(value)
                : "Not provided";
          }
        }
      });
    }

    function formatDate(value) {
      if (!value) return "Not available";

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        return "Not available";
      }

      return date.toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric",
      });
    }

    function makeInitials(name) {
      return String(name || "Applicant")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0] || "")
        .join("")
        .toUpperCase();
    }

    function renderApplicationStatus(application) {
      const status = String(application.status || "submitted")
        .replaceAll("_", " ")
        .replace(/\b\w/g, (letter) => letter.toUpperCase());

      document.getElementById("detailStatus").textContent = status;

      setDetailValue("Last updated", formatDate(application.updated_at));
    }

    function rejectionEmailStatusLabel(emailEvent) {
      if (!emailEvent) return "No rejection email queued.";

      if (emailEvent.status === "queued" || emailEvent.status === "sending") {
        return "Pending";
      }

      if (emailEvent.status === "sent") {
        if (
          ["failed", "bounced", "complained"].includes(
            emailEvent.deliveryStatus,
          )
        ) {
          return `Failed — delivery ${emailEvent.deliveryStatus}.`;
        }

        return emailEvent.deliveryStatus === "delivered"
          ? "Sent — delivery confirmed."
          : "Sent — accepted by the email provider; delivery confirmation is pending.";
      }

      if (emailEvent.status === "failed") return "Failed";
      if (emailEvent.status === "blocked") return "Blocked";

      return `Email status: ${emailEvent.status}`;
    }

    function rejectionEmailEventFor(application) {
      return (
        application?.screening_details?.emailNotifications?.rejected || null
      );
    }

    function updateRejectionWorkflow(application) {
      const details = application.screening_details || {};
      const emailEvent = rejectionEmailEventFor(application);

      const isRejected = application.status === "rejected";

      const hasRejectionRecommendation =
        String(details.decision || "")
          .trim()
          .toUpperCase() === "REJECTED";

      const panel = document.getElementById("rejectionWorkflowPanel");

      const approvalStatus = document.getElementById("rejectionApprovalStatus");

      const status = document.getElementById("rejectionEmailStatus");

      const reason = document.getElementById("rejectionEmailReason");

      const approveButton = document.getElementById("approveRejectionButton");

      const draftButton = document.getElementById(
        "generateRejectionDraftButton",
      );

      const retryButton = document.getElementById("retryRejectionEmailButton");

      const refreshButton = document.getElementById(
        "refreshRejectionEmailStatusButton",
      );

      const eventStatus = emailEvent?.status;

      const retryAllowed =
        eventStatus === "failed" &&
        (emailEvent.retryable === true || emailEvent.retryable === 1) &&
        !emailEvent.providerMessageId;

      panel.hidden = !hasRejectionRecommendation && !isRejected && !emailEvent;

      approvalStatus.textContent = isRejected
        ? "Recruiter decision: Rejected."
        : `Current recruiter decision: ${String(
            application.status || "submitted",
          ).replaceAll("_", " ")}.`;

      status.textContent = rejectionEmailStatusLabel(emailEvent);

      reason.textContent = emailEvent?.reason || "";
      reason.hidden = !emailEvent?.reason;

      approveButton.hidden = isRejected || Boolean(emailEvent);

      draftButton.hidden =
        !isRejected ||
        ["queued", "sending", "sent", "failed"].includes(eventStatus);

      retryButton.hidden = !retryAllowed;
      refreshButton.hidden = !emailEvent;
    }

    function saveRejectionEmailEvent(application, emailEvent) {
      const screeningDetails =
        application.screening_details &&
        typeof application.screening_details === "object" &&
        !Array.isArray(application.screening_details)
          ? application.screening_details
          : {};

      application.screening_details = {
        ...screeningDetails,
        emailNotifications: {
          ...(screeningDetails.emailNotifications || {}),
          rejected: emailEvent,
        },
      };

      updateRejectionWorkflow(application);
    }

    async function generateRejectionEmailDraft() {
      if (!currentApplication || currentApplication.status !== "rejected") {
        showMessage(
          "A recruiter must approve the rejection before preparing an email.",
        );
        return;
      }

      const button = document.getElementById("generateRejectionDraftButton");

      const sendButton = document.getElementById("sendRejectionEmailButton");

      const dialogMessage = document.getElementById(
        "rejectionEmailDialogMessage",
      );

      button.disabled = true;

      showMessage("Generating a personalized rejection email preview…");

      try {
        const data = await apiRequest(
          `/applications/${encodeURIComponent(
            currentApplication.id,
          )}/rejection-email/draft`,
          { method: "POST" },
        );

        const draft = data.draft;

        if (
          !draft ||
          typeof draft.recipientEmail !== "string" ||
          typeof draft.subject !== "string" ||
          typeof draft.body !== "string"
        ) {
          throw new Error(
            "The server did not return a complete rejection email draft.",
          );
        }

        document.getElementById("rejectionEmailRecipient").textContent =
          draft.recipientEmail;

        document.getElementById("rejectionEmailSubject").value = draft.subject;

        document.getElementById("rejectionEmailBody").value = draft.body;

        dialogMessage.textContent = "";
        sendButton.disabled = false;

        document.getElementById("rejectionEmailDialog").showModal();

        showMessage("");
      } catch (error) {
        showMessage(
          error.message || "Could not generate the rejection email preview.",
        );
      } finally {
        button.disabled = false;
      }
    }

    async function approveRejection() {
      if (!currentApplication || currentApplication.status === "rejected") {
        return;
      }

      const confirmed = window.confirm(
        "Approve the recruiter decision to reject this application? This will not send an email.",
      );

      if (!confirmed) return;

      const button = document.getElementById("approveRejectionButton");

      button.disabled = true;
      button.textContent = "Saving recruiter decision…";

      try {
        const data = await apiRequest(
          `/applications/${encodeURIComponent(currentApplication.id)}/status`,
          {
            method: "PATCH",
            body: JSON.stringify({ status: "rejected" }),
          },
        );

        if (data.application?.status !== "rejected") {
          throw new Error(
            "The server did not confirm the recruiter rejection decision.",
          );
        }

        currentApplication = {
          ...currentApplication,
          ...data.application,
        };

        renderApplicationStatus(currentApplication);
        updateRejectionWorkflow(currentApplication);

        showMessage(
          "Recruiter rejection recorded. Preparing the editable email preview.",
        );

        await generateRejectionEmailDraft();
      } catch (error) {
        showMessage(
          error.message || "Could not record the recruiter rejection.",
        );
      } finally {
        button.disabled = false;
        button.textContent = "Approve rejection and prepare email";

        button.hidden =
          currentApplication?.status === "rejected" ||
          Boolean(rejectionEmailEventFor(currentApplication));
      }
    }

    async function sendRejectionEmail(event) {
      event.preventDefault();

      if (!currentApplication || currentApplication.status !== "rejected") {
        showMessage(
          "A recruiter-approved rejection is required before sending.",
        );
        return;
      }

      const form = document.getElementById("rejectionEmailForm");

      if (!form.reportValidity()) return;

      const recipient = document.getElementById(
        "rejectionEmailRecipient",
      ).textContent;

      const subject = document
        .getElementById("rejectionEmailSubject")
        .value.trim();

      const body = document.getElementById("rejectionEmailBody").value.trim();

      if (
        !window.confirm(
          `Send this rejection email to ${recipient}?\n\nSubject: ${subject}\n\n${body}`,
        )
      ) {
        return;
      }

      const sendButton = document.getElementById("sendRejectionEmailButton");

      const dialogMessage = document.getElementById(
        "rejectionEmailDialogMessage",
      );

      sendButton.disabled = true;

      dialogMessage.textContent = "Queueing the recruiter-approved email…";

      try {
        const data = await apiRequest(
          `/applications/${encodeURIComponent(
            currentApplication.id,
          )}/rejection-email/send`,
          {
            method: "POST",
            body: JSON.stringify({ subject, body }),
          },
        );

        if (!data.emailEvent || typeof data.emailEvent.status !== "string") {
          throw new Error(
            "The server did not return an email delivery status.",
          );
        }

        saveRejectionEmailEvent(currentApplication, data.emailEvent);

        document.getElementById("rejectionEmailDialog").close();

        dialogMessage.textContent = "";

        showMessage(
          `Rejection email status: ${rejectionEmailStatusLabel(
            data.emailEvent,
          )}`,
        );
      } catch (error) {
        dialogMessage.textContent =
          error.message || "Could not queue the rejection email.";
      } finally {
        sendButton.disabled = false;
      }
    }

    async function refreshRejectionEmailStatus() {
      if (!currentApplication) return;

      const button = document.getElementById(
        "refreshRejectionEmailStatusButton",
      );

      button.disabled = true;

      try {
        const data = await apiRequest("/applications");

        const applications = Array.isArray(data.applications)
          ? data.applications
          : [];

        const latestApplication = applications.find(
          (application) =>
            Number(application.id) === Number(currentApplication.id),
        );

        if (!latestApplication) {
          throw new Error(
            "The application is no longer available to your company.",
          );
        }

        currentApplication = latestApplication;

        updateRejectionWorkflow(currentApplication);

        showMessage(
          `Rejection email status: ${rejectionEmailStatusLabel(
            rejectionEmailEventFor(currentApplication),
          )}`,
        );
      } catch (error) {
        showMessage(
          error.message || "Could not refresh the rejection email status.",
        );
      } finally {
        button.disabled = false;
      }
    }

    async function retryRejectionEmail() {
      const emailEvent = rejectionEmailEventFor(currentApplication);

      if (
        !emailEvent?.id ||
        emailEvent.status !== "failed" ||
        !emailEvent.retryable ||
        emailEvent.providerMessageId
      ) {
        showMessage("This rejection email is not eligible for retry.");
        return;
      }

      if (
        !window.confirm(
          "Queue a retry for this failed email? The existing email event and provider idempotency key will be reused.",
        )
      ) {
        return;
      }

      const button = document.getElementById("retryRejectionEmailButton");

      button.disabled = true;

      try {
        const data = await apiRequest(
          `/applications/email-events/${encodeURIComponent(
            emailEvent.id,
          )}/retry`,
          { method: "POST" },
        );

        if (!data.emailEvent || typeof data.emailEvent.status !== "string") {
          throw new Error(
            "The server did not return an email delivery status.",
          );
        }

        saveRejectionEmailEvent(currentApplication, data.emailEvent);

        showMessage(
          `Rejection email status: ${rejectionEmailStatusLabel(
            data.emailEvent,
          )}`,
        );
      } catch (error) {
        showMessage(
          error.message || "Could not queue the rejection email retry.",
        );
      } finally {
        button.disabled = false;
      }
    }

    function renderSkills(skills) {
      const list = document.getElementById("skillsList");

      list.replaceChildren();

      const safeSkills = Array.isArray(skills)
        ? skills.filter((skill) => typeof skill === "string" && skill.trim())
        : [];

      if (!safeSkills.length) {
        list.textContent = "No skills listed.";
        return;
      }

      safeSkills.forEach((skill) => {
        const tag = document.createElement("span");

        tag.className = "tag";
        tag.textContent = skill;

        list.appendChild(tag);
      });
    }

    function formatList(value, separator = ", ") {
      return Array.isArray(value)
        ? value
            .filter((item) => typeof item === "string" && item.trim())
            .join(separator) || "None listed"
        : "None listed";
    }

    function renderApplication(application) {
      const candidate = application.candidate || {};
      const job = application.job || {};

      const name = candidate.name || "Applicant";
      const experience = candidate.experience || "Not provided";
      const location = candidate.location || "Not provided";

      const score = Number(application.ai_score);

      const hasScore =
        application.ai_score !== null &&
        application.ai_score !== undefined &&
        application.ai_score !== "" &&
        Number.isFinite(score);

      currentApplication = application;
      setMessageCandidate({
        id: candidate.id,
        name,
        email: candidate.email || "",
        job: { title: job.title || "" },
      });

      document.title = `${name} — Candidate Details`;

      document.getElementById("largeAvatar").textContent = makeInitials(name);

      document.getElementById("profileName").textContent = name;

      document.getElementById("profileRole").textContent =
        `${candidate.current_role || job.title || "Applicant"} · ${experience} · ${location}`;

      document.getElementById("profileEmail").textContent =
        candidate.email || "No email provided";

      document.getElementById("detailRole").textContent =
        job.title || "Not available";

      document.getElementById("detailExperience").textContent = experience;

      document.getElementById("detailLocation").textContent = location;

      document.getElementById("scoreNumber").textContent = hasScore
        ? `${score}%`
        : "—";

      const scoreCircle = document.querySelector(".score-circle");

      const safeScore = Math.max(0, Math.min(score, 100));

      scoreCircle.style.background = hasScore
        ? `radial-gradient(circle at center, white 57%, transparent 58%), conic-gradient(var(--electric-blue) ${safeScore}%, var(--light-blue) 0)`
        : "radial-gradient(circle at center, white 57%, transparent 58%), conic-gradient(var(--light-blue) 100%, var(--light-blue) 0)";

      const screeningDetails = application.screening_details || {};

      document.getElementById("aiAnalysisStatus").textContent =
        screeningDetails.decision
          ? "AI recommendation recorded"
          : hasScore
            ? "AI score available"
            : "Not screened";

      document.querySelector(".score-copy strong").textContent = hasScore
        ? "AI screening score"
        : "No AI score available";

      document.querySelector(".score-copy > span").textContent = hasScore
        ? screeningDetails.decision
          ? `AI recommendation: ${screeningDetails.decision}. This is advisory; the recruiter makes the final decision.`
          : "This score is advisory. No AI recommendation or final decision is recorded."
        : "No score has been saved for this application.";

      const scorePoints = document.querySelector(".score-points");

      scorePoints.replaceChildren();

      const screeningResultPanel = document.getElementById(
        "screeningResultPanel",
      );

      if (screeningDetails.decision || hasScore) {
        screeningResultPanel.hidden = false;

        document.getElementById("aiDecisionBadge").textContent =
          screeningDetails.decision || "No recommendation recorded";

        document.getElementById("aiEvidenceCompleteness").textContent =
          typeof screeningDetails.evidenceComplete === "boolean"
            ? screeningDetails.evidenceComplete
              ? "Complete"
              : "Incomplete"
            : "Not available";

        document.getElementById("aiDecisionReason").textContent =
          screeningDetails.decisionReason || "Not available";

        document.getElementById("aiExperienceMatch").textContent =
          screeningDetails.experienceMatch || "Not available";

        document.getElementById("aiScreeningSummary").textContent =
          screeningDetails.summary ||
          screeningDetails.feedback ||
          "Not available";

        document.getElementById("aiMatchedSkills").textContent = formatList(
          screeningDetails.matchedSkills,
        );

        document.getElementById("aiMissingSkills").textContent = formatList(
          screeningDetails.missingSkills,
        );

        document.getElementById("aiMatchedQualifications").textContent =
          formatList(screeningDetails.matchedQualifications);

        document.getElementById("aiMissingQualifications").textContent =
          formatList(screeningDetails.missingQualifications);

        document.getElementById("aiStrengths").textContent = formatList(
          screeningDetails.strengths,
          "; ",
        );

        document.getElementById("aiWeaknesses").textContent = formatList(
          screeningDetails.weaknesses,
          "; ",
        );

        document.getElementById("aiEmailStatus").textContent =
          screeningDetails.decision === "SELECTED"
            ? `${screeningDetails.emailStatus || "not sent"}${
                screeningDetails.emailError
                  ? ` — ${screeningDetails.emailError}`
                  : ""
              }`
            : "No email sent";
      } else {
        screeningResultPanel.hidden = true;
      }

      if (
        screeningDetails.feedback ||
        screeningDetails.summary ||
        screeningDetails.matchedSkills?.length ||
        screeningDetails.missingSkills?.length
      ) {
        const points = [
          screeningDetails.experienceMatch,
          screeningDetails.summary || screeningDetails.feedback,
          ...(screeningDetails.recommendations || []),
        ].filter(Boolean);

        points.forEach((pointText) => {
          const point = document.createElement("div");

          point.className = "score-point";
          point.textContent = pointText;

          scorePoints.appendChild(point);
        });
      }

      const shortlistButton = document.getElementById("shortlistButton");

      const isShortlisted = application.status === "shortlisted";

      shortlistButton.disabled = isShortlisted;

      shortlistButton.textContent = isShortlisted
        ? "Shortlisted"
        : "Shortlist";

      setDetailValue(
        "Application date",
        formatDate(application.created_at || application.createdAt),
      );

      setDetailValue("Expected salary", candidate.expected_salary);

      setDetailValue("Availability", "Not provided");
      setDetailValue("Owner", "Not available");
      setDetailValue("Source", "Company application");

      renderApplicationStatus(application);
      // Fall back to what was read from the resume when the profile is blank.
      const resumeData = screeningDetails.resumeProcessing?.extractedData || {};
      const profileSkills = Array.isArray(candidate.skills) ? candidate.skills : [];
      renderSkills(profileSkills.length ? profileSkills : resumeData.skills);

      const timeline = document.querySelector(".timeline");
      const resumeExperience = Array.isArray(resumeData.experience)
        ? resumeData.experience.filter(Boolean).join("\n")
        : "";

      timeline.style.whiteSpace = "pre-line";
      timeline.textContent =
        candidate.experience ||
        resumeExperience ||
        "Not in the candidate profile yet. Download the resume to see their work history.";

      const recommendation = document.querySelector(".recommendation");

      recommendation.querySelector("strong").textContent =
        screeningDetails.decision
          ? `AI recommendation: ${screeningDetails.decision}`
          : hasScore
            ? "AI screening score available"
            : "No AI recommendation";

      recommendation.querySelector("span").textContent =
        screeningDetails.decisionReason ||
        screeningDetails.summary ||
        screeningDetails.feedback ||
        "Review the candidate’s job-related qualifications. The recruiter makes the final decision.";

      const resumeUrl = candidate.resume_url;
      const resumeFile = application.resume_file || null;
      const resumeButton = document.getElementById("resumeButton");

      // A resume uploaded with the application is stored by Hire and downloaded here.
      if (resumeFile) {
        const sizeKb = Math.max(1, Math.round(Number(resumeFile.sizeBytes || 0) / 1024));
        document.getElementById("resumeName").textContent =
          `${resumeFile.fileName} (${sizeKb} KB)`;
        document.getElementById("resumeUploadedAt").textContent =
          "Uploaded " + formatDate(resumeFile.uploadedAt);
      } else {
        document.getElementById("resumeName").textContent = resumeUrl
          ? "Resume linked in candidate profile"
          : "No resume attached to this application";
        document.getElementById("resumeUploadedAt").textContent =
          "Upload date not available";
      }

      resumeButton.disabled = !(resumeFile || resumeUrl);
      resumeButton.textContent = resumeFile
        ? "⬇ Download resume"
        : resumeUrl
          ? "View resume"
          : "Resume unavailable";

      resumeButton.onclick = async () => {
        if (!resumeFile) {
          if (!resumeUrl) return;
          try {
            const parsedUrl = new URL(resumeUrl, window.location.origin);
            if (!["http:", "https:"].includes(parsedUrl.protocol)) {
              showMessage("The resume URL is invalid.");
              return;
            }
            window.open(parsedUrl.href, "_blank", "noopener,noreferrer");
          } catch {
            showMessage("The resume URL is invalid.");
          }
          return;
        }

        resumeButton.disabled = true;
        try {
          const response = await fetch(
            `${API_BASE_URL}/applications/${encodeURIComponent(application.id)}/resume`,
            { headers: { Authorization: "Bearer " + authToken } },
          );
          if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.message || "Could not download the resume.");
          }
          const blob = await response.blob();
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = resumeFile.fileName || "resume";
          document.body.appendChild(link);
          link.click();
          link.remove();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (error) {
          showMessage(error.message || "Could not download the resume.");
        } finally {
          resumeButton.disabled = false;
        }
      };

      document.getElementById("noteInput").value = application.notes || "";

      updateRejectionWorkflow(application);
    }

    async function loadApplication() {
      if (!authToken) {
        navigate("/login", { replace: true });
        return;
      }

      if (!requestedApplicationId && !requestedCandidateId) {
        showMessage("Open this page from an application or candidate link.");
        return;
      }

      if (
        requestedApplicationId !== null &&
        (!Number.isSafeInteger(requestedApplicationId) ||
          requestedApplicationId <= 0)
      ) {
        showMessage("Invalid application ID.");
        return;
      }

      if (
        requestedCandidateId !== null &&
        (!Number.isSafeInteger(requestedCandidateId) ||
          requestedCandidateId <= 0)
      ) {
        showMessage("Invalid candidate ID.");
        return;
      }

      showMessage("Loading candidate details…");

      try {
        const data = await apiRequest("/applications");

        if (!isMounted) return;

        const applications = Array.isArray(data.applications)
          ? data.applications
          : [];

        currentApplication = applications.find((application) =>
          requestedApplicationId !== null
            ? Number(application.id) === requestedApplicationId
            : Number(application.candidate?.id) === requestedCandidateId,
        );

        if (!currentApplication) {
          showMessage(
            "No application for this candidate was found in your company account.",
          );
          return;
        }

        renderApplication(currentApplication);

        candidateContent.hidden = false;
        showMessage("");
      } catch (error) {
        showMessage(error.message || "Could not load candidate details.");
      }
    }

    // Shows the result under the Skills panel, where the recruiter clicked.
    function renderSkillGap(content) {
      const box = document.getElementById("skillGapResult");
      if (!box) return;
      box.replaceChildren();
      box.hidden = false;

      if (typeof content === "string") {
        const note = document.createElement("p");
        note.className = "skill-gap-note";
        note.textContent = content;
        box.appendChild(note);
        return;
      }

      const addText = (text) => {
        if (!text) return;
        const paragraph = document.createElement("p");
        paragraph.className = "skill-gap-summary";
        paragraph.textContent = text;
        box.appendChild(paragraph);
      };
      const addList = (title, items, tagClass) => {
        const list = Array.isArray(items)
          ? items.filter((item) => typeof item === "string" && item.trim())
          : [];
        if (!list.length) return;
        const heading = document.createElement("h3");
        heading.className = "skill-gap-heading";
        heading.textContent = title;
        box.appendChild(heading);
        if (tagClass) {
          const tags = document.createElement("div");
          tags.className = "tag-list";
          list.forEach((item) => {
            const tag = document.createElement("span");
            tag.className = `tag ${tagClass}`;
            tag.textContent = item;
            tags.appendChild(tag);
          });
          box.appendChild(tags);
        } else {
          const ul = document.createElement("ul");
          ul.className = "skill-gap-list";
          list.forEach((item) => {
            const li = document.createElement("li");
            li.textContent = item;
            ul.appendChild(li);
          });
          box.appendChild(ul);
        }
      };

      addText(content.summary);
      addList("Matching skills", content.matchedSkills, "skill-gap-tag--match");
      addList("Missing skills", content.missingSkills, "skill-gap-tag--missing");
      addList("Suggestions", content.recommendations);
    }

    async function analyzeSkillGap() {
      if (!currentApplication?.candidate?.id || !currentApplication?.job?.id) {
        renderSkillGap("This application is missing its candidate or job details.");
        return;
      }

      const button = document.getElementById("skillGapButton");

      button.disabled = true;
      button.textContent = "Analyzing…";
      renderSkillGap("Comparing the candidate with the job requirements…");

      try {
        const data = await apiRequest("/ai/skill-gap", {
          method: "POST",
          body: JSON.stringify({
            jobId: currentApplication.job.id,
            candidateId: currentApplication.candidate.id,
          }),
        });

        renderSkillGap(data.analysis || data);
      } catch (error) {
        renderSkillGap(error.message || "Could not analyze the skill gap.");
      } finally {
        button.disabled = false;
        button.textContent = "Analyze gaps";
      }
    }

    async function saveNote(event) {
      event.preventDefault();

      if (!currentApplication) {
        showMessage("Load an application before saving a note.");
        return;
      }

      const allowedStatuses = [
        "submitted",
        "reviewing",
        "shortlisted",
        "rejected",
        "hired",
      ];

      if (!allowedStatuses.includes(currentApplication.status)) {
        showMessage("A note cannot be saved for this application status.");
        return;
      }

      const note = document.getElementById("noteInput").value.trim();

      const saveButton = document.querySelector(
        "#noteForm button[type='submit']",
      );

      saveButton.disabled = true;

      try {
        await apiRequest(
          `/applications/${encodeURIComponent(currentApplication.id)}/status`,
          {
            method: "PATCH",
            body: JSON.stringify({
              status: currentApplication.status,
              notes: note,
            }),
          },
        );

        currentApplication.notes = note;

        showMessage("Recruiter note saved.");
      } catch (error) {
        showMessage(error.message || "Could not save the recruiter note.");
      } finally {
        saveButton.disabled = false;
      }
    }

    async function shortlistCandidate() {
      const button = document.getElementById("shortlistButton");

      if (!currentApplication?.job?.id || !currentApplication?.candidate?.id) {
        showMessage(
          "This application is missing its job or candidate details.",
        );
        return;
      }

      if (currentApplication.status === "shortlisted") {
        return;
      }

      if (
        !window.confirm(
          "Shortlist this candidate? Any notification will follow the configured approval and consent workflow.",
        )
      ) {
        return;
      }

      button.disabled = true;
      button.textContent = "Adding…";

      try {
        const data = await apiRequest(
          `/shortlists/jobs/${encodeURIComponent(currentApplication.job.id)}`,
          {
            method: "POST",
            body: JSON.stringify({
              candidateId: currentApplication.candidate.id,
            }),
          },
        );

        currentApplication.status = "shortlisted";

        document.getElementById("detailStatus").textContent = "Shortlisted";

        button.textContent = "Shortlisted";

        updateRejectionWorkflow(currentApplication);

        showMessage(data.message || "Candidate shortlisted successfully.");
      } catch (error) {
        button.textContent = "Shortlist";

        showMessage(
          error.message || "Could not add this candidate to the shortlist.",
        );

        button.disabled = false;
      }
    }

    function openInterviews() {
      navigate("/interviews");
    }

    // Event listeners
    document
      .getElementById("skillGapButton")
      .addEventListener("click", analyzeSkillGap, { signal });

    document
      .getElementById("noteForm")
      .addEventListener("submit", saveNote, { signal });

    document
      .getElementById("interviewButton")
      .addEventListener("click", openInterviews, { signal });

    document
      .getElementById("recommendationButton")
      .addEventListener("click", openInterviews, { signal });

    document
      .getElementById("shortlistButton")
      .addEventListener("click", shortlistCandidate, { signal });

    document
      .getElementById("approveRejectionButton")
      .addEventListener("click", approveRejection, { signal });

    document
      .getElementById("generateRejectionDraftButton")
      .addEventListener("click", generateRejectionEmailDraft, { signal });

    document
      .getElementById("retryRejectionEmailButton")
      .addEventListener("click", retryRejectionEmail, { signal });

    document
      .getElementById("refreshRejectionEmailStatusButton")
      .addEventListener("click", refreshRejectionEmailStatus, { signal });

    document
      .getElementById("rejectionEmailForm")
      .addEventListener("submit", sendRejectionEmail, { signal });

    document.getElementById("cancelRejectionEmailButton").addEventListener(
      "click",
      () => {
        document.getElementById("rejectionEmailDialog").close();
      },
      { signal },
    );

    // Initial data loading
    loadApplication();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [navigate]);

  return (
    <>
      <main className="page-wrap">
        <div className="container">
          <p
            id="pageStatus"
            className="candidate-page-status"
            role="status"
            aria-live="polite"
          >
            Loading candidate details…
          </p>

          <div id="candidateContent" hidden>
            <section className="profile-header reveal-up">
              <div className="profile-summary">
                <div className="large-avatar" id="largeAvatar">
                  …
                </div>

                <div>
                  <h1 className="profile-name" id="profileName">
                    Loading candidate…
                  </h1>

                  <p className="profile-meta" id="profileRole">
                    Loading application details…
                  </p>

                  <p className="profile-meta" id="profileEmail">
                    Loading contact details…
                  </p>
                </div>
              </div>

              <div className="profile-actions">
                <button
                  type="button"
                  className="btn btn-outline"
                  id="messageButton"
                  onClick={() => setMessagesOpen(true)}
                  disabled={!messageCandidate?.id}
                >
                  Message
                </button>

                <button
                  type="button"
                  className="btn btn-outline"
                  id="interviewButton"
                >
                  Schedule interview
                </button>

                <button
                  type="button"
                  className="btn btn-primary"
                  id="shortlistButton"
                >
                  Shortlist
                </button>
              </div>
            </section>

            <div className="content-grid">
              <div>
                <section className="panel reveal-up delay-1">
                  <div className="panel-head">
                    <div>
                      <h2 className="panel-title">AI candidate analysis</h2>
                      <p className="panel-sub">
                        Generated from profile and job requirements
                      </p>
                    </div>

                    <span className="tag" id="aiAnalysisStatus">
                      Loading screening data…
                    </span>
                  </div>

                  <div className="score-box">
                    <div className="score-circle">
                      <div className="score-number" id="scoreNumber">
                        —
                      </div>
                    </div>

                    <div className="score-copy">
                      <strong>Loading screening information…</strong>

                      <span>
                        Candidate-specific screening results will appear after
                        the authenticated application loads.
                      </span>

                      <div className="score-points" />
                    </div>
                  </div>
                </section>

                <section
                  className="panel reveal-up"
                  id="screeningResultPanel"
                  hidden
                >
                  <div className="panel-head">
                    <div>
                      <h2 className="panel-title">
                        AI screening recommendation
                      </h2>
                      <p className="panel-sub">
                        Evidence-based assessment for this application and job
                      </p>
                    </div>

                    <span className="tag" id="aiDecisionBadge">
                      REVIEW REQUIRED
                    </span>
                  </div>

                  <p>
                    <strong>Evidence completeness:</strong>{" "}
                    <span id="aiEvidenceCompleteness">Not available</span>
                  </p>

                  <p>
                    <strong>Reason:</strong>{" "}
                    <span id="aiDecisionReason">Not available</span>
                  </p>

                  <p>
                    <strong>Experience match:</strong>{" "}
                    <span id="aiExperienceMatch">Not available</span>
                  </p>

                  <p>
                    <strong>Screening summary:</strong>{" "}
                    <span id="aiScreeningSummary">Not available</span>
                  </p>

                  <p>
                    <strong>Matched skills:</strong>{" "}
                    <span id="aiMatchedSkills">None listed</span>
                  </p>

                  <p>
                    <strong>Missing skills:</strong>{" "}
                    <span id="aiMissingSkills">None listed</span>
                  </p>

                  <p>
                    <strong>Matched qualifications:</strong>{" "}
                    <span id="aiMatchedQualifications">None listed</span>
                  </p>

                  <p>
                    <strong>Missing qualifications:</strong>{" "}
                    <span id="aiMissingQualifications">None listed</span>
                  </p>

                  <p>
                    <strong>Strengths:</strong>{" "}
                    <span id="aiStrengths">None listed</span>
                  </p>

                  <p>
                    <strong>Weaknesses:</strong>{" "}
                    <span id="aiWeaknesses">None listed</span>
                  </p>

                  <p>
                    <strong>Shortlist email:</strong>{" "}
                    <span id="aiEmailStatus">Not applicable</span>
                  </p>
                </section>

                <section
                  className="panel reveal-up delay-2"
                  id="rejectionWorkflowPanel"
                  hidden
                >
                  <div className="panel-head">
                    <div>
                      <h2 className="panel-title">
                        Recruiter rejection review
                      </h2>
                      <p className="panel-sub">
                        AI recommendations are advisory; rejection and email
                        sending require your approval.
                      </p>
                    </div>
                  </div>

                  <p
                    id="rejectionApprovalStatus"
                    className="rejection-workflow-status"
                  />

                  <p
                    id="rejectionEmailStatus"
                    className="rejection-workflow-status"
                    role="status"
                    aria-live="polite"
                  >
                    No rejection email queued.
                  </p>

                  <p
                    id="rejectionEmailReason"
                    className="rejection-workflow-status"
                    hidden
                  />

                  <div className="rejection-workflow-actions">
                    <button
                      type="button"
                      className="btn btn-danger"
                      id="approveRejectionButton"
                      hidden
                    >
                      Approve rejection and prepare email
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline"
                      id="generateRejectionDraftButton"
                      hidden
                    >
                      Generate editable email preview
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline"
                      id="retryRejectionEmailButton"
                      hidden
                    >
                      Retry failed delivery
                    </button>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      id="refreshRejectionEmailStatusButton"
                      hidden
                    >
                      Refresh email status
                    </button>
                  </div>
                </section>

                <section className="panel reveal-up delay-2">
                  <div className="panel-head">
                    <div>
                      <h2 className="panel-title">Candidate information</h2>
                      <p className="panel-sub">Professional profile details</p>
                    </div>
                  </div>

                  <div className="detail-grid">
                    <div className="detail-item">
                      <div className="detail-label">Applied for</div>
                      <div className="detail-value" id="detailRole">
                        Loading…
                      </div>
                    </div>

                    <div className="detail-item">
                      <div className="detail-label">Application date</div>
                      <div className="detail-value">Loading…</div>
                    </div>

                    <div className="detail-item">
                      <div className="detail-label">Experience</div>
                      <div className="detail-value" id="detailExperience">
                        Loading…
                      </div>
                    </div>

                    <div className="detail-item">
                      <div className="detail-label">Location</div>
                      <div className="detail-value" id="detailLocation">
                        Loading…
                      </div>
                    </div>

                    <div className="detail-item">
                      <div className="detail-label">Expected salary</div>
                      <div className="detail-value">Loading…</div>
                    </div>

                    <div className="detail-item">
                      <div className="detail-label">Availability</div>
                      <div className="detail-value">Loading…</div>
                    </div>
                  </div>
                </section>

                <section className="panel reveal-up delay-3">
                  <div className="panel-head">
                    <div>
                      <h2 className="panel-title">Skills</h2>
                      <p className="panel-sub">
                        Skills extracted from the candidate profile
                      </p>
                    </div>

                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      id="skillGapButton"
                    >
                      Analyze gaps
                    </button>
                  </div>

                  <div className="tag-list" id="skillsList">
                    Loading skills…
                  </div>

                  <div
                    className="skill-gap-result"
                    id="skillGapResult"
                    role="status"
                    aria-live="polite"
                    hidden
                  />
                </section>

                <section className="panel reveal-up delay-3">
                  <div className="panel-head">
                    <div>
                      <h2 className="panel-title">Experience</h2>
                      <p className="panel-sub">Previous employment history</p>
                    </div>
                  </div>

                  <div className="timeline">Loading experience…</div>
                </section>
              </div>

              <aside>
                <section className="panel reveal-up delay-1">
                  <div className="panel-head">
                    <div>
                      <h2 className="panel-title">Application status</h2>
                      <p className="panel-sub">Current hiring stage</p>
                    </div>
                  </div>

                  <div className="detail-grid">
                    <div className="detail-item">
                      <div className="detail-label">Status</div>
                      <div className="detail-value" id="detailStatus">
                        Loading…
                      </div>
                    </div>

                    <div className="detail-item">
                      <div className="detail-label">Owner</div>
                      <div className="detail-value">Loading…</div>
                    </div>

                    <div className="detail-item">
                      <div className="detail-label">Last updated</div>
                      <div className="detail-value">Loading…</div>
                    </div>

                    <div className="detail-item">
                      <div className="detail-label">Source</div>
                      <div className="detail-value">Loading…</div>
                    </div>
                  </div>
                </section>

                <section className="panel reveal-up delay-2">
                  <div className="panel-head">
                    <div>
                      <h2 className="panel-title">AI recommendation</h2>
                      <p className="panel-sub">Suggested next action</p>
                    </div>
                  </div>

                  <div className="recommendation">
                    <div className="recommendation-icon"><Sparkles size={18} strokeWidth={2} aria-hidden="true" /></div>

                    <div>
                      <strong id="recommendationTitle">
                        Loading AI recommendation…
                      </strong>

                      <span id="recommendationText">
                        Recruiter review and the final hiring decision remain
                        with the recruiter.
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-primary"
                    id="recommendationButton"
                    style={{ width: "100%", marginTop: "14px" }}
                  >
                    Schedule interview
                  </button>
                </section>

                <section className="panel reveal-up delay-3 resume-panel">
                  <div className="panel-head">
                    <div>
                      <h2 className="panel-title">Resume</h2>
                      <p className="panel-sub">Candidate document</p>
                    </div>
                  </div>

                  <div className="detail-item">
                    <div className="detail-value" id="resumeName">
                      Loading resume information…
                    </div>

                    <div
                      className="detail-label"
                      id="resumeUploadedAt"
                      style={{ marginTop: "4px" }}
                    >
                      Loading…
                    </div>
                  </div>

                  <button
                    type="button"
                    className="btn btn-outline"
                    id="resumeButton"
                    style={{ width: "100%", marginTop: "12px" }}
                  >
                    View resume
                  </button>
                </section>

                <section className="panel reveal-up delay-3">
                  <div className="panel-head">
                    <div>
                      <h2 className="panel-title">Recruiter notes</h2>
                      <p className="panel-sub">Private internal notes</p>
                    </div>
                  </div>

                  <form className="note-form" id="noteForm">
                    <textarea
                      className="note-textarea"
                      id="noteInput"
                      placeholder="Write a note about this candidate..."
                    />

                    <button className="btn btn-primary" type="submit">
                      Save note
                    </button>
                  </form>
                </section>
              </aside>
            </div>
          </div>
        </div>
      </main>

      <dialog
        id="rejectionEmailDialog"
        className="rejection-email-dialog"
        aria-labelledby="rejectionEmailTitle"
      >
        <form id="rejectionEmailForm">
          <h2 id="rejectionEmailTitle">Review rejection email</h2>

          <p className="panel-sub">
            Review and edit this draft. Nothing is sent until you explicitly
            confirm.
          </p>

          <div className="rejection-email-recipient-label">
            Recipient
            <div
              id="rejectionEmailRecipient"
              className="rejection-email-recipient"
            />
          </div>

          <label htmlFor="rejectionEmailSubject">
            Subject
            <input
              id="rejectionEmailSubject"
              type="text"
              maxLength={200}
              required
            />
          </label>

          <label htmlFor="rejectionEmailBody">
            Message
            <textarea id="rejectionEmailBody" maxLength={12000} required />
          </label>

          <p
            id="rejectionEmailDialogMessage"
            className="rejection-email-dialog-message"
            role="status"
            aria-live="polite"
          />

          <div className="rejection-email-actions">
            <button
              type="button"
              className="btn btn-outline"
              id="cancelRejectionEmailButton"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              id="sendRejectionEmailButton"
              disabled
            >
              Send rejection email
            </button>
          </div>
        </form>
      </dialog>

      {messagesOpen && messageCandidate && (
        <CandidateMessagesDialog
          candidate={messageCandidate}
          onClose={() => setMessagesOpen(false)}
        />
      )}
    </>
  );
}

export default CondidatesDetailes;
