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
  const API_BASE_URL = import.meta.env.VITE_API_BASE_URL?.replace(/\/+$/, "");

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [filters, setFilters] = useState({
    status: "All statuses",
    location: "All locations",
    type: "All job types",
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

  const filteredJobs = useMemo(() => {
    const status = filters.status.toLowerCase();
    const location = filters.location.toLowerCase();
    const type = filters.type.toLowerCase();

    return jobs.filter((job) => {
      const jobStatus = String(job.status || "").toLowerCase();
      const jobLocation = String(job.location || "").toLowerCase();
      const jobType = formatJobType(job.job_type).toLowerCase();

      return (
        (status === "all statuses" || jobStatus === status) &&
        (location === "all locations" || jobLocation === location) &&
        (type === "all job types" || jobType === type)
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
    link.download = "ventrixcarros-jobs.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  }, [jobs]);

  return {
    jobs,
    filteredJobs,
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
