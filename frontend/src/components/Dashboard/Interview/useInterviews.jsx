import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");

const getToken = () => localStorage.getItem("ventrixcarrosToken");

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getInterviewDate(interview) {
  return String(interview.interview_date || "").slice(0, 10);
}

function getApplicationKey(application) {
  const candidateId = Number(
    application.candidate_id ?? application.candidate?.id,
  );
  const jobId = Number(application.job_id ?? application.job?.id);
  return Number.isInteger(candidateId) && Number.isInteger(jobId)
    ? `${candidateId}:${jobId}`
    : "";
}

function getInterviewState(interview, today) {
  const status = String(interview.status || "scheduled").toLowerCase();
  if (status === "completed" || status === "cancelled") return status;

  const date = getInterviewDate(interview);
  if (date === today) return "today";
  return date < today ? "past" : "upcoming";
}

export function useInterviews() {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState([]);
  const [applications, setApplications] = useState([]);
  const [shortlistEntries, setShortlistEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState({ status: "", role: "" });
  const [isScheduling, setIsScheduling] = useState(false);
  const [isGeneratingEmail, setIsGeneratingEmail] = useState(false);
  const [isSendingEmail, setIsSendingEmail] = useState(false);

  const apiRequest = useCallback(
    async (path, options = {}) => {
      if (!API_BASE_URL) {
        throw new Error("The API URL is not configured.");
      }

      const token = getToken();
      if (!token) {
        navigate("/login", { replace: true });
        throw new Error("Please sign in to manage interviews.");
      }

      const response = await fetch(`${API_BASE_URL}${path}`, {
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...options.headers,
          Authorization: `Bearer ${token}`,
        },
      });

      let data;
      try {
        data = await response.json();
      } catch {
        throw new Error("The server returned an invalid response.");
      }

      if (response.status === 401) {
        localStorage.removeItem("ventrixcarrosToken");
        localStorage.removeItem("ventrixcarrosUser");
        navigate("/login", { replace: true });
        throw new Error("Your session expired. Please sign in again.");
      }

      if (!response.ok) {
        throw new Error(data.message || "The request could not be completed.");
      }

      return data;
    },
    [navigate],
  );

  const fetchData = useCallback(
    () =>
      Promise.all([
        apiRequest("/interviews"),
        apiRequest("/applications"),
        apiRequest("/shortlists"),
      ]),
    [apiRequest],
  );

  const applyData = useCallback(
    ([interviewData, applicationData, shortlistData]) => {
      setInterviews(
        Array.isArray(interviewData?.interviews) ? interviewData.interviews : [],
      );
      setApplications(
        Array.isArray(applicationData?.applications)
          ? applicationData.applications
          : [],
      );
      setShortlistEntries(
        Array.isArray(shortlistData?.entries) ? shortlistData.entries : [],
      );
      setError("");
    },
    [],
  );

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchData();
      applyData(data);
    } catch (loadError) {
      setError(loadError.message || "Could not load interview data.");
    } finally {
      setLoading(false);
    }
  }, [applyData, fetchData]);

  useEffect(() => {
    let active = true;

    fetchData()
      .then((data) => {
        if (active) applyData(data);
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message || "Could not load interview data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [applyData, fetchData]);

  const today = getLocalDateKey();

  const shortlistKeys = useMemo(
    () => new Set(shortlistEntries.map(getApplicationKey).filter(Boolean)),
    [shortlistEntries],
  );
  const shortlistedApplications = useMemo(
    () =>
      applications.filter((application) =>
        shortlistKeys.has(getApplicationKey(application)),
      ),
    [applications, shortlistKeys],
  );

  const roles = useMemo(() => {
    const jobsById = new Map();
    interviews.forEach((interview) => {
      const job = interview.application?.job;
      if (job?.id && job?.title) jobsById.set(String(job.id), job.title);
    });
    return Array.from(jobsById, ([id, title]) => ({ id, title }));
  }, [interviews]);

  const filteredInterviews = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return interviews.filter((interview) => {
      const state = getInterviewState(interview, today);
      const job = interview.application?.job;
      const candidate = interview.candidate;
      const matchesStatus = !filters.status || state === filters.status;
      const matchesRole =
        !filters.role || String(job?.id || "") === filters.role;
      const matchesQuery =
        !query ||
        [
          candidate?.name,
          candidate?.email,
          job?.title,
          interview.interviewer,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(query));

      return matchesStatus && matchesRole && matchesQuery;
    });
  }, [filters, interviews, searchQuery, today]);

  const stats = useMemo(
    () => ({
      total: interviews.length,
      today: interviews.filter(
        (interview) =>
          getInterviewDate(interview) === today &&
          !["completed", "cancelled"].includes(
            String(interview.status || "").toLowerCase(),
          ),
      ).length,
      upcoming: interviews.filter(
        (interview) =>
          getInterviewDate(interview) > today &&
          String(interview.status || "scheduled").toLowerCase() === "scheduled",
      ).length,
      completed: interviews.filter(
        (interview) =>
          String(interview.status || "").toLowerCase() === "completed",
      ).length,
    }),
    [interviews, today],
  );

  const setFilter = useCallback((name, value) => {
    setFilters((current) => ({ ...current, [name]: value }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters({ status: "", role: "" });
    setSearchQuery("");
  }, []);

  const scheduleInterview = useCallback(
    async (applicationId, values) => {
      setIsScheduling(true);
      try {
        const result = await apiRequest(
          `/interviews/applications/${encodeURIComponent(applicationId)}`,
          {
            method: "POST",
            body: JSON.stringify(values),
          },
        );
        await loadData();
        return result.interview;
      } finally {
        setIsScheduling(false);
      }
    },
    [apiRequest, loadData],
  );

  const generateEmailDraft = useCallback(
    async (prompt, applicationId) => {
      setIsGeneratingEmail(true);
      try {
        const result = await apiRequest("/ai/email-draft", {
          method: "POST",
          body: JSON.stringify({
            prompt,
            ...(applicationId ? { applicationId: Number(applicationId) } : {}),
          }),
        });
        return result.draft;
      } finally {
        setIsGeneratingEmail(false);
      }
    },
    [apiRequest],
  );

  const sendEmail = useCallback(
    async (email, subject, body, applicationId) => {
      setIsSendingEmail(true);
      try {
        return await apiRequest("/interviews/email", {
          method: "POST",
          body: JSON.stringify({
            email,
            subject,
            body,
            ...(applicationId ? { applicationId: Number(applicationId) } : {}),
          }),
        });
      } finally {
        setIsSendingEmail(false);
      }
    },
    [apiRequest],
  );

  return {
    interviews,
    applications,
    shortlistedApplications,
    filteredInterviews,
    roles,
    stats,
    today,
    loading,
    error,
    searchQuery,
    setSearchQuery,
    filters,
    setFilter,
    resetFilters,
    reload: loadData,
    scheduleInterview,
    isScheduling,
    generateEmailDraft,
    isGeneratingEmail,
    sendEmail,
    isSendingEmail,
  };
}
