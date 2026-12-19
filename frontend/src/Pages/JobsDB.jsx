import JobsContent from "../components/Dashboard/Jobs/JobsContent";
import JobsSidebar from "../components/Dashboard/Jobs/JobsSidebar";
import JobsTopbar from "../components/Dashboard/Jobs/JobsTopbar";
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
