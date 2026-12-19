import JobsContent from "../components/Dashboard/Jobs/jobsContent";
import JobsSidebar from "../components/Dashboard/Jobs/jobsSidebar";
import JobsTopbar from "../components/Dashboard/Jobs/jobsTopbar";
function JobsDB() {
  return (
    <>
      <div className="dashboard-layout">
        <JobsSidebar />
        <div className="main-content">
          <JobsTopbar />
          <JobsContent />
        </div>
      </div>
    </>
  );
}

export default JobsDB;
