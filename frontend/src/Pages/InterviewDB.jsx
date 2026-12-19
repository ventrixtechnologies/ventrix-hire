import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import InterviewTopbar from "../components/Dashboard/Interview/InterviewTopbar";
import InterviewContent from "../components/Dashboard/Interview/InterviewContent";

import "../components/Dashboard/CompanyDashboard/dashboard.css";
import "../components/Dashboard/Interview/interview.css";

function InterviewDB() {
  return (
    <div className="dashboard-layout interviews-page">
      <DashboardSidebar />

      <div className="main-content">
        <InterviewTopbar />
        <InterviewContent />
      </div>
    </div>
  );
}

export default InterviewDB;
