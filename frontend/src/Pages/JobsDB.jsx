import JobsContent from "../components/Dashboard/Jobs/JobsContent";
import JobsTopbar from "../components/Dashboard/Jobs/JobsTopbar";
import "../components/Dashboard/CompanyDashboard/dashboard.css";
import "../components/Dashboard/Jobs/jobs.css";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
function JobsDB() {
  return (
    <>
      <div className="dashboard-layout">
        <DashboardSidebar />
        <div className="main-content">
          <JobsTopbar />
          <JobsContent />
        </div>
      </div>
    </>
  );
}

export default JobsDB;
