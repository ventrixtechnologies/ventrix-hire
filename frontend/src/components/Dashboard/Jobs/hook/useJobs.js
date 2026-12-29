import { useCallback, useEffect, useMemo, useState } from "react";

const JOB_TYPE_LABELS = {
  full_time: "Full-time",
  part_time: "Part-time",
  contract: "Contract",
  internship: "Internship",
};

export function formatJobType(value) {
  return JOB_TYPE_LABELS[value] || value || "—";
}

const getToken = () => localStorage.getItem("ventrixcarrosToken");

export function useJobs() {
  const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || window.APP_CONFIG?.API_BASE_URL || "").replace(/\/+$/, "");

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    status: "all",
    location: "all",
    type: "all",
  });

  const logOut = useCallback(() => {
    localStorage.removeItem("ventrixcarrosToken");
    localStorage.removeItem("ventrixcarrosUser");
    window.location.href = "/login";
  }, []);

  const loadJobs = useCallback(async () => {
    const token = getToken();

    if (!token) {
      logOut();
      return;
    }

    if (!API_BASE_URL) {
      setError("API base URL is not configured.");
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(`${API_BASE_URL}/jobs/mine`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 401) {
        logOut();
        return;
      }

      if (!response.ok) {
        throw new Error(data.message || "Could not load your jobs.");
      }

      setJobs(Array.isArray(data.jobs) ? data.jobs : []);
      setError("");
    } catch (err) {
      console.error("Loading jobs failed:", err);
      setError(err.message || "Could not load your jobs.");
    } finally {
      setLoading(false);
    }
  }, [API_BASE_URL, logOut]);

  useEffect(() => {
    loadJobs();
  }, [loadJobs]);

  const changeJobStatus = useCallback(
    async (jobId, status) => {
      const token = getToken();

      if (!token) {
        logOut();
        return;
      }

      try {
        const response = await fetch(`${API_BASE_URL}/jobs/${jobId}/status`, {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ status }),
        });

        const data = await response.json().catch(() => ({}));

        if (response.status === 401) {
          logOut();
          return;
        }

        if (!response.ok) {
          throw new Error(data.message || "Could not update the job status.");
        }

        await loadJobs();
      } catch (err) {
        alert(err.message || "Could not update the job status.");
      }
    },
    [API_BASE_URL, loadJobs, logOut],
  );

  const setFilter = useCallback((name, value) => {
    setFilters((prev) => ({
      ...prev,
      [name]: value,
    }));
  }, []);

  // Each filter uses the value from its dropdown ("all" means no filter).
  // Locations come from the jobs themselves, so every option matches a job.
  const locations = useMemo(() => {
    const seen = new Map();
    for (const job of jobs) {
      const name = String(job.location || "").trim();
      if (name && !seen.has(name.toLowerCase())) seen.set(name.toLowerCase(), name);
    }
    return [...seen.values()].sort((a, b) => a.localeCompare(b));
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const status = String(filters.status || "all").toLowerCase();
    const location = String(filters.location || "all").toLowerCase();
    const type = String(filters.type || "all").toLowerCase();

    return jobs.filter((job) => {
      const jobStatus = String(job.status || "").toLowerCase();
      const jobLocation = String(job.location || "").trim().toLowerCase();
      const jobType = String(job.job_type || "").toLowerCase();

      return (
        (status === "all" || jobStatus === status) &&
        (location === "all" || jobLocation === location) &&
        (type === "all" || jobType === type)
      );
    });
  }, [jobs, filters]);

  const exportJobs = useCallback(() => {
    if (!jobs.length) {
      alert("There are no jobs to export.");
      return;
    }

    const csv = [
      "Title,Status,Location,Type,Applicants",
      ...jobs.map((job) =>
        [
          job.title,
          job.status,
          job.location,
          formatJobType(job.job_type),
          Array.isArray(job.applications)
            ? job.applications.length
            : Number(job.applicantsCount || 0),
        ]
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(","),
      ),
    ].join("\r\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "ventrixhire-jobs.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }, [jobs]);

  return {
    jobs,
    filteredJobs,
    locations,
    loading,
    error,
    filters,
    setFilter,
    changeJobStatus,
    exportJobs,
    reload: loadJobs,
    logOut,
  };
}
