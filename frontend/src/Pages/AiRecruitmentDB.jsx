import AiRecruitmentContent from "../components/Dashboard/AiRecuritment/AiRecruitmentContent";
import DashboardSidebar from "../components/Dashboard/CompanyDashboard/DashboardSidebar";
import "../components/Dashboard/AiRecuritment/ai.css";
import AiRecuritmentTopbar from "../components/Dashboard/AiRecuritment/AiRecuritmentTopbar";
function AiRecruitmentDB() {
  return (
    <div className="dashboard-layout">
      <DashboardSidebar />
      <div className="main-content">
       <AiRecuritmentTopbar/>
        <AiRecruitmentContent />
      </div>
    </div>
  );
}

export default AiRecruitmentDB;
