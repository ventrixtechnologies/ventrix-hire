import { useEffect } from "react";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import AppTopbar from "../components/Dashboard/AppTopbar";
import TalentContent from "../components/Dashboard/Talent/TalentContent";
import "../components/Dashboard/Candidates/candidates.css";
import "../components/Dashboard/Talent/talent.css";

function TalentDB() {
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <div className="dashboard-layout candidates-page talent-page">
      <DashboardSidebar />
      <div className="main-content">
        <AppTopbar />
        <TalentContent />
      </div>
    </div>
  );
}

export default TalentDB;
