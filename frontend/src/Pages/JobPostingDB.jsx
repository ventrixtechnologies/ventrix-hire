import JobsSidebar from "../components/Dashboard/Jobs/JobsSidebar";
import JobsTopbar from "../components/Dashboard/Jobs/JobsTopbar";
import JobPostingContent from "../components/Dashboard/JobPosting/JobPostingContent";
import "../components/Dashboard/JobPosting/jobposting.css";

function JobPostingDB() {
  return (
    <div className="dashboard-layout">
      <JobsSidebar />
      <div className="main-content">
        <JobsTopbar />
        <JobPostingContent />
      </div>
    </div>
  );
}

export default JobPostingDB;
