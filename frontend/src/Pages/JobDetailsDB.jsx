import JobsDetails from "../components/Dashboard/Jobs/JobsDetails";
import JobsTopbar from "../components/Dashboard/Jobs/JobsTopbar";
import "../components/Dashboard/CompanyDashboard/dashboard.css";
import "../components/Dashboard/Jobs/job-details.css";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";

// Job details page with the same sidebar and top bar as Manage Jobs.
function JobDetailsDB() {
  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <div className="main-content">
        <JobsTopbar />
        <JobsDetails />
      </div>
    </div>
  );
}

export default JobDetailsDB;
