import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");

const initialStats = {
  activeJobs: 0,
  applications: 0,
  shortlisted: 0,
  interviews: 0,
};

const initialMetrics = {
  totalApplications: 0,
  aiScreened: 0,
  awaitingReview: 0,
  shortlisted: 0,
  selected: 0,
  rejected: 0,
};

export default function useDashboard() {
  const navigate = useNavigate();

  const [profile, setProfile] = useState(null);
  const [stats, setStats] = useState(initialStats);
  const [recentCandidates, setRecentCandidates] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [metrics, setMetrics] = useState(initialMetrics);

  const [selectedJob, setSelectedJob] = useState("");
  const [workflowLoading, setWorkflowLoading] = useState(true);
  const [workflowError, setWorkflowError] = useState("");

  const token = localStorage.getItem("ventrixcarrosToken");

  // Logout
  const logout = useCallback(() => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");

    navigate("/login", { replace: true });
  }, [navigate]);

  // Common API request
  const apiRequest = useCallback(
    async (endpoint, options = {}) => {
      if (!API_BASE_URL) {
        throw new Error("API_BASE_URL is not configured.");
      }

      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        cache: "no-store",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
          ...options.headers,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        logout();
        throw new Error("Your session has expired. Please log in again.");
      }

      if (!response.ok) {
        throw new Error(
          data.message || "Something went wrong while loading dashboard data.",
        );
      }

      return data;
    },
    [token, logout],
  );

  // Load account information
  const loadDashboardAccount = useCallback(async () => {
    if (!token) {
      logout();
      return;
    }

    try {
      const savedUser = localStorage.getItem("ventrixcarrosUser");

      if (savedUser) {
        try {
          setProfile(JSON.parse(savedUser));
        } catch {
          localStorage.removeItem("ventrixcarrosUser");
        }
      }

      const data = await apiRequest("/auth/me");

      if (!data.user) {
        throw new Error("Account information is unavailable.");
      }

      setProfile(data.user);

      localStorage.setItem("ventrixcarrosUser", JSON.stringify(data.user));
    } catch (error) {
      console.error("Dashboard account error:", error);
    }
  }, [token, logout, apiRequest]);

  // Load dashboard summary
  const loadDashboardSummary = useCallback(async () => {
    if (!token) {
      logout();
      return;
    }

    try {
      const data = await apiRequest("/dashboard/summary");

      setStats({
        activeJobs: Number(data.stats?.activeJobs) || 0,
        applications: Number(data.stats?.applications) || 0,
        shortlisted: Number(data.stats?.shortlisted) || 0,
        interviews: Number(data.stats?.interviews) || 0,
      });

      setRecentCandidates(
        Array.isArray(data.recentCandidates) ? data.recentCandidates : [],
      );
    } catch (error) {
      console.error("Dashboard summary error:", error);
    }
  }, [token, logout, apiRequest]);

  // Load recruitment workflow
  const loadRecruitmentWorkflow = useCallback(async () => {
    if (!token) {
      logout();
      return;
    }

    setWorkflowLoading(true);
    setWorkflowError("");

    try {
      const parameters = new URLSearchParams();

      if (selectedJob) {
        parameters.set("jobId", selectedJob);
      }

      const query = parameters.toString();

      const data = await apiRequest(
        `/dashboard/workflow${query ? `?${query}` : ""}`,
      );

      if (!data.metrics || !Array.isArray(data.jobs)) {
        throw new Error("Recruitment pipeline data is incomplete.");
      }

      const metricNames = Object.keys(initialMetrics);

      const updatedMetrics = {};

      for (const name of metricNames) {
        const count = Number(data.metrics[name]);

        if (!Number.isSafeInteger(count) || count < 0) {
          throw new Error(`Invalid recruitment metric: ${name}`);
        }

        updatedMetrics[name] = count;
      }

      setMetrics(updatedMetrics);
      setJobs(data.jobs);

      if (
        selectedJob &&
        !data.jobs.some(
          (job) => String(job._id || job.id) === String(selectedJob),
        )
      ) {
        setSelectedJob("");
      }

      if (updatedMetrics.totalApplications === 0) {
        setWorkflowError(
          "No applications have been received for this selection yet.",
        );
      }
    } catch (error) {
      console.error("Recruitment workflow error:", error);

      setWorkflowError(error.message || "Could not load recruitment pipeline.");
    } finally {
      setWorkflowLoading(false);
    }
  }, [token, logout, selectedJob, apiRequest]);

  // Initial dashboard loading
  useEffect(() => {
    loadDashboardAccount();
    loadDashboardSummary();
  }, [loadDashboardAccount, loadDashboardSummary]);

  // Reload workflow when selected job changes
  useEffect(() => {
    loadRecruitmentWorkflow();
  }, [loadRecruitmentWorkflow]);

  return {
    profile,
    stats,
    recentCandidates,
    jobs,
    metrics,
    selectedJob,
    setSelectedJob,
    workflowLoading,
    workflowError,
    logout,
  };
}
