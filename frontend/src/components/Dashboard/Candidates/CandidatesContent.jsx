import { useEffect } from "react";
import { Link } from "react-router-dom";

function CandidatesContent() {
  useEffect(() => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL || "").replace(/\/+$/, "");

    const token = localStorage.getItem("ventrixcarrosToken");

    const candidateGrid = document.getElementById("candidateGrid");
    const emptyState = document.getElementById("emptyState");
    const searchInput = document.getElementById("candidateSearch");
    const roleFilter = document.getElementById("roleFilter");
    const statusFilter = document.getElementById("statusFilter");
    const scoreFilter = document.getElementById("scoreFilter");
    const sortSelect = document.getElementById("candidateSort");
    const resetFilters = document.getElementById("resetFilters");
    const exportButton = document.getElementById("exportButton");

    const statusTabButtons = Array.from(
      document.querySelectorAll("[data-status-tab]"),
    );

    const rejectionEmailDialog = document.getElementById(
      "rejectionEmailDialog",
    );
    const rejectionEmailForm = document.getElementById("rejectionEmailForm");
    const rejectionEmailMessage = document.getElementById(
      "rejectionEmailMessage",
    );
    const rejectionEmailSubmit = document.getElementById("sendRejectionEmail");

    const aiRecommendationsSection = document.getElementById(
      "aiRecommendationsSection",
    );
    const aiRecommendationsStatus = document.getElementById(
      "aiRecommendationsStatus",
    );
    const aiScreenedCount = document.getElementById("aiScreenedCount");
    const aiSelectedCount = document.getElementById("aiSelectedCount");
    const aiRejectedCount = document.getElementById("aiRejectedCount");
    const aiReviewRequiredCount = document.getElementById(
      "aiReviewRequiredCount",
    );

    // Make sure the required elements exist before running the script.
    if (
      !candidateGrid ||
      !emptyState ||
      !searchInput ||
      !roleFilter ||
      !statusFilter ||
      !scoreFilter ||
      !resetFilters ||
      !rejectionEmailDialog ||
      !rejectionEmailForm
    ) {
      console.error("Candidates page elements are missing.");
      return;
    }

    const requestedFilters = new URLSearchParams(window.location.search);

    const requestedJobId = requestedFilters.get("jobId");
    const requestedStatusTab = requestedFilters.get("status");

    let candidates = [];
    let shortlistKeys = new Set();

    let activeStatusTab = statusTabButtons.some(
      (button) => button.dataset.statusTab === requestedStatusTab,
    )
      ? requestedStatusTab
      : "all";

    let currentRejectionApplication = null;
    let isActive = true;

    if (requestedJobId && aiRecommendationsSection) {
      aiRecommendationsSection.hidden = false;
    }

    function logOut() {
      localStorage.removeItem("ventrixcarrosToken");
      localStorage.removeItem("ventrixcarrosUser");
      window.location.href = "/login";
    }

    function escapeHTML(value) {
      const map = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      };

      return String(value ?? "").replace(
        /[&<>"']/g,
        (character) => map[character],
      );
    }

    function statusInfo(status) {
      const values = {
        submitted: ["New", "badge-new"],
        reviewing: ["Reviewing", "badge-screened"],
        shortlisted: ["Shortlisted", "badge-shortlisted"],
        rejected: ["Rejected", "badge-rejected"],
        hired: ["Hired", "badge-hired"],
        withdrawn: ["Withdrawn", "badge-withdrawn"],
      };

      return values[status] || [status || "New", "badge-new"];
    }

    function scoreInfo(value) {
      if (value === null || value === undefined || value === "") {
        return {
          value: null,
          label: "Not scored",
          filter: "none",
          className: "score-unknown",
        };
      }

      const score = Number(value);

      if (!Number.isFinite(score)) {
        return {
          value: null,
          label: "Not scored",
          filter: "none",
          className: "score-unknown",
        };
      }

      if (score >= 85) {
        return {
          value: score,
          label: `${score}%`,
          filter: "high",
          className: "score-high",
        };
      }

      if (score >= 70) {
        return {
          value: score,
          label: `${score}%`,
          filter: "medium",
          className: "score-medium",
        };
      }

      return {
        value: score,
        label: `${score}%`,
        filter: "low",
        className: "score-low",
      };
    }

    function emailEventForApplication(application) {
      const emailType = {
        rejected: "rejected",
        shortlisted: "shortlisted",
        hired: "selected",
      }[application.status];

      return emailType
        ? application.screening_details?.emailNotifications?.[emailType] || null
        : null;
    }

    function emailStatusLabel(event) {
      if (!event) return "Not Sent";

      if (event.deliveryStatus === "delivered") {
        return "Delivered";
      }

      if (["failed", "bounced", "complained"].includes(event.deliveryStatus)) {
        return "Failed";
      }

      if (event.status === "sent") return "Sent";

      if (event.status === "queued" || event.status === "sending") {
        return "Queued";
      }

      if (event.status === "failed") return "Failed";

      return "Not Sent";
    }

    function showPageMessage(message) {
      const summary = document.getElementById("screeningSummary");

      if (!summary) return;

      summary.textContent = message;
      summary.hidden = !message;
    }

    async function readApiResponse(response) {
      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        logOut();
        throw new Error("Your session expired. Sign in again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "The request could not be completed.");
      }

      return data;
    }

    function getCandidateApplications(allApplications) {
      return allApplications.filter(
        (application) => application?.candidate?.id != null,
      );
    }

    function getAiRecommendationsForJob(applications, jobId) {
      const groups = {
        selected: [],
        rejected: [],
        reviewRequired: [],
      };

      const matchingApplications = applications.filter((application) => {
        const applicationJobId = application.job?.id ?? application.job_id;

        return String(applicationJobId ?? "") === String(jobId);
      });

      let totalScreened = 0;

      matchingApplications.forEach((application) => {
        const details = application.screening_details;

        const hasSavedScreening =
          (application.ai_score !== null &&
            application.ai_score !== undefined) ||
          Boolean(
            details &&
            (details.decision ||
              details.screenedAt ||
              details.summary ||
              details.decisionReason),
          );

        if (hasSavedScreening) {
          totalScreened += 1;
        }

        const decision = String(details?.decision || "")
          .trim()
          .toUpperCase()
          .replace(/[_-]+/g, " ");

        if (decision === "SELECTED") {
          groups.selected.push(application);
        }

        if (decision === "REJECTED") {
          groups.rejected.push(application);
        }

        if (decision === "REVIEW REQUIRED") {
          groups.reviewRequired.push(application);
        }
      });

      return {
        ...groups,
        totalScreened,
      };
    }

    function renderAiRecommendationCard(application) {
      const candidate = application.candidate || {};
      const job = application.job || {};
      const details = application.screening_details || {};

      const summary = details.summary || details.decisionReason;

      const score = scoreInfo(application.ai_score);

      const applicationId = encodeURIComponent(String(application.id ?? ""));

      const recommendation = String(details.decision || "").trim();

      return `
        <article class="ai-recommendation-card">
          <h4>${escapeHTML(candidate.name || "Name unavailable")}</h4>

          <div class="ai-recommendation-meta">
            <div>
              Email:
              <strong>${escapeHTML(candidate.email || "Not available")}</strong>
            </div>

            <div>
              Job:
              <strong>${escapeHTML(job.title || "Not available")}</strong>
            </div>

            <div>
              AI score:
              <strong>${escapeHTML(score.label)}</strong>
            </div>

            <div>
              Recommendation:
              <strong>${escapeHTML(recommendation || "Not available")}</strong>
            </div>
          </div>

          <p class="ai-recommendation-summary">
            ${escapeHTML(summary || "No screening summary available.")}
          </p>

          <a
            class="btn btn-outline btn-sm"
            href="/candidates?applicationId=${applicationId}"
          >
            View candidate
          </a>
        </article>
      `;
    }

    function renderAiRecommendations(applications, jobId) {
      if (!jobId) return;

      const groups = getAiRecommendationsForJob(applications, jobId);

      const selectedList = document.getElementById("aiSelectedList");

      const rejectedList = document.getElementById("aiRejectedList");

      const reviewRequiredList = document.getElementById(
        "aiReviewRequiredList",
      );

      const renderList = (element, items, emptyMessage) => {
        if (!element) return;

        element.innerHTML = items.length
          ? items.map(renderAiRecommendationCard).join("")
          : `<p class="ai-recommendation-empty">${emptyMessage}</p>`;
      };

      if (aiScreenedCount) {
        aiScreenedCount.textContent =
          groups.totalScreened.toLocaleString("en-IN");
      }

      if (aiSelectedCount) {
        aiSelectedCount.textContent =
          groups.selected.length.toLocaleString("en-IN");
      }

      if (aiRejectedCount) {
        aiRejectedCount.textContent =
          groups.rejected.length.toLocaleString("en-IN");
      }

      if (aiReviewRequiredCount) {
        aiReviewRequiredCount.textContent =
          groups.reviewRequired.length.toLocaleString("en-IN");
      }

      if (aiRecommendationsStatus) {
        aiRecommendationsStatus.textContent = `Saved screening recommendations for job ${jobId}.`;
      }

      renderList(
        selectedList,
        groups.selected,
        "No AI shortlisted recommendations for this job.",
      );

      renderList(
        rejectedList,
        groups.rejected,
        "No AI rejected recommendations for this job.",
      );

      renderList(
        reviewRequiredList,
        groups.reviewRequired,
        "No candidates currently require review for this job.",
      );
    }

    function showAiRecommendationsError(message) {
      if (!requestedJobId) return;

      if (aiRecommendationsSection) {
        aiRecommendationsSection.hidden = false;
      }

      if (aiRecommendationsStatus) {
        aiRecommendationsStatus.textContent = message;
      }

      if (aiScreenedCount) aiScreenedCount.textContent = "—";
      if (aiSelectedCount) aiSelectedCount.textContent = "—";
      if (aiRejectedCount) aiRejectedCount.textContent = "—";
      if (aiReviewRequiredCount) {
        aiReviewRequiredCount.textContent = "—";
      }

      ["aiSelectedList", "aiRejectedList", "aiReviewRequiredList"].forEach(
        (id) => {
          const element = document.getElementById(id);
          if (element) element.innerHTML = "";
        },
      );
    }

    function updateRoleFilter() {
      const selected = roleFilter.value;
      const jobs = new Map();

      candidates.forEach((application) => {
        if (application.job?.id != null) {
          jobs.set(
            String(application.job.id),
            application.job.title || `Job ${application.job.id}`,
          );
        }
      });

      roleFilter.innerHTML =
        '<option value="">All roles</option>' +
        [...jobs.entries()]
          .map(
            ([id, title]) =>
              `<option value="${escapeHTML(id)}">${escapeHTML(title)}</option>`,
          )
          .join("");

      if (jobs.has(selected)) {
        roleFilter.value = selected;
      }
    }

    function renderStats() {
      document.getElementById("candidateTotalCount").textContent =
        candidates.length.toLocaleString("en-IN");

      document.getElementById("shortlistedCount").textContent = candidates
        .filter((application) => application.status === "shortlisted")
        .length.toLocaleString("en-IN");

      document.getElementById("rejectedCount").textContent = candidates
        .filter((application) => application.status === "rejected")
        .length.toLocaleString("en-IN");

      document.getElementById("pendingReviewCount").textContent = candidates
        .filter((application) =>
          ["submitted", "reviewing"].includes(application.status),
        )
        .length.toLocaleString("en-IN");
    }

    function applyFilters() {
      const search = searchInput.value.trim().toLowerCase();
      const role = roleFilter.value;
      const status = statusFilter.value;
      const score = scoreFilter.value;

      const statusForTab = (applicationStatus) => {
        if (activeStatusTab === "shortlisted") {
          return applicationStatus === "shortlisted";
        }

        if (activeStatusTab === "rejected") {
          return applicationStatus === "rejected";
        }

        if (activeStatusTab === "pending") {
          return ["submitted", "reviewing"].includes(applicationStatus);
        }

        return true;
      };

      let visible = 0;

      document.querySelectorAll(".candidate-card").forEach((card) => {
        const matchesSearch = card.textContent.toLowerCase().includes(search);

        const matchesRole = !role || card.dataset.role === role;

        const matchesStatus = !status || card.dataset.status === status;

        const matchesScore = !score || card.dataset.score === score;

        const matchesTab = statusForTab(card.dataset.status);

        const show =
          matchesSearch &&
          matchesRole &&
          matchesStatus &&
          matchesScore &&
          matchesTab;

        card.style.display = show ? "" : "none";

        if (show) visible += 1;
      });

      emptyState.style.display =
        candidates.length > 0 && visible === 0 ? "block" : "none";
    }

    // Order the cards. "role_score" groups candidates by the job they applied
    // for (A to Z) and puts the highest AI score first inside each job.
    function sortCandidates() {
      const mode = sortSelect?.value || "role_score";
      const scoreOf = (a) => {
        const n = Number(a.ai_score);
        return a.ai_score === null || a.ai_score === undefined || !Number.isFinite(n) ? -1 : n;
      };
      const timeOf = (a) => {
        const t = Date.parse(a.created_at || a.createdAt || a.applied_at || "");
        return Number.isFinite(t) ? t : Number(a.id) || 0;
      };
      const roleOf = (a) => String(a.job?.title || "").toLowerCase();
      const byScoreDesc = (a, b) => scoreOf(b) - scoreOf(a) || timeOf(b) - timeOf(a);

      candidates.sort((a, b) => {
        if (mode === "score_desc") return byScoreDesc(a, b);
        if (mode === "score_asc") {
          // Unscored candidates still go last.
          const sa = scoreOf(a), sb = scoreOf(b);
          if (sa < 0 || sb < 0) return sb - sa;
          return sa - sb || timeOf(b) - timeOf(a);
        }
        if (mode === "newest") return timeOf(b) - timeOf(a);
        if (mode === "name") {
          return String(a.candidate?.name || "").localeCompare(String(b.candidate?.name || ""));
        }
        return roleOf(a).localeCompare(roleOf(b)) || byScoreDesc(a, b);
      });
    }

    function renderCandidates() {
      if (candidates.length) sortCandidates();

      if (!candidates.length) {
        candidateGrid.innerHTML = `
          <div class="panel-sub">
            No candidates have applied to your company jobs yet.
          </div>
        `;

        emptyState.style.display = "none";
        updateRoleFilter();
        renderStats();
        return;
      }

      candidateGrid.innerHTML = candidates
        .map((application, index) => {
          const candidate = application.candidate || {};
          const job = application.job || {};

          const name = candidate.name || "Candidate";

          const initials = name
            .split(/\s+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part) => part[0])
            .join("")
            .toUpperCase();

          const [statusLabel, badgeClass] = statusInfo(application.status);

          const score = scoreInfo(application.ai_score);

          const skills = Array.isArray(candidate.skills)
            ? candidate.skills
            : [];

          const skillsHTML = skills.length
            ? skills
                .slice(0, 8)
                .map(
                  (skill) =>
                    `<span class="skill-tag">${escapeHTML(skill)}</span>`,
                )
                .join("")
            : '<span class="candidate-sub">No skills listed</span>';

          const location = candidate.location || "Not provided";

          const shortlistKey = `${candidate.id}:${job.id}`;

          const alreadyShortlisted = shortlistKeys.has(shortlistKey);

          const shortlistButton =
            job.id && application.status !== "shortlisted"
              ? `
                <button
                  type="button"
                  class="btn btn-primary btn-sm shortlist-button"
                  data-candidate-id="${Number(candidate.id)}"
                  data-job-id="${Number(job.id)}"
                  ${alreadyShortlisted ? "disabled" : ""}
                >
                  ${alreadyShortlisted ? "Shortlisted" : "Shortlist"}
                </button>
              `
              : "";

          const recommendation =
            application.screening_details?.decision || "Not screened";

          const emailEvent = emailEventForApplication(application);

          const emailStatus = emailStatusLabel(emailEvent);

          const emailAction =
            application.status !== "rejected"
              ? ""
              : emailEvent?.status === "failed" &&
                  emailEvent.retryable &&
                  !emailEvent.providerMessageId
                ? `
                  <button
                    type="button"
                    class="btn btn-outline btn-sm rejection-retry-button"
                    data-event-id="${Number(emailEvent.id)}"
                  >
                    Retry email
                  </button>
                `
                : emailEvent?.status === "failed"
                  ? `
                    <button
                      type="button"
                      class="btn btn-outline btn-sm"
                      disabled
                    >
                      Failed
                    </button>
                  `
                  : ["queued", "sending", "sent"].includes(emailEvent?.status)
                    ? `
                      <button
                        type="button"
                        class="btn btn-outline btn-sm"
                        disabled
                      >
                        ${emailStatus}
                      </button>
                    `
                    : `
                      <button
                        type="button"
                        class="btn btn-outline btn-sm rejection-email-button"
                        data-application-id="${Number(application.id)}"
                      >
                        Review rejection email
                      </button>
                    `;

          const roleLabel = job.title
            ? `Applied for ${job.title}`
            : "Applicant profile";

          return `
            <article
              class="candidate-card reveal-up delay-2"
              data-application="${Number(application.id)}"
              data-role="${escapeHTML(job.id)}"
              data-status="${escapeHTML(application.status)}"
              data-score="${score.filter}"
              style="animation-delay:${Math.min(index * 0.04, 0.4)}s"
            >
              <span class="status-badge ${badgeClass}">
                ${escapeHTML(statusLabel)}
              </span>

              <div class="candidate-top">
                <div class="candidate-avatar">
                  ${escapeHTML(initials || "C")}
                </div>

                <div>
                  <h3 class="candidate-name">
                    ${escapeHTML(name)}
                  </h3>

                  <p class="candidate-role">
                    ${escapeHTML(roleLabel)}
                  </p>
                </div>
              </div>

              <div class="candidate-meta">
                <div class="meta-row">
                  <span>Email</span>
                  <strong>
                    ${escapeHTML(candidate.email || "Not provided")}
                  </strong>
                </div>

                <div class="meta-row">
                  <span>Applied job</span>
                  <strong>
                    ${escapeHTML(job.title || "Not available")}
                  </strong>
                </div>

                <div class="meta-row">
                  <span>AI match</span>
                  <strong class="${score.className}">
                    ${escapeHTML(score.label)}
                  </strong>
                </div>

                <div class="meta-row">
                  <span>AI recommendation</span>
                  <strong>
                    ${escapeHTML(recommendation)}
                  </strong>
                </div>

                <div class="meta-row">
                  <span>Application status</span>
                  <strong>
                    ${escapeHTML(statusLabel)}
                  </strong>
                </div>

                <div class="meta-row">
                  <span>Email delivery</span>
                  <strong>
                    ${escapeHTML(emailStatus)}
                  </strong>
                </div>

                <div class="meta-row">
                  <span>Location</span>
                  <strong>
                    ${escapeHTML(location)}
                  </strong>
                </div>
              </div>

              <div class="skills">
                ${skillsHTML}
              </div>

              <div class="card-actions">
                <button
                  type="button"
                  class="btn btn-outline btn-sm view-button"
                  data-application-id="${Number(application.id)}"
                >
                  View profile
                </button>

                ${shortlistButton}
                ${emailAction}
              </div>
            </article>
          `;
        })
        .join("");

      updateRoleFilter();
      renderStats();
      applyFilters();
    }

    async function loadCandidates() {
      if (!token) {
        logOut();
        return;
      }

      if (!API_BASE_URL) {
        showPageMessage("API configuration is missing.");
        return;
      }

      try {
        const [applicationResponse, shortlistResponse] = await Promise.all([
          fetch(`${API_BASE_URL}/applications`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),

          fetch(`${API_BASE_URL}/shortlists`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }),
        ]);

        const applicationData = await applicationResponse
          .json()
          .catch(() => ({}));

        const shortlistData = await shortlistResponse.json().catch(() => ({}));

        if (
          applicationResponse.status === 401 ||
          shortlistResponse.status === 401
        ) {
          logOut();
          return;
        }

        if (!applicationResponse.ok) {
          throw new Error(
            applicationData.message ||
              "Could not load candidates who applied to your jobs.",
          );
        }

        if (!shortlistResponse.ok) {
          throw new Error(
            shortlistData.message || "Could not load your shortlist.",
          );
        }

        const allApplications = Array.isArray(applicationData.applications)
          ? applicationData.applications
          : [];

        candidates = getCandidateApplications(allApplications);

        const entries = Array.isArray(shortlistData.entries)
          ? shortlistData.entries
          : [];

        shortlistKeys = new Set(
          entries.map((entry) => `${entry.candidate_id}:${entry.job_id}`),
        );

        if (!isActive) return;

        renderAiRecommendations(candidates, requestedJobId);

        renderCandidates();

        if (
          requestedJobId &&
          candidates.some(
            (application) =>
              String(application.job?.id || application.job_id) ===
              requestedJobId,
          )
        ) {
          roleFilter.value = requestedJobId;
          applyFilters();
        }

        showScreeningSummary();
      } catch (error) {
        console.error("Loading candidates failed:", error);

        if (!isActive) return;

        showAiRecommendationsError(
          error.message || "Could not load saved AI screening recommendations.",
        );

        candidateGrid.innerHTML = `
          <div class="panel-sub">
            ${escapeHTML(error.message || "Could not load candidates.")}
          </div>
        `;

        emptyState.style.display = "none";
      }
    }

    function showScreeningSummary() {
      const savedSummary = sessionStorage.getItem(
        "ventrixcarros.screeningSummary",
      );

      if (!savedSummary) return;

      sessionStorage.removeItem("ventrixcarros.screeningSummary");

      try {
        const summary = JSON.parse(savedSummary);

        if (String(summary.jobId) !== String(requestedJobId)) {
          return;
        }

        showPageMessage(
          `Screening complete: ${summary.screened} applications — ${summary.selected} recommended selected, ${summary.rejected} recommended rejected, ${summary.reviewRequired} requiring review. Recommendations do not change application status.`,
        );
      } catch {
        showPageMessage(
          "Screening completed. Candidate results are shown below.",
        );
      }
    }

    async function openRejectionEmail(applicationId) {
      const application = candidates.find(
        (item) => Number(item.id) === Number(applicationId),
      );

      if (!application || application.status !== "rejected") {
        showPageMessage(
          "A rejection email is available only for an application rejected by a recruiter.",
        );
        return;
      }

      currentRejectionApplication = application;

      rejectionEmailMessage.textContent = "Generating a personalized draft…";

      rejectionEmailSubmit.disabled = true;

      document.getElementById("rejectionEmailRecipient").textContent =
        application.candidate?.email || "Verifying recipient…";

      rejectionEmailDialog.showModal();

      try {
        const response = await fetch(
          `${API_BASE_URL}/applications/${encodeURIComponent(
            application.id,
          )}/rejection-email/draft`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await readApiResponse(response);

        if (!isActive) return;

        document.getElementById("rejectionEmailRecipient").textContent =
          data.draft.recipientEmail;

        document.getElementById("rejectionEmailSubject").value =
          data.draft.subject;

        document.getElementById("rejectionEmailBody").value = data.draft.body;

        rejectionEmailMessage.textContent =
          "Edit the draft as needed. Nothing is sent until you confirm.";

        rejectionEmailSubmit.disabled = false;
      } catch (error) {
        rejectionEmailMessage.textContent =
          error.message || "Could not generate the rejection email.";
      }
    }

    async function retryRejectionEmail(button) {
      if (!window.confirm("Queue a safe retry for this failed email?")) {
        return;
      }

      button.disabled = true;

      try {
        const response = await fetch(
          `${API_BASE_URL}/applications/email-events/${encodeURIComponent(
            button.dataset.eventId,
          )}/retry`,
          {
            method: "POST",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          },
        );

        const data = await readApiResponse(response);

        showPageMessage(data.message || "Email retry queued.");

        await loadCandidates();
      } catch (error) {
        showPageMessage(error.message || "Could not queue the email retry.");

        button.disabled = false;
      }
    }

    async function handleRejectionEmailSubmit(event) {
      event.preventDefault();

      if (
        !currentRejectionApplication ||
        !rejectionEmailForm.reportValidity()
      ) {
        return;
      }

      const recipient = document.getElementById(
        "rejectionEmailRecipient",
      ).textContent;

      const subject = document
        .getElementById("rejectionEmailSubject")
        .value.trim();

      const body = document.getElementById("rejectionEmailBody").value.trim();

      const confirmation = `Queue this rejection email for delivery?\n\nTo: ${recipient}\nSubject: ${subject}\n\n${body}`;

      if (!window.confirm(confirmation)) return;

      rejectionEmailSubmit.disabled = true;
      rejectionEmailSubmit.textContent = "Queueing…";

      rejectionEmailMessage.textContent = "Saving your approved email…";

      try {
        const response = await fetch(
          `${API_BASE_URL}/applications/${encodeURIComponent(
            currentRejectionApplication.id,
          )}/rejection-email/send`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              subject,
              body,
            }),
          },
        );

        const data = await readApiResponse(response);

        rejectionEmailDialog.close();

        showPageMessage(data.message || "Rejection email queued for delivery.");

        await loadCandidates();
      } catch (error) {
        rejectionEmailMessage.textContent =
          error.message || "Could not queue the rejection email.";
      } finally {
        rejectionEmailSubmit.disabled = false;
        rejectionEmailSubmit.textContent = "Confirm and queue email";
      }
    }

    function closeRejectionEmailDialog() {
      if (rejectionEmailDialog.open) {
        rejectionEmailDialog.close();
      }

      currentRejectionApplication = null;
      rejectionEmailMessage.textContent = "";
      rejectionEmailForm.reset();
    }

    async function addToShortlist(button) {
      const candidateId = Number(button.dataset.candidateId);

      const jobId = Number(button.dataset.jobId);

      if (!candidateId || !jobId) {
        alert("This candidate is not linked to a job application yet.");
        return;
      }

      if (
        !window.confirm(
          "Shortlist this candidate and send the congratulations email?",
        )
      ) {
        return;
      }

      button.disabled = true;

      try {
        const response = await fetch(
          `${API_BASE_URL}/shortlists/jobs/${jobId}`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              candidateId,
            }),
          },
        );

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
          logOut();
          return;
        }

        if (!response.ok) {
          throw new Error(
            data.message || "Could not add this candidate to the shortlist.",
          );
        }

        shortlistKeys.add(`${candidateId}:${jobId}`);

        showPageMessage(data.message || "Candidate shortlisted.");

        await loadCandidates();
      } catch (error) {
        button.disabled = false;

        alert(
          error.message || "Could not add this candidate to the shortlist.",
        );
      }
    }

    function handleCandidateGridClick(event) {
      const target = event.target;

      if (!(target instanceof Element)) return;

      const rejectionEmailButton = target.closest(".rejection-email-button");

      if (rejectionEmailButton) {
        event.stopPropagation();

        openRejectionEmail(rejectionEmailButton.dataset.applicationId);

        return;
      }

      const retryButton = target.closest(".rejection-retry-button");

      if (retryButton) {
        event.stopPropagation();
        retryRejectionEmail(retryButton);
        return;
      }

      const shortlistButton = target.closest(".shortlist-button");

      if (shortlistButton) {
        event.stopPropagation();
        addToShortlist(shortlistButton);
        return;
      }

      const viewButton = target.closest(".view-button");

      if (viewButton) {
        event.stopPropagation();

        window.location.href = `/candidates?applicationId=${encodeURIComponent(
          viewButton.dataset.applicationId,
        )}`;

        return;
      }

      const card = target.closest(".candidate-card");

      if (card && card.dataset.application) {
        window.location.href = `/candidates?applicationId=${encodeURIComponent(
          card.dataset.application,
        )}`;
      }
    }

    function handleStatusTabClick(button) {
      activeStatusTab = button.dataset.statusTab;

      statusTabButtons.forEach((tab) => {
        const selected = tab === button;

        tab.classList.toggle("active", selected);

        tab.setAttribute("aria-pressed", String(selected));
      });

      applyFilters();
    }

    function handleResetFilters() {
      searchInput.value = "";
      roleFilter.value = "";
      statusFilter.value = "";
      scoreFilter.value = "";
      if (sortSelect) sortSelect.value = "role_score";

      activeStatusTab = "all";

      statusTabButtons.forEach((tab) => {
        const selected = tab.dataset.statusTab === "all";

        tab.classList.toggle("active", selected);

        tab.setAttribute("aria-pressed", String(selected));
      });

      renderCandidates();
    }

    function csvCell(value) {
      let text = String(value ?? "");

      // Prevent spreadsheet formulas from executing.
      if (/^[\u0000-\u0020]*[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    }

    function exportCandidates() {
      const visibleCards = [
        ...document.querySelectorAll(".candidate-card"),
      ].filter((card) => card.style.display !== "none");

      if (!visibleCards.length) {
        alert("There are no visible candidates to export.");
        return;
      }

      const rows = [
        [
          "Name",
          "Email",
          "Applied for",
          "AI score",
          "Status",
          "Location",
          "Skills",
        ],
      ];

      visibleCards.forEach((card) => {
        const application = candidates.find(
          (item) => String(item.id) === card.dataset.application,
        );

        if (!application) return;

        const candidate = application.candidate || {};

        rows.push([
          candidate.name,
          candidate.email,
          application.job?.title,
          application.ai_score,
          application.status,
          candidate.location,
          Array.isArray(candidate.skills) ? candidate.skills.join("; ") : "",
        ]);
      });

      const csv =
        "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");

      const url = URL.createObjectURL(
        new Blob([csv], {
          type: "text/csv;charset=utf-8",
        }),
      );

      const link = document.createElement("a");

      link.href = url;
      link.download = "ventrixhire-candidates.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.setTimeout(() => {
        URL.revokeObjectURL(url);
      }, 1000);
    }

    // Initialize status tabs from the URL.
    statusTabButtons.forEach((button) => {
      const selected = button.dataset.statusTab === activeStatusTab;

      button.classList.toggle("active", selected);

      button.setAttribute("aria-pressed", String(selected));
    });

    // Event listeners.
    candidateGrid.addEventListener("click", handleCandidateGridClick);

    searchInput.addEventListener("input", applyFilters);
    roleFilter.addEventListener("change", applyFilters);
    statusFilter.addEventListener("change", applyFilters);
    scoreFilter.addEventListener("change", applyFilters);
    sortSelect?.addEventListener("change", renderCandidates);

    resetFilters.addEventListener("click", handleResetFilters);

    exportButton?.addEventListener("click", exportCandidates);

    statusTabButtons.forEach((button) => {
      button.addEventListener("click", () => {
        handleStatusTabClick(button);
      });
    });

    rejectionEmailForm.addEventListener("submit", handleRejectionEmailSubmit);

    const closeButton = document.getElementById("closeRejectionEmail");

    const cancelButton = document.getElementById("cancelRejectionEmail");

    closeButton?.addEventListener("click", closeRejectionEmailDialog);

    cancelButton?.addEventListener("click", closeRejectionEmailDialog);

    // Load candidates when the component mounts.
    loadCandidates();

    // Cleanup when the component unmounts.
    return () => {
      isActive = false;

      candidateGrid.removeEventListener("click", handleCandidateGridClick);

      searchInput.removeEventListener("input", applyFilters);

      roleFilter.removeEventListener("change", applyFilters);

      statusFilter.removeEventListener("change", applyFilters);

      scoreFilter.removeEventListener("change", applyFilters);
      sortSelect?.removeEventListener("change", renderCandidates);

      resetFilters.removeEventListener("click", handleResetFilters);

      exportButton?.removeEventListener("click", exportCandidates);

      statusTabButtons.forEach((button) => {
        button.replaceWith(button.cloneNode(true));
      });

      rejectionEmailForm.removeEventListener(
        "submit",
        handleRejectionEmailSubmit,
      );

      closeButton?.removeEventListener("click", closeRejectionEmailDialog);

      cancelButton?.removeEventListener("click", closeRejectionEmailDialog);
    };
  }, []);

  return (
    <>
      <main className="page-wrap">
        <div className="container">
          <section className="page-head reveal-up">
            <div>
              <h1 className="page-heading">All candidates</h1>
              <p className="page-sub">
                Everyone who applied to your jobs. Pick a role and sort by AI score.
              </p>
            </div>

            <div className="head-actions">
              <Link to="/ai-recruitment" className="btn btn-primary">
                AI screen candidates
              </Link>

              <button
                id="exportButton"
                type="button"
                className="btn btn-outline"
              >
                ⬇ Export candidates
              </button>
            </div>
          </section>

          <p
            id="screeningSummary"
            className="screening-summary"
            role="status"
            aria-live="polite"
            hidden
          />

          <section
            id="aiRecommendationsSection"
            className="panel ai-recommendations"
            aria-labelledby="aiRecommendationsTitle"
            hidden
          >
            <div className="ai-recommendations-head">
              <h2
                id="aiRecommendationsTitle"
                className="ai-recommendations-title"
              >
                AI recommendations for the selected job
              </h2>

              <p
                id="aiRecommendationsStatus"
                className="ai-recommendations-status"
                role="status"
                aria-live="polite"
              >
                Loading saved screening results...
              </p>

              <p className="ai-recommendation-summary">
                These are saved AI recommendations, separate from recruiter
                application decisions.
              </p>

              <p className="ai-recommendation-summary">
                Total screened: <strong id="aiScreenedCount">—</strong>
              </p>
            </div>

            <div className="ai-recommendation-groups">
              <section
                className="ai-recommendation-group"
                aria-labelledby="aiSelectedTitle"
              >
                <div className="ai-recommendation-group-head">
                  <h3 id="aiSelectedTitle">AI Shortlisted</h3>
                  <span
                    id="aiSelectedCount"
                    className="ai-recommendation-count"
                    aria-label="AI shortlisted count"
                  >
                    —
                  </span>
                </div>

                <div id="aiSelectedList" className="ai-recommendation-list" />
              </section>

              <section
                className="ai-recommendation-group"
                aria-labelledby="aiRejectedTitle"
              >
                <div className="ai-recommendation-group-head">
                  <h3 id="aiRejectedTitle">AI Rejected</h3>
                  <span
                    id="aiRejectedCount"
                    className="ai-recommendation-count"
                    aria-label="AI rejected count"
                  >
                    —
                  </span>
                </div>

                <div id="aiRejectedList" className="ai-recommendation-list" />
              </section>

              <section
                className="ai-recommendation-group"
                aria-labelledby="aiReviewRequiredTitle"
              >
                <div className="ai-recommendation-group-head">
                  <h3 id="aiReviewRequiredTitle">Review Required</h3>
                  <span
                    id="aiReviewRequiredCount"
                    className="ai-recommendation-count"
                    aria-label="Review required count"
                  >
                    —
                  </span>
                </div>

                <div
                  id="aiReviewRequiredList"
                  className="ai-recommendation-list"
                />
              </section>
            </div>
          </section>

          <section className="stats-grid">
            <div className="stat-card reveal-up delay-1">
              <div className="stat-label">Total Candidates</div>
              <div className="stat-value" id="candidateTotalCount">
                0
              </div>
              <div className="stat-note">
                Applications for your company jobs
              </div>
            </div>

            <div className="stat-card reveal-up delay-2">
              <div className="stat-label">Shortlisted Candidates</div>
              <div className="stat-value" id="shortlistedCount">
                0
              </div>
              <div className="stat-note">
                Applications approved for shortlist
              </div>
            </div>

            <div className="stat-card reveal-up delay-3">
              <div className="stat-label">Rejected Candidates</div>
              <div className="stat-value" id="rejectedCount">
                0
              </div>
              <div className="stat-note">
                Applications rejected by a recruiter
              </div>
            </div>

            <div className="stat-card reveal-up delay-3">
              <div className="stat-label">Pending Review</div>
              <div className="stat-value" id="pendingReviewCount">
                0
              </div>
              <div className="stat-note">
                Submitted or reviewing applications
              </div>
            </div>
          </section>

          <nav
            className="status-tabs"
            aria-label="Filter candidates by application status"
          >
            <button
              type="button"
              className="status-tab active"
              data-status-tab="all"
              aria-pressed="true"
            >
              All
            </button>

            <button
              type="button"
              className="status-tab"
              data-status-tab="shortlisted"
              aria-pressed="false"
            >
              Shortlisted
            </button>

            <button
              type="button"
              className="status-tab"
              data-status-tab="rejected"
              aria-pressed="false"
            >
              Rejected
            </button>

            <button
              type="button"
              className="status-tab"
              data-status-tab="pending"
              aria-pressed="false"
            >
              Pending Review
            </button>
          </nav>

          <section className="filters reveal-up delay-2">
            <input
              id="candidateSearch"
              className="filter-select candidate-search"
              type="search"
              placeholder="Search name, email, role or skill"
              autoComplete="off"
              aria-label="Search candidates by name, email, role or skills"
            />
            <select id="roleFilter" className="filter-select" defaultValue="">
              <option value="">All roles</option>
            </select>

            <select id="statusFilter" className="filter-select" defaultValue="">
              <option value="">All statuses</option>
              <option value="submitted">New</option>
              <option value="reviewing">Reviewing</option>
              <option value="shortlisted">Shortlisted</option>
              <option value="rejected">Rejected</option>
              <option value="hired">Hired</option>
              <option value="withdrawn">Withdrawn</option>
            </select>

            <select id="scoreFilter" className="filter-select" defaultValue="">
              <option value="">All AI scores</option>
              <option value="high">High match (85%+)</option>
              <option value="medium">Medium match (70–84%)</option>
              <option value="low">Low match (under 70%)</option>
            </select>

            <select
              id="candidateSort"
              className="filter-select"
              defaultValue="role_score"
              aria-label="Sort candidates"
            >
              <option value="role_score">Sort: Role, then AI score</option>
              <option value="score_desc">Sort: AI score (high to low)</option>
              <option value="score_asc">Sort: AI score (low to high)</option>
              <option value="newest">Sort: Newest applied</option>
              <option value="name">Sort: Name (A to Z)</option>
            </select>

            <button
              id="resetFilters"
              type="button"
              className="btn btn-outline btn-sm filter-reset"
            >
              Reset filters
            </button>
          </section>

          <section id="candidateGrid" className="candidate-grid">
            <div className="panel-sub">
              Loading candidates who applied to your company jobs...
            </div>
          </section>

          <div
            id="emptyState"
            className="empty-state"
            style={{ display: "none" }}
          >
            No candidates match the selected filters.
          </div>
        </div>
      </main>

      <dialog
        id="rejectionEmailDialog"
        className="email-dialog"
        aria-labelledby="rejectionEmailTitle"
      >
        <form id="rejectionEmailForm" className="email-dialog-content">
          <div className="email-dialog-head">
            <h2 id="rejectionEmailTitle">Review rejection email</h2>

            <button
              type="button"
              className="btn btn-outline btn-sm"
              id="closeRejectionEmail"
            >
              Close
            </button>
          </div>

          <p className="page-sub">
            Review and edit the message. It will only be queued after you
            confirm the complete email.
          </p>

          <div>
            <div className="email-dialog-label">
              Verified candidate recipient
            </div>

            <div id="rejectionEmailRecipient" className="email-recipient" />
          </div>

          <label className="email-dialog-label" htmlFor="rejectionEmailSubject">
            Subject
            <input
              id="rejectionEmailSubject"
              className="email-dialog-input"
              type="text"
              maxLength={200}
              required
            />
          </label>

          <label className="email-dialog-label" htmlFor="rejectionEmailBody">
            Email body
            <textarea
              id="rejectionEmailBody"
              className="email-dialog-body"
              maxLength={12000}
              required
            />
          </label>

          <p
            id="rejectionEmailMessage"
            className="email-dialog-message"
            role="status"
            aria-live="polite"
          />

          <div className="email-dialog-actions">
            <button
              type="button"
              className="btn btn-outline"
              id="cancelRejectionEmail"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              id="sendRejectionEmail"
            >
              Confirm and queue email
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export default CandidatesContent;
