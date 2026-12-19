import ApplicationContent from "../components/Dashboard/Application/ApplicationContent";
import ApplicationTopbar from "../components/Dashboard/Application/ApplicationTopbar";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import "../components/Dashboard/CompanyDashboard/dashboard.css";
import "../components/Dashboard/Application/application-status.css";

function ApplicationDB() {
  return (
    <>
      <div className="dashboard-layout applications-page">
        <DashboardSidebar />
        <div className="main-content">
          <ApplicationTopbar />
          <ApplicationContent />
        </div>
      </div>
    </>
  );
}

export default ApplicationDB;
